import { describe, expect, it } from "vitest";
import { Effect, Redacted } from "effect";
import type { CloudflareEnv, PartialCloudflareEnv } from "../src/config";
import { AppConfig, makeAppConfigLayer } from "../src/config";
import { Env } from "../src/env";
import { SecretsError } from "@tom/types/errors";

const bundleEnv = (bundle: Record<string, string>, overrides: Partial<CloudflareEnv> = {}) => ({
  TOM_SECRETS: { get: () => Promise.resolve(JSON.stringify(bundle)) },
  ...overrides,
});

const sharedBundle = {
  BETTER_AUTH_SECRET: "shared-secret",
  INTERNAL_API_TOKEN: "shared-token",
  CMS_ADMIN_EMAILS: "tom@example.com",
};

const resolveEnv = (env: CloudflareEnv) =>
  Effect.runPromise(
    Effect.gen(function* () {
      return yield* Env;
    }).pipe(Effect.provide(Env.layer(env))),
  );

describe("Env tenant secrets", () => {
  it("resolves Sophie bundle keys for the Sophie tenant", async () => {
    const resolved = await resolveEnv(
      bundleEnv(
        {
          ...sharedBundle,
          SOPHIE_BETTER_AUTH_SECRET: "sophie-secret",
          SOPHIE_INTERNAL_API_TOKEN: "sophie-token",
          SOPHIE_CMS_ADMIN_EMAILS: "sophie@example.com",
        },
        { TENANT: "sophie" },
      ),
    );
    expect(resolved.BETTER_AUTH_SECRET).toBe("sophie-secret");
    expect(resolved.INTERNAL_API_TOKEN).toBe("sophie-token");
    expect(resolved.CMS_ADMIN_EMAILS).toBe("sophie@example.com");
  });

  it("falls back to shared secrets but never the shared allowlist for Sophie", async () => {
    const resolved = await resolveEnv(bundleEnv(sharedBundle, { TENANT: "sophie" }));
    expect(resolved.BETTER_AUTH_SECRET).toBe("shared-secret");
    expect(resolved.INTERNAL_API_TOKEN).toBe("shared-token");
    expect(resolved.CMS_ADMIN_EMAILS).toBeUndefined();
  });

  it("resolves Tom bundle keys with fallback to shared values", async () => {
    const resolved = await resolveEnv(
      bundleEnv({ ...sharedBundle, TOM_BETTER_AUTH_SECRET: "tom-secret" }, { TENANT: "tom" }),
    );
    expect(resolved.BETTER_AUTH_SECRET).toBe("tom-secret");
    expect(resolved.INTERNAL_API_TOKEN).toBe("shared-token");
    expect(resolved.CMS_ADMIN_EMAILS).toBe("tom@example.com");
  });

  it("keeps legacy behavior without a tenant tag", async () => {
    const resolved = await resolveEnv(bundleEnv(sharedBundle));
    expect(resolved.BETTER_AUTH_SECRET).toBe("shared-secret");
    expect(resolved.CMS_ADMIN_EMAILS).toBe("tom@example.com");
  });

  it("lets explicit worker env win over every bundle value", async () => {
    const resolved = await resolveEnv(
      bundleEnv(
        { ...sharedBundle, SOPHIE_CMS_ADMIN_EMAILS: "sophie@example.com" },
        { TENANT: "sophie", CMS_ADMIN_EMAILS: "explicit@example.com" },
      ),
    );
    expect(resolved.CMS_ADMIN_EMAILS).toBe("explicit@example.com");
  });

  it("lets explicit worker env win for provider keys over a stale bundle", async () => {
    const resolved = await resolveEnv(
      bundleEnv(
        { ...sharedBundle, GOOGLE_CLIENT_ID: "stale-id", GOOGLE_CLIENT_SECRET: "stale-secret" },
        {
          TENANT: "sophie",
          CMS_ADMIN_EMAILS: "sophie@example.com",
          GOOGLE_CLIENT_ID: "explicit-id",
          GOOGLE_CLIENT_SECRET: "explicit-secret",
        },
      ),
    );
    expect(resolved.GOOGLE_CLIENT_ID).toBe("explicit-id");
    expect(resolved.GOOGLE_CLIENT_SECRET).toBe("explicit-secret");
  });

  it("lets explicit worker env win for the Google OAuth client map", async () => {
    const resolved = await resolveEnv(
      bundleEnv(
        { ...sharedBundle, GOOGLE_OAUTH_CLIENTS: "bundle" },
        { GOOGLE_OAUTH_CLIENTS: "explicit" },
      ),
    );
    expect(resolved.GOOGLE_OAUTH_CLIENTS).toBe("explicit");
  });

  it("falls back to the bundle when the explicit Google OAuth client map is blank", async () => {
    const resolved = await resolveEnv(
      bundleEnv({ ...sharedBundle, GOOGLE_OAUTH_CLIENTS: "bundle" }, { GOOGLE_OAUTH_CLIENTS: "" }),
    );
    expect(resolved.GOOGLE_OAUTH_CLIENTS).toBe("bundle");
  });

  it("falls back to bundle provider keys without explicit worker env", async () => {
    const resolved = await resolveEnv(
      bundleEnv(
        { ...sharedBundle, GOOGLE_CLIENT_ID: "bundle-id", GOOGLE_CLIENT_SECRET: "bundle-secret" },
        { TENANT: "sophie", CMS_ADMIN_EMAILS: "sophie@example.com" },
      ),
    );
    expect(resolved.GOOGLE_CLIENT_ID).toBe("bundle-id");
    expect(resolved.GOOGLE_CLIENT_SECRET).toBe("bundle-secret");
  });

  it("resolves the generic Google OAuth client map", async () => {
    const clients = JSON.stringify({ "client-id": "client-secret" });
    const resolved = await resolveEnv(
      bundleEnv({ ...sharedBundle, GOOGLE_OAUTH_CLIENTS: clients }),
    );
    expect(resolved.GOOGLE_OAUTH_CLIENTS).toBe(clients);
  });

  it("throws SecretsError when TOM_SECRETS is not valid JSON", async () => {
    await expect(resolveEnv({ TOM_SECRETS: { get: async () => "not-json" } })).rejects.toThrow(
      SecretsError,
    );
  });

  it("reads a bundle bound as a plain worker secret", async () => {
    const resolved = await resolveEnv({
      TOM_SECRETS: JSON.stringify({ INTERNAL_API_TOKEN: "preview-token" }),
    });
    expect(resolved.INTERNAL_API_TOKEN).toBe("preview-token");
  });

  it("drops unknown keys from the TOM_SECRETS bundle", async () => {
    const resolved = await resolveEnv(
      bundleEnv({ INTERNAL_API_TOKEN: "token", UNKNOWN_KEY: "nope" }),
    );
    expect(resolved.INTERNAL_API_TOKEN).toBe("token");
    expect(Object.hasOwn(resolved, "UNKNOWN_KEY")).toBe(false);
  });

  it("never materializes OpenCode Go secrets into worker env", async () => {
    const resolved = await resolveEnv(
      bundleEnv({
        ...sharedBundle,
        OPENCODE_GO_BASE_URL: "https://opencode.example/v1",
        OPENCODE_GO_API_KEY: "opencode-key",
        OPENCODE_GO_MODEL: "muse-spark-1.3-contributor",
      }),
    );
    expect(resolved.OPENCODE_GO_BASE_URL).toBeUndefined();
    expect(resolved.OPENCODE_GO_API_KEY).toBeUndefined();
    expect(resolved.OPENCODE_GO_MODEL).toBeUndefined();
  });
});

describe("makeAppConfigLayer", () => {
  const readConfig = (env: PartialCloudflareEnv) =>
    Effect.runPromise(
      Effect.gen(function* () {
        return yield* AppConfig;
      }).pipe(Effect.provide(makeAppConfigLayer(env))),
    );

  it("trims optional secrets and drops undefined/null placeholders", async () => {
    const trimmed = await readConfig({ ARENA_TOKEN: "  token  " });
    expect(trimmed.arenaToken ? Redacted.value(trimmed.arenaToken) : undefined).toBe("token");

    const placeholder = await readConfig({ ARENA_TOKEN: "undefined" });
    expect(placeholder.arenaToken).toBeUndefined();

    const nullPlaceholder = await readConfig({ ARENA_API_URL: "NULL" });
    expect(nullPlaceholder.arenaBaseUrl).toBeUndefined();
  });

  it("prefers the Hyperdrive connection string over DATABASE_URL", async () => {
    const resolved = await readConfig({
      DATABASE_URL: "postgres://direct",
      HYPERDRIVE: { connectionString: "postgres://pooled" },
    });
    expect(Redacted.value(resolved.databaseUrl)).toBe("postgres://pooled");
  });
});
