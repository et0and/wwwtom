import { isResolved } from "alchemy/Diff";
import * as Provider from "alchemy/Provider";
import { Resource } from "alchemy/Resource";
import { Config, Effect, Layer, Option, Redacted, Schema } from "effect";
import { Digest } from "effect/crypto";
import type { Digest as DigestService } from "effect/crypto/Digest";
import {
  FetchHttpClient,
  Headers,
  HttpBody,
  HttpClient,
  HttpClientError,
  HttpClientRequest,
  HttpClientResponse,
} from "effect/http";
import {
  InfisicalSecretsResponseSchema,
  type InfisicalSecretsResponse,
} from "@tom/schemas/secrets";
import { InfrastructureConfigError, InfisicalRequestError } from "@tom/types/errors";

const LoginResponseSchema = Schema.Struct({ accessToken: Schema.String });

export type InfisicalSettings = {
  readonly projectId: string;
  readonly environment: string;
  readonly secretPath: string;
  readonly siteUrl: string;
};

export type InfisicalAuth =
  | {
      readonly type: "github-oidc";
      readonly identityId: string;
      readonly audience: string;
      readonly requestUrl: string;
      readonly requestToken: Redacted.Redacted<string>;
    }
  | {
      readonly type: "universal-auth";
      readonly clientId: Redacted.Redacted<string>;
      readonly clientSecret: Redacted.Redacted<string>;
    };

export const infisicalSettings: Effect.Effect<InfisicalSettings, Config.ConfigError> = Effect.gen(
  function* () {
    const nonBlank = (option: Option.Option<string>) =>
      Option.filter(option, (value) => value.trim() !== "");
    return {
      projectId: yield* Config.String("INFISICAL_PROJECT_ID"),
      environment: yield* Config.String("INFISICAL_ENVIRONMENT"),
      secretPath: yield* Config.option(Config.String("INFISICAL_SECRET_PATH")).pipe(
        Effect.map(nonBlank),
        Effect.map(Option.getOrElse(() => "/")),
      ),
      siteUrl: yield* Config.option(Config.String("INFISICAL_SITE_URL")).pipe(
        Effect.map(nonBlank),
        Effect.map(Option.getOrElse(() => "https://app.infisical.com")),
      ),
    };
  },
);

export const resolveInfisicalAuth: Effect.Effect<InfisicalAuth, Config.ConfigError> = Effect.gen(
  function* () {
    const identityId = yield* Config.option(Config.String("INFISICAL_IDENTITY_ID")).pipe(
      Effect.map(Option.filter((value) => value.trim() !== "")),
    );
    const requestUrl = yield* Config.option(Config.String("ACTIONS_ID_TOKEN_REQUEST_URL")).pipe(
      Effect.map(Option.filter((value) => value.trim() !== "")),
    );
    const requestToken = yield* Config.option(
      Config.Redacted("ACTIONS_ID_TOKEN_REQUEST_TOKEN"),
    ).pipe(Effect.map(Option.filter((value) => Redacted.value(value).trim() !== "")));

    if (Option.isSome(identityId) && Option.isSome(requestUrl) && Option.isSome(requestToken)) {
      return {
        type: "github-oidc",
        identityId: identityId.value,
        audience: yield* Config.String("INFISICAL_OIDC_AUDIENCE"),
        requestUrl: requestUrl.value,
        requestToken: requestToken.value,
      };
    }

    return {
      type: "universal-auth",
      clientId: yield* Config.Redacted("INFISICAL_CLIENT_ID"),
      clientSecret: yield* Config.Redacted("INFISICAL_CLIENT_SECRET"),
    };
  },
);

export type SecretBundleProps = {
  projectId: string;
  environment: string;
  secretPath?: string;
  siteUrl?: string;
  recursive?: boolean;
};

export type SecretBundleAttributes = {
  readonly projectId: string;
  readonly environment: string;
  readonly secretPath: string;
  readonly secretCount: number;
  readonly keys: readonly string[];
  readonly digest: string;
  readonly json: Redacted.Redacted<string>;
};

export type SecretBundle = Resource<
  "Infisical.SecretBundle",
  SecretBundleProps,
  SecretBundleAttributes,
  never,
  Providers
>;

export const SecretBundle = Resource<SecretBundle>("Infisical.SecretBundle");

export class Providers extends Provider.ProviderCollection<Providers>()("Infisical") {}

const stripTrailingSlash = (url: string): string => url.replace(/\/+$/, "");

const toRequestError = (cause: HttpClientError.HttpClientError): InfisicalRequestError =>
  new InfisicalRequestError({
    status: 0,
    message: "Infisical request failed in transport",
    cause,
  });

const ensureOk = (
  response: HttpClientResponse.HttpClientResponse,
): Effect.Effect<HttpClientResponse.HttpClientResponse, InfisicalRequestError> =>
  response.status >= 200 && response.status < 300
    ? Effect.succeed(response)
    : Effect.flatMap(response.text.pipe(Effect.mapError(toRequestError)), (body) =>
        Effect.fail(
          new InfisicalRequestError({
            status: response.status,
            message:
              body.length > 0
                ? `Infisical request failed with status ${response.status}: ${body}`
                : `Infisical request failed with status ${response.status}`,
          }),
        ),
      );

const GitHubOidcTokenSchema = Schema.Struct({ value: Schema.String });

const requestGitHubIdentityToken = (
  auth: Extract<InfisicalAuth, { type: "github-oidc" }>,
): Effect.Effect<
  string,
  InfisicalRequestError | Schema.SchemaError | HttpClientError.HttpClientError,
  HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    const url = new URL(auth.requestUrl);
    url.searchParams.set("audience", auth.audience);
    const request = HttpClientRequest.get(url, {
      headers: Headers.fromInput({
        Accept: "application/json",
        Authorization: `Bearer ${Redacted.value(auth.requestToken)}`,
      }),
    });
    const response = yield* client.execute(request).pipe(Effect.mapError(toRequestError));
    const ok = yield* ensureOk(response);
    const decoded = yield* HttpClientResponse.schemaBodyJson(GitHubOidcTokenSchema)(ok);
    return decoded.value;
  });

const login = (
  auth: InfisicalAuth,
  siteUrl: string,
): Effect.Effect<
  string,
  InfisicalRequestError | Schema.SchemaError | HttpClientError.HttpClientError,
  HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    const credentials =
      auth.type === "github-oidc"
        ? { identityId: auth.identityId, jwt: yield* requestGitHubIdentityToken(auth) }
        : {
            clientId: Redacted.value(auth.clientId),
            clientSecret: Redacted.value(auth.clientSecret),
          };
    const body = yield* HttpBody.json(credentials).pipe(
      Effect.mapError(
        (cause) =>
          new InfisicalRequestError({
            status: 0,
            message: "Infisical login body could not be encoded",
            cause,
          }),
      ),
    );
    const path = auth.type === "github-oidc" ? "oidc-auth" : "universal-auth";
    const request = HttpClientRequest.post(`${siteUrl}/api/v1/auth/${path}/login`, {
      headers: Headers.fromInput({ Accept: "application/json" }),
      body,
    });
    const response = yield* client.execute(request).pipe(Effect.mapError(toRequestError));
    const ok = yield* ensureOk(response);
    const decoded = yield* HttpClientResponse.schemaBodyJson(LoginResponseSchema)(ok);
    return decoded.accessToken;
  });

const listSecrets = (
  settings: InfisicalSettings,
  props: SecretBundleProps,
  siteUrl: string,
  accessToken: string,
): Effect.Effect<
  InfisicalSecretsResponse,
  InfisicalRequestError | Schema.SchemaError | HttpClientError.HttpClientError,
  HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    const request = HttpClientRequest.get(`${siteUrl}/api/v4/secrets`, {
      headers: Headers.fromInput({
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      }),
      urlParams: {
        projectId: props.projectId,
        environment: props.environment,
        secretPath: props.secretPath ?? settings.secretPath,
        viewSecretValue: "true",
        expandSecretReferences: "true",
        recursive: String(props.recursive ?? false),
      },
    });
    const response = yield* client.execute(request).pipe(Effect.mapError(toRequestError));
    const ok = yield* ensureOk(response);
    return yield* HttpClientResponse.schemaBodyJson(InfisicalSecretsResponseSchema)(ok);
  });

const toRecord = (
  secrets: InfisicalSecretsResponse["secrets"],
): Effect.Effect<Record<string, string>, InfrastructureConfigError> => {
  if (secrets.length === 0) {
    return Effect.fail(
      new InfrastructureConfigError({
        variable: "INFISICAL_SECRETS",
        message: "Infisical returned no secrets for this project, environment and path",
      }),
    );
  }

  const record = new Map<string, string>();
  for (const { secretKey, secretValue } of secrets) {
    if (record.has(secretKey)) {
      return Effect.fail(
        new InfrastructureConfigError({
          variable: "INFISICAL_SECRETS",
          message: `Infisical returned the duplicate secret key "${secretKey}"`,
        }),
      );
    }
    record.set(secretKey, secretValue);
  }
  return Effect.succeed(Object.fromEntries(record));
};

const toSortedJson = (record: Record<string, string>): string => {
  const sorted = Object.keys(record)
    .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))
    .map((key) => [key, record[key]] as const);
  return JSON.stringify(Object.fromEntries(sorted));
};

const buildAttributes = (
  settings: InfisicalSettings,
  props: SecretBundleProps,
  auth: InfisicalAuth,
): Effect.Effect<
  SecretBundleAttributes,
  | InfisicalRequestError
  | InfrastructureConfigError
  | Schema.SchemaError
  | HttpClientError.HttpClientError,
  HttpClient.HttpClient | DigestService
> =>
  Effect.gen(function* () {
    const siteUrl = stripTrailingSlash(props.siteUrl ?? settings.siteUrl);
    const accessToken = yield* login(auth, siteUrl);
    const response = yield* listSecrets(settings, props, siteUrl, accessToken);
    const record = yield* toRecord(response.secrets);
    const json = toSortedJson(record);
    const digest = yield* Digest.Digest;
    const hash = yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(json));
    return {
      projectId: props.projectId,
      environment: props.environment,
      secretPath: props.secretPath ?? settings.secretPath,
      secretCount: Object.keys(record).length,
      keys: Object.keys(record).sort((left, right) => (left < right ? -1 : left > right ? 1 : 0)),
      digest: hash,
      json: Redacted.make(json),
    };
  });

export const fetchSecretBundle = (
  settings: InfisicalSettings,
  props: SecretBundleProps,
): Effect.Effect<
  SecretBundleAttributes,
  | InfisicalRequestError
  | InfrastructureConfigError
  | Schema.SchemaError
  | HttpClientError.HttpClientError
  | Config.ConfigError,
  HttpClient.HttpClient | DigestService
> =>
  Effect.gen(function* () {
    const auth = yield* resolveInfisicalAuth;
    return yield* buildAttributes(settings, props, auth);
  });

export const SecretBundleProvider = () =>
  Provider.effect(
    SecretBundle,
    Effect.gen(function* () {
      const settings = yield* infisicalSettings.pipe(Effect.orDie);
      const auth = yield* resolveInfisicalAuth.pipe(Effect.orDie);

      return {
        diff: ({ news }) =>
          Effect.succeed(isResolved(news) ? ({ action: "update" } as const) : undefined),
        reconcile: Effect.fn(function* ({ news, output }) {
          const next = yield* buildAttributes(settings, news, auth);
          const sameSource =
            output !== undefined &&
            output.projectId === next.projectId &&
            output.environment === next.environment &&
            output.secretPath === next.secretPath;
          if (
            sameSource &&
            output.digest === next.digest &&
            Redacted.value(output.json) === Redacted.value(next.json)
          ) {
            return output;
          }
          return next;
        }),
        read: Effect.fn(function* ({ olds, output }) {
          if (output === undefined) return undefined;
          return yield* buildAttributes(settings, olds, auth);
        }),
        delete: () => Effect.void,
      };
    }),
  );

export const providers = () =>
  Layer.effect(Providers, Provider.collection([SecretBundle])).pipe(
    Layer.provide(SecretBundleProvider()),
    Layer.provide(Layer.mergeAll(FetchHttpClient.layer, Digest.layerWebCrypto)),
  );
