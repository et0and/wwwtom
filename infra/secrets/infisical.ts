import { isResolved } from "alchemy/Diff";
import * as Provider from "alchemy/Provider";
import { Resource } from "alchemy/Resource";
import { Config, Effect, Layer, Redacted, Schema } from "effect";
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

/**
 * Response of Infisical's Universal Auth login. The token is short-lived (a
 * few minutes) and is never persisted anywhere.
 */
const LoginResponseSchema = Schema.Struct({ accessToken: Schema.String });

/** Credentials and defaults read once, at provider construction. */
export type InfisicalSettings = {
  readonly clientId: Redacted.Redacted<string>;
  readonly clientSecret: Redacted.Redacted<string>;
  readonly projectId: string;
  readonly environment: string;
  readonly secretPath: string;
  readonly siteUrl: string;
};

/**
 * Deploy-time Infisical configuration. Credentials come from the environment
 * and never appear in resource props or state; `tom-secrets.ts` reuses this
 * same effect to derive the bundle props.
 */
export const infisicalSettings: Effect.Effect<InfisicalSettings, Config.ConfigError> = Effect.gen(
  function* () {
    return {
      clientId: yield* Config.Redacted("INFISICAL_CLIENT_ID"),
      clientSecret: yield* Config.Redacted("INFISICAL_CLIENT_SECRET"),
      projectId: yield* Config.String("INFISICAL_PROJECT_ID"),
      environment: yield* Config.String("INFISICAL_ENVIRONMENT"),
      secretPath: yield* Config.String("INFISICAL_SECRET_PATH").pipe(Config.withDefault("/")),
      siteUrl: yield* Config.String("INFISICAL_SITE_URL").pipe(
        Config.withDefault("https://app.infisical.com"),
      ),
    };
  },
);

export type SecretBundleProps = {
  /** Infisical project the secrets live in. */
  projectId: string;
  /** Infisical environment slug (for example `prod`). */
  environment: string;
  /** Folder path inside the environment. Defaults to `/`. */
  secretPath?: string;
  /** Infisical origin. Defaults to `https://app.infisical.com`. */
  siteUrl?: string;
  /** List secrets in every descendant folder. Defaults to `false`. */
  recursive?: boolean;
};

export type SecretBundleAttributes = {
  readonly projectId: string;
  readonly environment: string;
  readonly secretPath: string;
  readonly secretCount: number;
  readonly keys: readonly string[];
  /** SHA-256 hex of `json`, used as the drift digest. */
  readonly digest: string;
  /** Sorted-key JSON object of every secret value. */
  readonly json: Redacted.Redacted<string>;
};

export type SecretBundle = Resource<
  "Infisical.SecretBundle",
  SecretBundleProps,
  SecretBundleAttributes,
  never,
  Providers
>;

/**
 * A read-only snapshot of an Infisical folder, shaped as the JSON bundle the
 * Cloudflare Secrets Store carries.
 *
 * The resource never writes to Infisical: `delete` is a no-op and reconcile
 * only lists. The bundle value is stored in Alchemy state (under the
 * `Redacted` marker) so plan/apply can reuse it without another API call.
 */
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

const login = (
  settings: InfisicalSettings,
  siteUrl: string,
): Effect.Effect<
  string,
  InfisicalRequestError | Schema.SchemaError | HttpClientError.HttpClientError,
  HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    const body = yield* HttpBody.json({
      clientId: Redacted.value(settings.clientId),
      clientSecret: Redacted.value(settings.clientSecret),
    }).pipe(
      Effect.mapError(
        (cause) =>
          new InfisicalRequestError({
            status: 0,
            message: "Infisical login body could not be encoded",
            cause,
          }),
      ),
    );
    const request = HttpClientRequest.post(`${siteUrl}/api/v1/auth/universal-auth/login`, {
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

/** Fail closed before a partial or empty bundle can seed the store. */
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

/**
 * Sorted-key JSON: stable across Infisical response ordering so the digest
 * only changes when a secret value changes.
 */
const toSortedJson = (record: Record<string, string>): string => {
  const sorted = Object.keys(record)
    .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))
    .map((key) => [key, record[key]] as const);
  return JSON.stringify(Object.fromEntries(sorted));
};

const buildAttributes = (
  settings: InfisicalSettings,
  props: SecretBundleProps,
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
    const accessToken = yield* login(settings, siteUrl);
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

export const SecretBundleProvider = () =>
  Provider.effect(
    SecretBundle,
    Effect.gen(function* () {
      // Missing credentials fail the deploy before any resource is planned.
      const settings = yield* infisicalSettings.pipe(Effect.orDie);

      return {
        // Props only say where to read. Contents change without them, so a
        // deploy must re-read unless the engine has no resolved props yet.
        // Returning noop here would freeze the bundle at its first deploy.
        diff: ({ news }) =>
          Effect.succeed(isResolved(news) ? ({ action: "update" } as const) : undefined),
        // Every attribute is a snapshot of the folder, so none is stable
        // across an update: a changed environment or path must expose fresh
        // downstream values, not the previous bundle.
        reconcile: Effect.fn(function* ({ news, output }) {
          const next = yield* buildAttributes(settings, news);
          // Idempotent on both identity and contents: an unchanged source
          // reuses the stored output, so a deploy that only re-reads
          // Infisical writes no state change. A changed project, environment
          // or path must still return fresh attributes even when the folder
          // happens to hold identical values.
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
          // No ownership tags exist on the Infisical side: only a resource
          // this stack already owns is re-read, and only to surface drift.
          if (output === undefined) return undefined;
          return yield* buildAttributes(settings, olds);
        }),
        delete: () => Effect.void,
      };
    }),
  );

/**
 * Infisical providers. The resource needs an HTTP client and WebCrypto, so the
 * collection layer provides both and stays self-contained.
 */
export const providers = () =>
  Layer.effect(Providers, Provider.collection([SecretBundle])).pipe(
    Layer.provide(SecretBundleProvider()),
    Layer.provide(Layer.mergeAll(FetchHttpClient.layer, Digest.layerWebCrypto)),
  );
