import { betterAuth } from "better-auth";
import type { memoryAdapter } from "better-auth/adapters/memory";
import { Array, Effect, Option, Schema, SchemaGetter } from "effect";
import { CmsError } from "@tom/types/errors";
import { HttpStatus } from "@tom/constants/http";
import { normalizeOptionalSecret } from "@tom/schemas/secrets";
import { parseCommaSeparated } from "@tom/schemas/env";
import { LOCAL_SERVICE_URLS } from "@tom/constants/service-urls";
import { NormalizedEntry, isAdminEmail, toAdminEmailSet } from "@tom/utils/auth";
import { tenantFromValue, type CloudflareEnv, type CmsD1Binding } from "@tom/utils/config";

type AuthDatabase = CmsD1Binding | ReturnType<typeof memoryAdapter>;

type OAuthProvider = {
  readonly clientId: string;
  readonly clientSecret: string;
};

type CreateAuthOptions = {
  readonly database: AuthDatabase;
  readonly secret: string;
  readonly baseURL: string;
  readonly trustedOrigins: ReadonlyArray<string>;
  readonly github?: OAuthProvider;
  readonly google?: OAuthProvider;
  readonly adminEmails: ReadonlyArray<string>;
};

export const createAuth = (options: CreateAuthOptions) => {
  const adminEmails = toAdminEmailSet(options.adminEmails);
  return betterAuth({
    appName: "tom-cms",
    baseURL: options.baseURL,
    basePath: "/auth",
    secret: options.secret,
    trustedOrigins: [...options.trustedOrigins],
    database: options.database,
    socialProviders: {
      ...(options.github && { github: options.github }),
      ...(options.google && { google: options.google }),
    },
    rateLimit: {
      storage: "database",
    },
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            if (!isAdminEmail(user.email, adminEmails)) return false;
            return undefined;
          },
        },
      },
    },
  });
};

export type Auth = ReturnType<typeof createAuth>;

const oauthProvider = (
  clientId: string | undefined,
  clientSecret: string | undefined,
): OAuthProvider | undefined => {
  const id = normalizeOptionalSecret(clientId);
  const secret = normalizeOptionalSecret(clientSecret);
  return id === undefined || secret === undefined
    ? undefined
    : { clientId: id, clientSecret: secret };
};

const CmsAuthProviderSchema = Schema.Literals(["github", "google"]);

type CmsAuthProvider = typeof CmsAuthProviderSchema.Type;

const ProviderAllowlist = Schema.Trim.pipe(
  Schema.check(Schema.isMinLength(1)),
  Schema.decodeTo(Schema.Array(NormalizedEntry), {
    decode: SchemaGetter.transform((allowlist: string) => allowlist.split(",")),
    encode: SchemaGetter.transform((entries: ReadonlyArray<string>) => entries.join(",")),
  }),
);

export const parseAuthProviders = (
  value: string | undefined,
): ReadonlyArray<CmsAuthProvider> | undefined => {
  const entries = Option.getOrUndefined(
    Schema.decodeOption(Schema.UndefinedOr(ProviderAllowlist))(value),
  );
  if (entries === undefined) return undefined;
  return Array.filter(entries, Schema.is(CmsAuthProviderSchema));
};

const providerAllowed = (
  allowlist: ReadonlyArray<CmsAuthProvider> | undefined,
  provider: CmsAuthProvider,
): boolean => allowlist === undefined || allowlist.includes(provider);

const previewEditorPatterns = (env: CloudflareEnv): ReadonlyArray<string> => {
  const tenant = tenantFromValue(env.TENANT);
  if (tenant === "sophie") return ["https://pr-*-cms.sophie.st"];
  if (tenant === "tom") return ["https://pr-*-cms.tom.so"];
  return [];
};

export const createAuthFromEnv = Effect.fn("Auth.fromEnv")(function* (env: CloudflareEnv) {
  const database = env.CMS_D1;
  const secret = normalizeOptionalSecret(env.BETTER_AUTH_SECRET);
  const allowlist = parseAuthProviders(env.CMS_AUTH_PROVIDERS);
  const github = providerAllowed(allowlist, "github")
    ? oauthProvider(env.GITHUB_CLIENT_ID, env.GITHUB_CLIENT_SECRET)
    : undefined;
  const google = providerAllowed(allowlist, "google")
    ? oauthProvider(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET)
    : undefined;
  if (!database || !secret || (github === undefined && google === undefined)) {
    return yield* new CmsError({
      message: "CMS auth not configured",
      status: HttpStatus.InternalServerError,
      operation: "auth_config",
    });
  }
  const adapterUrl = env.ADAPTER_URL ?? LOCAL_SERVICE_URLS.adapter;
  const editorUrl = env.EDITOR_URL ?? LOCAL_SERVICE_URLS.editor;
  const webUrl =
    env.WEB_URL ?? (env.NODE_ENV === "production" ? undefined : LOCAL_SERVICE_URLS.web);
  return yield* Effect.try({
    try: () =>
      createAuth({
        database,
        secret,
        baseURL: adapterUrl,
        trustedOrigins: [
          adapterUrl,
          editorUrl,
          ...(webUrl !== undefined && webUrl !== "" ? [webUrl] : []),
          ...previewEditorPatterns(env),
        ],
        ...(github && { github }),
        ...(google && { google }),
        adminEmails: parseCommaSeparated(env.CMS_ADMIN_EMAILS),
      }),
    catch: (cause) =>
      new CmsError({
        message: "Failed to initialize authentication",
        status: HttpStatus.InternalServerError,
        operation: "auth_config",
        cause,
      }),
  });
});

export const requireSession = Effect.fn("Auth.requireSession")(function* (
  auth: Auth,
  headers: Headers,
) {
  const session = yield* Effect.tryPromise({
    try: () => auth.api.getSession({ headers }),
    catch: (cause) =>
      new CmsError({
        message: "Failed to load session",
        status: HttpStatus.InternalServerError,
        operation: "get_session",
        cause,
      }),
  });
  if (!session) {
    return yield* new CmsError({
      message: "Unauthorized",
      status: HttpStatus.Unauthorized,
      operation: "get_session",
    });
  }
  return { user: session.user, session: session.session };
});
