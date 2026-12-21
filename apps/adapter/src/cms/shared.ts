import { Effect, Schema } from "effect";
import { CmsPagingSchema, type CmsSlug, type CmsStatusFilter } from "@tom/schemas/cms";
import { HttpStatus, isErrorStatus } from "@tom/constants/http";
import { LOCAL_SERVICE_URLS } from "@tom/constants/service-urls";
import { Env } from "@tom/utils/env";
import { getRequestEnv, logContextFromRequest } from "@tom/utils/worker";
import type { LogContext } from "@tom/utils/logging";
import { callApi } from "../callApi";
import { AdapterError, runAdapter } from "../runtime";
import { allowLocalOriginsForAdapter, tenantFromValue } from "../origins";
import { requireTrustedWriteOrigin, type WriteOriginGateOptions } from "../write-origin-gate";
import { simulatorEnv } from "../simulator";
import { setPublicContentCache } from "@tom/utils/cache";
import { proxyUpstream } from "../upstream";

type TreatyCall<T> = Promise<{
  readonly data: T | null;
  readonly error: unknown;
  readonly status: number;
}>;

const proxyCms = <T>(call: TreatyCall<T>, resource: string, context: LogContext): Promise<T> =>
  runAdapter(
    Effect.tryPromise({
      try: () => call,
      catch: () =>
        new AdapterError({
          status: HttpStatus.BadGateway,
          message: `CMS ${resource} unavailable`,
        }),
    }).pipe(
      Effect.flatMap((result) =>
        result.error === null && result.data !== null
          ? Effect.succeed(result.data)
          : Effect.fail(
              new AdapterError({
                status: isErrorStatus(result.status)
                  ? result.status
                  : HttpStatus.InternalServerError,
                message:
                  result.status === HttpStatus.NotFound
                    ? `CMS ${resource} not found`
                    : `CMS ${resource} request failed`,
              }),
            ),
      ),
    ),
    (error) => error,
    context,
  );

const cmsApi = async (request: Request) => {
  const env = simulatorEnv(await Effect.runPromise(Env.make(getRequestEnv(request))), request);
  return {
    api: callApi(env.API_URL ?? LOCAL_SERVICE_URLS.api),
    apiUrl: env.API_URL ?? LOCAL_SERVICE_URLS.api,
    adapterOrigin: env.ADAPTER_URL ?? LOCAL_SERVICE_URLS.adapter,
    token: env.INTERNAL_API_TOKEN,
    context: logContextFromRequest(request, "tom-adapter"),
  };
};

export const POSTS_PAGE_SIZE = 5;
export const WORKS_PAGE_SIZE = 10;

export type CmsApi = Awaited<ReturnType<typeof cmsApi>>["api"];

export const proxyCachedCms = async <T>(
  request: Request,
  set: { headers: Record<string, string | number> },
  resource: string,
  call: (api: CmsApi) => TreatyCall<T>,
): Promise<T> => {
  const { api, context } = await cmsApi(request);
  const data = await proxyCms(call(api), resource, context);

  setPublicContentCache(request, set);

  return data;
};

const writeOriginOptions = (request: Request, adapterOrigin: string): WriteOriginGateOptions => {
  const env = getRequestEnv(request);
  return {
    adapterOrigin,
    allowLocalOrigins: allowLocalOriginsForAdapter(env.ADAPTER_URL),
    tenant: tenantFromValue(env.TENANT),
    exemptSafeMethods: false,
    message: "Untrusted write origin",
  };
};

const proxyWrite = (
  request: Request,
  apiUrl: string,
  adapterOrigin: string,
  token: string | undefined,
  context: LogContext,
) =>
  proxyUpstream({
    request,
    apiUrl,
    path: new URL(request.url).pathname.replace(/^\/content/, ""),
    token,
    bodyMode: "buffer",
    unavailableMessage: "CMS write unavailable",
    context,
    gate: requireTrustedWriteOrigin(request, writeOriginOptions(request, adapterOrigin)),
  });

const proxyAuthoredGet = (
  request: Request,
  apiUrl: string,
  adapterOrigin: string,
  token: string | undefined,
  context: LogContext,
) =>
  proxyUpstream({
    request,
    apiUrl,
    path: new URL(request.url).pathname.replace(/^\/content/, ""),
    token,
    bodyMode: "none",
    unavailableMessage: "CMS read unavailable",
    context,
    gate: requireTrustedWriteOrigin(request, writeOriginOptions(request, adapterOrigin)),
  });

export const proxyFile = (
  request: Request,
  apiUrl: string,
  token: string | undefined,
  context: LogContext,
) =>
  proxyUpstream({
    request,
    apiUrl,
    path: new URL(request.url).pathname.replace(/^\/content/, ""),
    token,
    bodyMode: "none",
    unavailableMessage: "CMS media unavailable",
    context,
  });

export const writeRoute = async ({ request }: { request: Request }) => {
  const { apiUrl, adapterOrigin, token, context } = await cmsApi(request);
  return proxyWrite(request, apiUrl, adapterOrigin, token, context);
};

export const authoredGetRoute = async ({ request }: { request: Request }) => {
  const { apiUrl, adapterOrigin, token, context } = await cmsApi(request);
  return proxyAuthoredGet(request, apiUrl, adapterOrigin, token, context);
};

export const mediaFileRoute = async ({ request }: { request: Request }) => {
  const { apiUrl, token, context } = await cmsApi(request);
  return proxyFile(request, apiUrl, token, context);
};

export type PostQuery = typeof CmsPagingSchema.Type;

type UpstreamQuery = {
  status?: CmsStatusFilter;
  category?: CmsSlug;
  excludeCategory?: CmsSlug;
};

export const toUpstreamQuery = (query: PostQuery): UpstreamQuery => {
  const { status, category, excludeCategory } = query;
  return {
    ...(status !== undefined && { status }),
    ...(category !== undefined && { category }),
    ...(excludeCategory !== undefined && { excludeCategory }),
  };
};

export const rejectWorkCategory = (query: PostQuery): void => {
  if (query.category !== undefined || query.excludeCategory !== undefined) {
    throw new AdapterError({
      status: HttpStatus.BadRequest,
      message: "Category filter not supported for works",
    });
  }
};

export const postQuerySchema = Schema.toStandardSchemaV1(CmsPagingSchema);

export const feedQuerySchema = Schema.toStandardSchemaV1(
  Schema.Struct({ limit: Schema.optional(Schema.FiniteFromString) }),
);

export const SlugParamsSchema = Schema.toStandardSchemaV1(Schema.Struct({ slug: Schema.String }));

export const RevisionParamsSchema = Schema.toStandardSchemaV1(
  Schema.Struct({ slug: Schema.String, revId: Schema.String }),
);

export const MediaParamsSchema = Schema.toStandardSchemaV1(Schema.Struct({ id: Schema.String }));

export { cmsApi };
