import { Effect } from "effect";
import { HttpStatus, isErrorStatus } from "@tom/constants/http";
import { LOCAL_SERVICE_URLS } from "@tom/constants/service-urls";
import { Env } from "@tom/utils/env";
import { getRequestEnv } from "@tom/utils/worker";
import type { PaginationQuery } from "@tom/schemas/params";
import { sessionHeaders } from "../auth/forward";
import { callApi } from "../callApi";
import { simulatorEnv } from "../simulator";
import { AdapterError } from "../runtime";

export type ArenaApi = ReturnType<typeof callApi>;

/**
 * Typed client to the internal are.na routes. Deployed stages reach api over
 * the service binding (same colo, no public hostname); local dev and the e2e
 * harness fall back to API_URL. The internal token is attached here, never by
 * the browser.
 */
export const arenaApi = async (request: Request): Promise<ArenaApi> => {
  const env = simulatorEnv(await Effect.runPromise(Env.make(getRequestEnv(request))), request);
  const session = sessionHeaders(request);
  return callApi(env.API_URL ?? LOCAL_SERVICE_URLS.api, {
    token: env.INTERNAL_API_TOKEN,
    fetcher: env.API?.fetch.bind(env.API),
    // The api decides cache policy from the session credential, so a
    // signed-in read must arrive with the browser's cookie or bearer token.
    ...(Object.keys(session).length > 0 && { headers: session }),
  });
};

/**
 * Unwrap an internal are.na read and forward its cache policy. The api owns
 * `Cache-Control` (it knows which reads are public and session-free), so the
 * adapter copies the headers onto the public response instead of deciding
 * again. Failures become AdapterErrors for the global onError hook.
 */
type ArenaResponse = {
  readonly data: unknown;
  readonly error: unknown;
  readonly status: number;
  readonly headers: HeadersInit | undefined;
};

export const proxyArena = async <R extends ArenaResponse>(
  call: Promise<R>,
  set: { headers: Record<string, string | number> },
  resource: string,
): Promise<NonNullable<R["data"]>> => {
  const result = await call;
  if (result.error !== null || result.data === null) {
    throw new AdapterError({
      status: isErrorStatus(result.status) ? result.status : HttpStatus.InternalServerError,
      message:
        result.status === HttpStatus.NotFound
          ? `Arena ${resource} not found`
          : `Arena ${resource} request failed`,
    });
  }
  const headers = new Headers(result.headers);
  const cacheControl = headers.get("cache-control");
  const cdnCacheControl = headers.get("cdn-cache-control");
  if (cacheControl !== null) set.headers["Cache-Control"] = cacheControl;
  if (cdnCacheControl !== null) set.headers["CDN-Cache-Control"] = cdnCacheControl;
  return result.data as NonNullable<R["data"]>;
};

import {
  arenaListQuerySchema as sharedArenaListQuerySchema,
  BlockIdParamsSchema as SharedBlockIdParamsSchema,
  ChannelSlugParamsSchema as SharedChannelSlugParamsSchema,
  feedQuerySchema as sharedFeedQuerySchema,
  IdOrSlugParamsSchema as SharedIdOrSlugParamsSchema,
  SlugParamsSchema as SharedSlugParamsSchema,
} from "@tom/schemas/params";

export const arenaListQuerySchema = sharedArenaListQuerySchema;
export const BlockIdParamsSchema = SharedBlockIdParamsSchema;
export const ChannelSlugParamsSchema = SharedChannelSlugParamsSchema;
export const feedQuerySchema = sharedFeedQuerySchema;
export const IdOrSlugParamsSchema = SharedIdOrSlugParamsSchema;
export const arenaSlugParamsSchema = SharedSlugParamsSchema;

/**
 * The pagination fields the caller set, or `undefined` when none were. Keys
 * without a value are omitted rather than passed as `undefined`: the Arena
 * client spreads these over its defaults, so an explicit `per: undefined`
 * would clobber the default page size.
 */
export const pagingParams = (query: PaginationQuery) => {
  const paging = toPaginationAttributes(query);
  return paging === undefined ? undefined : { query: paging };
};

export const toPaginationAttributes = (query: PaginationQuery) => {
  const { page, per, sort, direction } = query;
  if ([page, per, sort, direction].every((value) => value === undefined)) return undefined;
  return {
    ...(page !== undefined && { page }),
    ...(per !== undefined && { per }),
    ...(sort !== undefined && { sort }),
    ...(direction !== undefined && { direction }),
  };
};
