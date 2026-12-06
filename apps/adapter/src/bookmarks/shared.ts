import { Effect } from "effect";
import { HttpStatus, isErrorStatus } from "@tom/constants/http";
import { LOCAL_SERVICE_URLS } from "@tom/constants/service-urls";
import { tenantFromValue } from "@tom/utils/config";
import { Env } from "@tom/utils/env";
import { getRequestEnv, logContextFromRequest } from "@tom/utils/worker";
import { forwardHeaders, sessionHeaders, toProxiedResponse } from "../auth/forward";
import { allowLocalOriginsForAdapter } from "../origins";
import { callApi } from "../callApi";
import { AdapterError, runAdapter } from "../runtime";
import { simulatorEnv } from "../simulator";
import { requireTrustedWriteOrigin, type WriteOriginGateOptions } from "../write-origin-gate";

type TreatyResult<T> = {
  readonly data: T | null;
  readonly error: unknown;
  readonly status: number;
};

/**
 * Bookmarks are Tom's. Sophie's adapter never exposes them; local dev and
 * tests run without TENANT and keep the legacy shared behavior.
 */
export const requireBookmarksTenant = (request: Request): void => {
  if (tenantFromValue(getRequestEnv(request).TENANT) === "sophie") {
    throw new AdapterError({ status: HttpStatus.NotFound, message: "Not found" });
  }
};

/**
 * Typed client to the api's internal bookmark routes. Deployed stages reach
 * the api over the service binding; local dev and the e2e harness fall back
 * to API_URL. Token and session credential are attached here, never by the
 * browser.
 */
export const bookmarksApi = async (request: Request) => {
  const env = simulatorEnv(await Effect.runPromise(Env.make(getRequestEnv(request))), request);
  return {
    env,
    api: callApi(env.API_URL ?? LOCAL_SERVICE_URLS.api, {
      token: env.INTERNAL_API_TOKEN,
      fetcher: env.API?.fetch.bind(env.API),
      headers: sessionHeaders(request),
    }),
    context: logContextFromRequest(request, "tom-adapter"),
  };
};

export type BookmarksApi = Awaited<ReturnType<typeof bookmarksApi>>["api"];

const callBookmarks = <T>(
  call: () => Promise<TreatyResult<T>>,
  resource: string,
): Effect.Effect<T, AdapterError> =>
  Effect.tryPromise({
    try: call,
    catch: () =>
      new AdapterError({
        status: HttpStatus.BadGateway,
        message: `Bookmarks ${resource} unavailable`,
      }),
  }).pipe(
    Effect.flatMap((result) =>
      result.error === null && result.data !== null
        ? Effect.succeed(result.data)
        : Effect.fail(
            new AdapterError({
              status: isErrorStatus(result.status) ? result.status : HttpStatus.InternalServerError,
              message:
                result.status === HttpStatus.NotFound
                  ? `Bookmark ${resource} not found`
                  : `Bookmarks ${resource} request failed`,
            }),
          ),
    ),
  );

/** Proxy an internal bookmark read and unwrap its JSON body. */
export const proxyBookmarks = async <T>(
  request: Request,
  resource: string,
  call: (api: BookmarksApi) => Promise<TreatyResult<T>>,
): Promise<T> => {
  const { api, context } = await bookmarksApi(request);
  return runAdapter(
    callBookmarks(() => call(api), resource),
    (error) => error,
    context,
  );
};

const writeOriginOptions = (request: Request): WriteOriginGateOptions => {
  const env = getRequestEnv(request);
  return {
    adapterOrigin: env.ADAPTER_URL ?? LOCAL_SERVICE_URLS.adapter,
    allowLocalOrigins: allowLocalOriginsForAdapter(env.ADAPTER_URL),
    tenant: tenantFromValue(env.TENANT),
    exemptSafeMethods: false,
    message: "Untrusted bookmark write origin",
  };
};

/** Proxy a bookmark mutation behind the trusted-origin gate. */
export const writeBookmarks = async <T>(
  request: Request,
  resource: string,
  call: (api: BookmarksApi) => Promise<TreatyResult<T>>,
): Promise<T> => {
  const { api, context } = await bookmarksApi(request);
  return runAdapter(
    Effect.gen(function* () {
      yield* requireTrustedWriteOrigin(request, writeOriginOptions(request));
      return yield* callBookmarks(() => call(api), resource);
    }),
    (error) => error,
    context,
  );
};

/**
 * Raw-binding proxy for the public open redirect. The raw fetch keeps the
 * 302, `Location` and `no-store` intact; treaty would parse the body.
 */
export const proxyBookmarkRedirect = async (request: Request, id: string): Promise<Response> => {
  const { env, context } = await bookmarksApi(request);
  const apiUrl = env.API_URL ?? LOCAL_SERVICE_URLS.api;
  const fetcher = env.API === undefined ? fetch : env.API.fetch.bind(env.API);
  return runAdapter(
    Effect.gen(function* () {
      const upstream = yield* Effect.tryPromise({
        try: () =>
          fetcher(`${apiUrl}/internal/b/${id}`, {
            headers: forwardHeaders(request.headers, env.INTERNAL_API_TOKEN),
            redirect: "manual",
          }),
        catch: () =>
          new AdapterError({
            status: HttpStatus.BadGateway,
            message: "Bookmarks redirect unavailable",
          }),
      });
      return toProxiedResponse(upstream);
    }),
    (error) => error,
    context,
  );
};
