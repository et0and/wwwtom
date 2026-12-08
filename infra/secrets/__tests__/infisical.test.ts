import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import type * as Provider from "alchemy/Provider";
import { ConfigProvider, Context, Effect, Exit, Layer, Redacted } from "effect";
import { Digest } from "effect/crypto";
import { FetchHttpClient } from "effect/http";
import { InfrastructureConfigError, InfisicalRequestError } from "@tom/types/errors";
import { fetchSecretBundle, Providers, providers } from "../infisical.ts";
import type {
  InfisicalSettings,
  SecretBundle,
  SecretBundleAttributes,
  SecretBundleProps,
} from "../infisical.ts";
import { parseTomSecrets } from "../tom-secrets.ts";

const settings = {
  INFISICAL_CLIENT_ID: "client-id",
  INFISICAL_CLIENT_SECRET: "client-secret",
  INFISICAL_PROJECT_ID: "project-id",
  INFISICAL_ENVIRONMENT: "prod",
} as const;

const configProvider = ConfigProvider.fromUnknown(settings);

const oidcSettings = {
  INFISICAL_PROJECT_ID: "project-id",
  INFISICAL_ENVIRONMENT: "prod",
  INFISICAL_IDENTITY_ID: "identity-id",
  INFISICAL_OIDC_AUDIENCE: "https://github.com/et0and",
  ACTIONS_ID_TOKEN_REQUEST_URL:
    "https://pipelines.actions.githubusercontent.com/oidc?api-version=2.0",
  ACTIONS_ID_TOKEN_REQUEST_TOKEN: "request-token",
  // Present to prove OIDC wins when the Actions pair exists.
  INFISICAL_CLIENT_ID: "client-id",
  INFISICAL_CLIENT_SECRET: "client-secret",
} as const;

const oidcConfigProvider = ConfigProvider.fromUnknown(oidcSettings);

const location: InfisicalSettings = {
  projectId: "project-id",
  environment: "prod",
  secretPath: "/",
  siteUrl: "https://app.infisical.com",
};

const props: SecretBundleProps = {
  projectId: "project-id",
  environment: "prod",
  secretPath: "/",
};

type ListSecret = { secretKey: string; secretValue: string };

type FetchHandler = (url: string, init?: RequestInit) => Response;

type JsonBody =
  | { readonly accessToken: string }
  | {
      readonly secrets: ReadonlyArray<{
        readonly secretKey: string;
        readonly secretValue?: string;
      }>;
    }
  | { readonly message: string }
  | { readonly value: string };

const jsonResponse = (body: JsonBody, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const loginResponse = () => jsonResponse({ accessToken: "access-token" });

const listResponse = (secrets: ReadonlyArray<ListSecret>) => jsonResponse({ secrets });

const originalFetch = globalThis.fetch;

/**
 * The Fetch reference memoizes its default, so tests swap this indirection.
 * Keep it in one mutable holder: `const` bindings, one place that changes.
 */
const fetchState = {
  active: originalFetch,
  requestedUrls: [] as string[],
};

const stubFetch = (handler: FetchHandler): void => {
  fetchState.requestedUrls = [];
  fetchState.active = ((input: string | URL | Request, init?: RequestInit) => {
    // The client always passes the URL as a string.
    const url = String(input);
    fetchState.requestedUrls.push(url);
    return Promise.resolve(handler(url, init));
  }) as typeof globalThis.fetch;
};

const fetchLayer = Layer.succeed(FetchHttpClient.Fetch, ((
  input: Parameters<typeof globalThis.fetch>[0],
  init?: RequestInit,
) => fetchState.active(input, init)) as typeof globalThis.fetch);

/** Default handler: login succeeds, list returns the given secrets. */
const stubSecrets = (secrets: ReadonlyArray<ListSecret>): void => {
  stubFetch((url) =>
    url.endsWith("/api/v1/auth/universal-auth/login") ? loginResponse() : listResponse(secrets),
  );
};

const stubOidcSecrets = (secrets: ReadonlyArray<ListSecret>): void => {
  stubFetch((url) => {
    if (url.startsWith("https://pipelines.actions.githubusercontent.com/oidc")) {
      return jsonResponse({ value: "github-jwt" });
    }
    if (url.endsWith("/api/v1/auth/oidc-auth/login")) return loginResponse();
    return listResponse(secrets);
  });
};

const reconcile = (
  service: Provider.ProviderService<SecretBundle>,
  output: SecretBundleAttributes | undefined,
  news: SecretBundleProps = props,
) =>
  service.reconcile({
    id: "tom-secrets",
    fqn: "tom-secrets",
    instanceId: "test",
    news,
    olds: undefined,
    output,
    session: undefined as never,
    bindings: [],
  });

const diff = (service: Provider.ProviderService<SecretBundle>, news: SecretBundleProps = props) => {
  const providerDiff = service.diff;
  if (providerDiff === undefined) return Effect.die("diff missing");
  return providerDiff({
    id: "tom-secrets",
    fqn: "tom-secrets",
    instanceId: "test",
    olds: props,
    news,
    output: undefined,
    oldBindings: [],
    newBindings: [],
  });
};

const runWithProvider = <A, E>(
  program: (service: Provider.ProviderService<SecretBundle>) => Effect.Effect<A, E>,
  config = configProvider,
) =>
  Effect.scoped(
    Effect.gen(function* () {
      const context = yield* Layer.build(
        Layer.mergeAll(
          providers(),
          FetchHttpClient.layer.pipe(Layer.provideMerge(fetchLayer)),
          Digest.layerWebCrypto,
        ),
      );
      const collection = Context.get(context, Providers);
      const service = collection.get<SecretBundle>("Infisical.SecretBundle");
      if (service === undefined) return yield* Effect.die("Infisical provider missing");
      return yield* Effect.provideContext(program(service), context);
    }),
  ).pipe(Effect.provideService(ConfigProvider.ConfigProvider, config));

afterEach(() => {
  fetchState.active = originalFetch;
  fetchState.requestedUrls = [];
});

describe("Infisical.SecretBundle reconcile", () => {
  it("sorts keys, counts secrets and derives a stable digest", async () => {
    stubSecrets([
      { secretKey: "BETA", secretValue: "2" },
      { secretKey: "ALPHA", secretValue: "1" },
      { secretKey: "GAMMA", secretValue: "3" },
    ]);

    const attributes = await Effect.runPromise(
      runWithProvider((service) => reconcile(service, undefined)),
    );

    const json = '{"ALPHA":"1","BETA":"2","GAMMA":"3"}';
    expect(attributes.keys).toEqual(["ALPHA", "BETA", "GAMMA"]);
    expect(attributes.secretCount).toBe(3);
    expect(Redacted.value(attributes.json)).toBe(json);
    expect(attributes.digest).toBe(createHash("sha256").update(json).digest("hex"));
    expect(fetchState.requestedUrls[0]).toBe(
      "https://app.infisical.com/api/v1/auth/universal-auth/login",
    );
    expect(
      fetchState.requestedUrls[1]?.startsWith("https://app.infisical.com/api/v4/secrets?"),
    ).toBe(true);
  });

  it("requests an update on every resolved plan so rotations re-read", async () => {
    const result = await Effect.runPromise(runWithProvider((service) => diff(service)));

    expect(result).toEqual({ action: "update" });
  });

  it("returns the cached output when the bundle is unchanged", async () => {
    stubSecrets([{ secretKey: "ALPHA", secretValue: "1" }]);

    const first = await Effect.runPromise(
      runWithProvider((service) => reconcile(service, undefined)),
    );
    const second = await Effect.runPromise(runWithProvider((service) => reconcile(service, first)));

    expect(second).toBe(first);
  });

  it("returns fresh attributes when a secret value changes", async () => {
    stubSecrets([{ secretKey: "ALPHA", secretValue: "1" }]);
    const first = await Effect.runPromise(
      runWithProvider((service) => reconcile(service, undefined)),
    );

    stubSecrets([{ secretKey: "ALPHA", secretValue: "2" }]);
    const second = await Effect.runPromise(runWithProvider((service) => reconcile(service, first)));

    expect(second).not.toBe(first);
    expect(Redacted.value(second.json)).toBe('{"ALPHA":"2"}');
    expect(second.digest).not.toBe(first.digest);
  });

  it("does not reuse cached attributes when the environment changes", async () => {
    stubSecrets([{ secretKey: "ALPHA", secretValue: "1" }]);
    const first = await Effect.runPromise(
      runWithProvider((service) => reconcile(service, undefined)),
    );

    const second = await Effect.runPromise(
      runWithProvider((service) => reconcile(service, first, { ...props, environment: "staging" })),
    );

    expect(second).not.toBe(first);
    expect(second.environment).toBe("staging");
    expect(Redacted.value(second.json)).toBe(Redacted.value(first.json));
  });

  it("fails closed on an empty bundle", async () => {
    stubSecrets([]);

    const failure = await Effect.runPromise(
      Effect.flip(runWithProvider((service) => reconcile(service, undefined))),
    );

    expect(failure).toBeInstanceOf(InfrastructureConfigError);
  });

  it("fails on a duplicate secret key", async () => {
    stubSecrets([
      { secretKey: "ALPHA", secretValue: "1" },
      { secretKey: "ALPHA", secretValue: "2" },
    ]);

    const failure = await Effect.runPromise(
      Effect.flip(runWithProvider((service) => reconcile(service, undefined))),
    );

    expect(failure).toBeInstanceOf(InfrastructureConfigError);
  });

  it("fails with InfisicalRequestError on a non-2xx response", async () => {
    stubFetch((url) =>
      url.endsWith("/api/v1/auth/universal-auth/login")
        ? loginResponse()
        : jsonResponse({ message: "boom" }, 500),
    );

    const failure = await Effect.runPromise(
      Effect.flip(runWithProvider((service) => reconcile(service, undefined))),
    );

    expect(failure).toBeInstanceOf(InfisicalRequestError);
    expect((failure as InfisicalRequestError).status).toBe(500);
  });

  it("fails on a malformed payload", async () => {
    stubFetch((url) =>
      url.endsWith("/api/v1/auth/universal-auth/login")
        ? loginResponse()
        : jsonResponse({ secrets: [{ secretKey: "ALPHA" }] }),
    );

    const exit = await Effect.runPromiseExit(
      runWithProvider((service) => reconcile(service, undefined)),
    );

    expect(Exit.isFailure(exit)).toBe(true);
  });
});

describe("auth selection", () => {
  it("falls back to Universal Auth when the OIDC variables are empty", async () => {
    stubSecrets([{ secretKey: "ALPHA", secretValue: "1" }]);
    const emptyOidc = ConfigProvider.fromUnknown({
      ...settings,
      INFISICAL_IDENTITY_ID: "",
      ACTIONS_ID_TOKEN_REQUEST_URL: "",
      ACTIONS_ID_TOKEN_REQUEST_TOKEN: "",
    });

    const attributes = await Effect.runPromise(
      runWithProvider((service) => reconcile(service, undefined), emptyOidc),
    );

    expect(Redacted.value(attributes.json)).toBe('{"ALPHA":"1"}');
    expect(fetchState.requestedUrls.some((url) => url.includes("universal-auth/login"))).toBe(true);
  });
});

describe("defaults", () => {
  it("applies the site URL and path defaults when both are blank", async () => {
    stubSecrets([{ secretKey: "ALPHA", secretValue: "1" }]);
    const blank = ConfigProvider.fromUnknown({
      ...settings,
      INFISICAL_SITE_URL: "",
      INFISICAL_SECRET_PATH: "",
    });

    const attributes = await Effect.runPromise(
      runWithProvider((service) => reconcile(service, undefined), blank),
    );

    expect(attributes.secretPath).toBe("/");
    expect(fetchState.requestedUrls[1]).toContain("https://app.infisical.com/api/v4/secrets?");
  });
});

describe("GitHub OIDC", () => {
  it("uses the Actions identity token when one is available", async () => {
    stubOidcSecrets([{ secretKey: "ALPHA", secretValue: "1" }]);

    const attributes = await Effect.runPromise(
      runWithProvider((service) => reconcile(service, undefined), oidcConfigProvider),
    );

    expect(Redacted.value(attributes.json)).toBe('{"ALPHA":"1"}');
    expect(fetchState.requestedUrls[0]).toContain("audience=https%3A%2F%2Fgithub.com%2Fet0and");
    expect(fetchState.requestedUrls[1]).toBe(
      "https://app.infisical.com/api/v1/auth/oidc-auth/login",
    );
    expect(fetchState.requestedUrls.some((url) => url.includes("universal-auth/login"))).toBe(
      false,
    );
  });
});

describe("fetchSecretBundle", () => {
  it("reads without an Alchemy RuntimeContext", async () => {
    stubSecrets([{ secretKey: "ALPHA", secretValue: "1" }]);

    const attributes = await Effect.runPromise(
      fetchSecretBundle(location, props).pipe(
        Effect.provide(
          Layer.mergeAll(
            FetchHttpClient.layer.pipe(Layer.provideMerge(fetchLayer)),
            Digest.layerWebCrypto,
          ),
        ),
        Effect.provideService(ConfigProvider.ConfigProvider, configProvider),
      ),
    );

    expect(Redacted.value(attributes.json)).toBe('{"ALPHA":"1"}');
    expect(attributes.secretCount).toBe(1);
  });
});

describe("parseTomSecrets", () => {
  it("parses a JSON object of strings", async () => {
    const parsed = await Effect.runPromise(
      parseTomSecrets(Redacted.make(JSON.stringify({ ALPHA: "1" }))),
    );
    expect(parsed).toEqual({ ALPHA: "1" });
  });

  it("rejects malformed JSON", async () => {
    const failure = await Effect.runPromise(
      Effect.flip(parseTomSecrets(Redacted.make("not-json"))),
    );
    expect(failure).toBeInstanceOf(InfrastructureConfigError);
  });

  it("rejects non-string values", async () => {
    const exit = await Effect.runPromiseExit(
      parseTomSecrets(Redacted.make(JSON.stringify({ ALPHA: 1 }))),
    );
    expect(Exit.isFailure(exit)).toBe(true);
  });
});
