import { Context, Effect, Layer, Predicate, Redacted, Schema } from "effect";
import { TomSecretsSchema, normalizeOptionalSecret } from "@tom/schemas/secrets";
import {
  tenantPrefixFor,
  tenantTagFrom,
  type TenantPrefix,
  type TenantTag,
} from "@tom/schemas/env";
import type { TomWorkMessageEncoded } from "@tom/schemas/queue";
import { SecretsError } from "@tom/types/errors";

export interface AppConfigContract {
  readonly arenaToken: Redacted.Redacted<string> | undefined;
  readonly arenaBaseUrl: string | undefined;
  readonly databaseUrl: Redacted.Redacted<string>;
  readonly telegramBotToken: Redacted.Redacted<string> | undefined;
  readonly telegramChatId: string | undefined;
}

export type SecretBinding = {
  get(): Promise<string>;
};

// Minimal Worker-safe D1 surface used by CmsService (apps/api). The real
// D1Database binding satisfies this structurally; tests fake it.
export interface CmsD1Statement {
  readonly bind: (...values: ReadonlyArray<string | number | null>) => CmsD1Statement;
  readonly first: <T>(column?: string) => Promise<T | null>;
  readonly all: <T>() => Promise<{ readonly results: ReadonlyArray<T> }>;
  readonly run: () => Promise<{ readonly success: boolean }>;
}

export interface CmsD1Binding {
  readonly prepare: (query: string) => CmsD1Statement;
  // Batch + exec exist on the real D1 binding; Better Auth detects and
  // uses them, CmsService only uses prepare.
  readonly batch: (
    statements: ReadonlyArray<CmsD1Statement>,
  ) => Promise<ReadonlyArray<{ readonly success: boolean }>>;
  readonly exec: (query: string) => Promise<unknown>;
}

// Minimal Worker-safe assets surface (Workers Static Assets ASSETS
// binding); tests omit it and fall back to same-origin fetch.
export interface CmsAssetsBinding {
  readonly fetch: (url: string) => Promise<Response>;
}

// Minimal Worker-safe R2 surface used by CmsService. The real R2Bucket
// binding satisfies this structurally; tests fake it.
export interface CmsR2Object {
  readonly key: string;
  readonly size: number;
  readonly arrayBuffer: () => Promise<ArrayBuffer>;
}

export interface CmsR2Binding {
  readonly put: (
    key: string,
    value: ArrayBuffer | Uint8Array | string,
    options?: { readonly httpMetadata?: { readonly contentType?: string } },
  ) => Promise<{ readonly key: string }>;
  readonly get: (key: string) => Promise<CmsR2Object | null>;
  readonly delete: (key: string) => Promise<void>;
}

// AXIOM_TOKEN is either a plain string (local dev, tests) or a Cloudflare
// Secrets Store binding (production; minted by the Axiom provider). Narrow
// the union with a predicate at the env boundary.
const secretValueCache = new WeakMap<SecretBinding, Promise<string>>();

export const resolveSecretValue = (
  value: string | SecretBinding | undefined,
): Promise<string | undefined> => {
  if (value === undefined) return Promise.resolve(undefined);
  if (Predicate.isString(value)) return Promise.resolve(value);
  const cached = secretValueCache.get(value);
  if (cached !== undefined) return cached;
  const pending = value.get();
  secretValueCache.set(value, pending);
  // A rejected read must not poison the isolate: evict so the next
  // request retries instead of replaying the same failure forever.
  void pending.catch(() => {
    if (secretValueCache.get(value) === pending) secretValueCache.delete(value);
  });
  return pending;
};

export type CloudflareEnv = {
  ARENA_TOKEN?: string;
  ARENA_API_URL?: string;
  DATABASE_URL?: string;
  HYPERDRIVE?: { connectionString: string };
  // Raw Cloudflare queue binding — app code should go through
  // TomQueueService (@tom/utils/queue) for schema-typed sends.
  WORK_QUEUE?: {
    send(body: TomWorkMessageEncoded, options?: { contentType?: "json" | "text" }): Promise<void>;
    sendBatch(
      messages: ReadonlyArray<{
        body: TomWorkMessageEncoded;
        contentType?: "json" | "text";
      }>,
    ): Promise<void>;
  };
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  INTERNAL_API_TOKEN?: string;
  // Shared secret the desk frame sends to read its mode state. Optional in
  // type so tests can omit it; the route fails closed when unset.
  FRAME_DEVICE_TOKEN?: string;
  // OpenCode Go is called only by the API. The key is read directly from the
  // TOM_SECRETS binding by the Gavin route, so it never materializes in the
  // adapter or browser. The base URL includes the API version prefix.
  OPENCODE_GO_BASE_URL?: string;
  OPENCODE_GO_API_KEY?: string;
  OPENCODE_GO_MODEL?: string;
  ADAPTER_URL?: string;
  API_URL?: string;
  // Service binding to the api Worker. Present on deployed stages; absent
  // under `alchemy dev` and in the e2e harness, which use API_URL instead.
  API?: { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> };
  // Public origin of the CMS editor SPA; trusted for OAuth callbacks.
  EDITOR_URL?: string;
  // Public origin of the web app; trusted for OAuth callbacks from the frame UI.
  WEB_URL?: string;
  GUESTBOOK_RETURN_URL?: string;
  // Slim CMS auth (Better Auth + GitHub OAuth), owned by the api stack.
  BETTER_AUTH_SECRET?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  // Google OAuth for Sophie CMS. Tom CMS uses GitHub only; Sophie CMS uses
  // Google only. Shared auth code reads both and enables each when present.
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  // JSON map of public Google OAuth client IDs to their client secrets.
  // The generic token broker uses this map; secrets never reach the app.
  GOOGLE_OAUTH_CLIENTS?: string;
  // Tenant tag isolating the Tom and Sophie deployments ("tom" |
  // "sophie"). Set per worker in infra (api + adapter run files); runtime
  // code selects tenant-scoped origins and per-tenant bundle keys from it.
  // Unset preserves the legacy shared behavior.
  TENANT?: string;
  // Comma-separated OAuth provider allowlist ("github", "google") enforced
  // by createAuthFromEnv. Set per API worker in infra (Tom: github, Sophie:
  // google); unset preserves the legacy enable-when-configured behavior.
  CMS_AUTH_PROVIDERS?: string;
  // Comma-separated admin emails allowed to sign in. Worker bindings only
  // carry strings, so callers read the parsed string[] via parseCommaSeparated.
  CMS_ADMIN_EMAILS?: string;
  // Slim CMS storage bindings (D1 tables + R2 media bucket), owned by the
  // api stack (infra/cms/cms.storage.ts). Only the API binds them.
  CMS_D1?: CmsD1Binding;
  CMS_MEDIA?: CmsR2Binding;
  // Frame control state (mode/channel/stream URL), owned by the adapter stack.
  // Minimal Worker-safe shape: the real KVNamespace binding satisfies it
  // structurally, and tests use an in-memory map.
  FRAME_KV?: {
    readonly get: (key: string) => Promise<string | null>;
    readonly put: (key: string, value: string) => Promise<void>;
  };
  // Workers Static Assets binding serving apps/api/public (OG fonts). Set
  // by the api stack; absent in tests, which fall back to same-origin fetch.
  ASSETS?: CmsAssetsBinding;
  // When set, requests carrying the `x-use-simulator` header have their
  // upstream service URLs (arena/api) rewritten to this base
  // URL — the e2e fixture simulator (apps/simulator).
  SIMULATOR_URL?: string;
  NODE_ENV?: string;
  LOG_LEVEL?: string;
  // Axiom OTLP ingest token: a Secrets Store binding in production (minted
  // by the Axiom provider in infra/shared.run.ts), a plain string in local
  // dev / tests. Resolved to a string by readCloudflareEnv.
  AXIOM_TOKEN?: string | SecretBinding;
  // Optional overrides; default to Axiom cloud + tom-traces/tom-logs in
  // otelConfigFromResolvedEnv.
  OTEL_ENDPOINT?: string;
  OTEL_TRACES_DATASET?: string;
  OTEL_LOGS_DATASET?: string;
  // Alchemy stage (dev, staging, production, pr-*) for environment labels
  // in Telegram error alerts. Set by the infra run files, not a secret.
  TOM_STAGE?: string;
  TOM_SECRETS?: { get(): Promise<string> };
};

// Keys seeded into the TOM_SECRETS bundle. AXIOM_TOKEN and the OTEL_*
// overrides are deliberately absent: the ingest token is an IaC-minted
// Secrets Store secret (see infra/shared.run.ts) and the OTLP endpoint +
// dataset names default in otelConfigFromResolvedEnv. The OPENCODE_GO_* keys
// are also absent: the API Gavin route reads them directly from the binding,
// so they are never materialized into the adapter workers' env.
const secretKeys = [
  "ARENA_TOKEN",
  "DATABASE_URL",
  "BETTER_AUTH_SECRET",
  "GITHUB_CLIENT_ID",
  "GITHUB_CLIENT_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_OAUTH_CLIENTS",
  "CMS_ADMIN_EMAILS",
  "TELEGRAM_BOT_TOKEN",
  "TELEGRAM_CHAT_ID",
  "INTERNAL_API_TOKEN",
  "FRAME_DEVICE_TOKEN",
  "GITHUB_TOKEN",
  "CONTROL_TOKEN",
  "TURBO_CACHE_TOKEN",
  "TURBO_CACHE_SIGNATURE_KEY",
] as const;

export type ResolvedCloudflareEnv = CloudflareEnv & { AXIOM_TOKEN?: string };

type TomSecrets = Schema.Schema.Type<typeof TomSecretsSchema>;

const tomSecretsCache = new WeakMap<SecretBinding, Promise<TomSecrets>>();

const readTomSecrets = (binding: SecretBinding): Promise<TomSecrets> => {
  const cached = tomSecretsCache.get(binding);
  if (cached !== undefined) return cached;
  const pending = binding.get().then((raw) =>
    Effect.runSync(
      Schema.decodeEffect(TomSecretsSchema)(raw).pipe(
        Effect.mapError(
          (cause) =>
            new SecretsError({
              message: "TOM_SECRETS must be a JSON object of string values",
              cause,
            }),
        ),
      ),
    ),
  );
  tomSecretsCache.set(binding, pending);
  // A rejected read must not poison the isolate: evict so the next
  // request retries instead of replaying the same failure forever.
  void pending.catch(() => {
    if (tomSecretsCache.get(binding) === pending) tomSecretsCache.delete(binding);
  });
  return pending;
};

export const readCloudflareEnv = async (env: CloudflareEnv): Promise<ResolvedCloudflareEnv> => {
  const { AXIOM_TOKEN: axiomBinding, ...rest } = env;
  // Two independent Secrets Store reads: resolve them together instead of
  // paying both round-trips serially on every request.
  const [axiomToken, parsed] = await Promise.all([
    resolveSecretValue(axiomBinding),
    env.TOM_SECRETS ? readTomSecrets(env.TOM_SECRETS) : undefined,
  ]);
  if (parsed === undefined) {
    return axiomToken ? { ...rest, AXIOM_TOKEN: axiomToken } : rest;
  }

  const bundle = Object.fromEntries(
    secretKeys.flatMap((key) => {
      // The admin allowlist resolves separately below (tenant-aware), so
      // the shared bundle value never leaks into the spread.
      if (key === "CMS_ADMIN_EMAILS") return [];
      const value = parsed[key];
      return value === undefined ? [] : [[key, value]];
    }),
  );

  const prefix = tenantPrefixFor(rest.TENANT);
  const tenantValue = (name: string): string | undefined =>
    prefix === undefined ? undefined : parsed[`${prefix}${name}`];
  const tenantAuthSecret = tenantValue("BETTER_AUTH_SECRET");
  const tenantInternalToken = tenantValue("INTERNAL_API_TOKEN");
  const tenantAdmins = tenantValue("CMS_ADMIN_EMAILS");
  // Stage config stays authoritative for the admin allowlist: an explicitly
  // set worker env wins over the bundle (which is opaque and shared), so a
  // stale bundle value can never lock every admin out. Per-tenant bundle
  // keys win over the shared key next; unset keeps the shared value —
  // except Sophie, which never inherits the shared allowlist (that would
  // grant Tom admins Sophie access). An empty allowlist fails closed
  // downstream: no Allowlisted email can sign in or write.
  const adminEmails =
    rest.CMS_ADMIN_EMAILS ??
    tenantAdmins ??
    (prefix === "SOPHIE_" ? undefined : parsed.CMS_ADMIN_EMAILS);

  // Explicit worker env wins over the opaque bundle for provider keys:
  // stage config is the only deploy-time guarantee when the store value
  // is unreadable, so a stale bundle can never silently break a worker.
  // Keyed off the provider pair so adding one needs no change here.
  const explicitProviderSecrets = Object.fromEntries(
    Object.entries({
      GOOGLE_CLIENT_ID: rest.GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET: rest.GOOGLE_CLIENT_SECRET,
      GOOGLE_OAUTH_CLIENTS: rest.GOOGLE_OAUTH_CLIENTS,
    }).filter(([, value]) => value !== undefined && value !== ""),
  );

  return {
    ...rest,
    ...bundle,
    ...explicitProviderSecrets,
    // Per-tenant bundle keys (TOM_*/SOPHIE_*) let each tenant rotate its
    // secrets independently; unset tenant keys fall back to the shared
    // value so existing deploys keep working.
    ...(tenantAuthSecret !== undefined && { BETTER_AUTH_SECRET: tenantAuthSecret }),
    ...(tenantInternalToken !== undefined && { INTERNAL_API_TOKEN: tenantInternalToken }),
    ...(adminEmails !== undefined && { CMS_ADMIN_EMAILS: adminEmails }),
    ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
  };
};

export class AppConfig extends Context.Service<AppConfig, AppConfigContract>()("AppConfig") {}

/**
 * Typed, resolved Cloudflare env as an Effect service. Construction resolves
 * the Secrets Store bundle (TOM_SECRETS) and validates, so a misconfigured
 * worker fails at layer build rather than mid-request. Mirrors maple's
 * `Env` service pattern.
 */
export class Env extends Context.Service<Env, ResolvedCloudflareEnv>()("@tom/utils/Env") {
  static readonly make = (raw: CloudflareEnv) =>
    Effect.tryPromise({
      try: () => readCloudflareEnv(raw),
      catch: (cause) =>
        cause instanceof SecretsError
          ? cause
          : new SecretsError({
              message: cause instanceof Error ? cause.message : "Failed to read worker env",
              cause,
            }),
    });

  static readonly layer = (raw: CloudflareEnv) => Layer.effect(Env, Env.make(raw));
}

/**
 * Binding port for the CMS D1 database. Services depend on this tag instead
 * of reading `env.CMS_D1` directly, so tests can provide a fake and hosts
 * without the binding degrade gracefully via `Effect.serviceOption`.
 * Mirrors maple's binding-port pattern (packages/backend/src/platform/bindings.ts).
 */
export class CmsD1BindingPort extends Context.Service<CmsD1BindingPort, CmsD1Binding>()(
  "@tom/utils/CmsD1BindingPort",
) {
  static readonly layer = (raw: CloudflareEnv) =>
    raw.CMS_D1 ? Layer.succeed(CmsD1BindingPort, raw.CMS_D1) : Layer.empty;
}

export class CmsR2BindingPort extends Context.Service<CmsR2BindingPort, CmsR2Binding>()(
  "@tom/utils/CmsR2BindingPort",
) {
  static readonly layer = (raw: CloudflareEnv) =>
    raw.CMS_MEDIA ? Layer.succeed(CmsR2BindingPort, raw.CMS_MEDIA) : Layer.empty;
}

export type WorkQueueBinding = NonNullable<CloudflareEnv["WORK_QUEUE"]>;

export class WorkQueueBindingPort extends Context.Service<WorkQueueBindingPort, WorkQueueBinding>()(
  "@tom/utils/WorkQueueBindingPort",
) {
  static readonly layer = (raw: CloudflareEnv) =>
    raw.WORK_QUEUE ? Layer.succeed(WorkQueueBindingPort, raw.WORK_QUEUE) : Layer.empty;
}

export type PartialCloudflareEnv = {
  [K in keyof CloudflareEnv]?: CloudflareEnv[K] | undefined;
};

/**
 * Create a config layer from a partial config object.
 * Useful for testing and API routes that only need subset of config.
 */
export const makeAppConfigLayer = (config: PartialCloudflareEnv): Layer.Layer<AppConfig> => {
  const arenaToken = normalizeOptionalSecret(config.ARENA_TOKEN);
  const arenaBaseUrl = normalizeOptionalSecret(config.ARENA_API_URL);
  return Layer.succeed(AppConfig, {
    arenaToken: arenaToken ? Redacted.make(arenaToken) : undefined,
    arenaBaseUrl,
    databaseUrl: Redacted.make(config.HYPERDRIVE?.connectionString ?? config.DATABASE_URL ?? ""),
    telegramBotToken: config.TELEGRAM_BOT_TOKEN
      ? Redacted.make(config.TELEGRAM_BOT_TOKEN)
      : undefined,
    telegramChatId: config.TELEGRAM_CHAT_ID,
  });
};

/** Tenant tag from worker env. Unknown tags select nothing (shared). */
export const tenantFromValue = tenantTagFrom;
export type { TenantPrefix, TenantTag };
