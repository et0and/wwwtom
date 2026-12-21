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

export interface CmsD1Statement {
  readonly bind: (...values: ReadonlyArray<string | number | null>) => CmsD1Statement;
  readonly first: <T>(column?: string) => Promise<T | null>;
  readonly all: <T>() => Promise<{ readonly results: ReadonlyArray<T> }>;
  readonly run: () => Promise<{ readonly success: boolean }>;
}

export interface CmsD1Binding {
  readonly prepare: (query: string) => CmsD1Statement;
  readonly batch: (
    statements: ReadonlyArray<CmsD1Statement>,
  ) => Promise<ReadonlyArray<{ readonly success: boolean }>>;
  readonly exec: (query: string) => Promise<unknown>;
}

export interface CmsAssetsBinding {
  readonly fetch: (url: string) => Promise<Response>;
}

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
  FRAME_DEVICE_TOKEN?: string;
  OPENCODE_GO_BASE_URL?: string;
  OPENCODE_GO_API_KEY?: string;
  OPENCODE_GO_MODEL?: string;
  ADAPTER_URL?: string;
  API_URL?: string;
  API?: { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> };
  EDITOR_URL?: string;
  WEB_URL?: string;
  GUESTBOOK_RETURN_URL?: string;
  BETTER_AUTH_SECRET?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_OAUTH_CLIENTS?: string;
  TENANT?: string;
  CMS_AUTH_PROVIDERS?: string;
  CMS_ADMIN_EMAILS?: string;
  CMS_D1?: CmsD1Binding;
  CMS_MEDIA?: CmsR2Binding;
  FRAME_KV?: {
    readonly get: (key: string) => Promise<string | null>;
    readonly put: (key: string, value: string) => Promise<void>;
  };
  ASSETS?: CmsAssetsBinding;
  SIMULATOR_URL?: string;
  NODE_ENV?: string;
  LOG_LEVEL?: string;
  AXIOM_TOKEN?: string | SecretBinding;
  OTEL_ENDPOINT?: string;
  OTEL_TRACES_DATASET?: string;
  OTEL_LOGS_DATASET?: string;
  TOM_STAGE?: string;
  TOM_SECRETS?: { get(): Promise<string> };
};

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
  void pending.catch(() => {
    if (tomSecretsCache.get(binding) === pending) tomSecretsCache.delete(binding);
  });
  return pending;
};

export const readCloudflareEnv = async (env: CloudflareEnv): Promise<ResolvedCloudflareEnv> => {
  const { AXIOM_TOKEN: axiomBinding, ...rest } = env;
  const [axiomToken, parsed] = await Promise.all([
    resolveSecretValue(axiomBinding),
    env.TOM_SECRETS ? readTomSecrets(env.TOM_SECRETS) : undefined,
  ]);
  if (parsed === undefined) {
    return axiomToken ? { ...rest, AXIOM_TOKEN: axiomToken } : rest;
  }

  const bundle = Object.fromEntries(
    secretKeys.flatMap((key) => {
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
  const adminEmails =
    rest.CMS_ADMIN_EMAILS ??
    tenantAdmins ??
    (prefix === "SOPHIE_" ? undefined : parsed.CMS_ADMIN_EMAILS);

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
    ...(tenantAuthSecret !== undefined && { BETTER_AUTH_SECRET: tenantAuthSecret }),
    ...(tenantInternalToken !== undefined && { INTERNAL_API_TOKEN: tenantInternalToken }),
    ...(adminEmails !== undefined && { CMS_ADMIN_EMAILS: adminEmails }),
    ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
  };
};

export class AppConfig extends Context.Service<AppConfig, AppConfigContract>()("AppConfig") {}

export type PartialCloudflareEnv = {
  [K in keyof CloudflareEnv]?: CloudflareEnv[K] | undefined;
};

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

export const tenantFromValue = tenantTagFrom;
export type { TenantPrefix, TenantTag };
