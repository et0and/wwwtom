import { Elysia } from "elysia";
import { Effect, Option, Schema } from "effect";
import { HttpStatus } from "@tom/constants/http";
import { LOCAL_SERVICE_URLS } from "@tom/constants/service-urls";
import { Env } from "@tom/utils/env";
import { getRequestEnv, logContextFromRequest } from "@tom/utils/worker";
import { AdapterError } from "../runtime";
import { requireTrustedWriteOrigin } from "../write-origin-gate";
import {
  allowLocalOriginsForAdapter,
  isTrustedWriteOrigin,
  tenantFromValue,
  type Tenant,
} from "../origins";
import { proxyUpstream } from "../upstream";

type AuthProxyOptions = {
  readonly adapterOrigin: string;
  readonly allowLocalOrigins: boolean;
  readonly tenant: Tenant | undefined;
};

const CallbackBodySchema = Schema.Struct({ callbackURL: Schema.optional(Schema.String) });

/**
 * Origins a sign-in callbackURL may point at: the adapter itself or a
 * trusted tenant web origin. Relative URLs stay same-origin and pass;
 * unparseable bodies pass for the upstream to reject.
 */
const isTrustedCallbackURL = (callbackURL: string, options: AuthProxyOptions): boolean => {
  const url = Schema.decodeOption(Schema.URLFromString)(callbackURL);
  if (Option.isNone(url)) return true;
  return isTrustedWriteOrigin(
    url.value.origin,
    options.adapterOrigin,
    options.allowLocalOrigins,
    options.tenant,
  );
};

/**
 * Callback gate for sign-in POSTs. Better Auth redirects to callbackURL
 * after login, so an attacker-supplied https://evil.com must never reach
 * the API — reject it here per tenant, before proxying.
 */
const requireTrustedCallbackURL = (
  request: Request,
  body: string | undefined,
  options: AuthProxyOptions,
): Effect.Effect<void, AdapterError> =>
  Effect.gen(function* () {
    const path = new URL(request.url).pathname;
    if (request.method === "GET" || request.method === "HEAD") return;
    if (!path.startsWith("/auth/sign-in/") || body === undefined) return;
    const json = yield* Effect.try(() => JSON.parse(body) as unknown).pipe(
      Effect.orElseSucceed(() => null),
    );
    const parsed = Schema.decodeUnknownOption(CallbackBodySchema)(json);
    if (
      Option.isSome(parsed) &&
      parsed.value.callbackURL !== undefined &&
      !isTrustedCallbackURL(parsed.value.callbackURL, options)
    ) {
      return yield* new AdapterError({
        status: HttpStatus.Forbidden,
        message: "Untrusted auth callback",
      });
    }
  });

const proxyAuth = (
  request: Request,
  apiUrl: string,
  token: string | undefined,
  options: AuthProxyOptions,
) => {
  const pending = { value: undefined as string | undefined };
  return proxyUpstream({
    request,
    apiUrl,
    path: new URL(request.url).pathname,
    token,
    bodyMode: "none",
    unavailableMessage: "CMS auth unavailable",
    context: logContextFromRequest(request, "tom-adapter"),
    gate: Effect.gen(function* () {
      yield* requireTrustedWriteOrigin(request, {
        ...options,
        exemptSafeMethods: true,
        message: "Untrusted auth origin",
      });
      if (request.method !== "GET" && request.method !== "HEAD") {
        pending.value = yield* Effect.tryPromise({
          try: () => request.text(),
          catch: () =>
            new AdapterError({
              status: HttpStatus.BadRequest,
              message: "Unreadable auth request",
            }),
        });
      }
      yield* requireTrustedCallbackURL(request, pending.value, options);
    }),
    bodyReader: () => Effect.succeed(pending.value),
  });
};

export const handleAuthRoute = new Elysia().all(
  "/auth/*",
  async ({ request }) => {
    const env = await Effect.runPromise(Env.make(getRequestEnv(request)));
    return proxyAuth(request, env.API_URL ?? LOCAL_SERVICE_URLS.api, env.INTERNAL_API_TOKEN, {
      adapterOrigin: env.ADAPTER_URL ?? LOCAL_SERVICE_URLS.adapter,
      allowLocalOrigins: allowLocalOriginsForAdapter(env.ADAPTER_URL),
      tenant: tenantFromValue(env.TENANT),
    });
  },
  {
    detail: { description: "CMS auth proxy to the Tom API", tags: ["cms"] },
  },
);
