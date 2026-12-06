import type { RequestEvent } from "@solidjs/web";
import { Option, Schema } from "effect";
import { BookmarkId } from "@tom/schemas/bookmarks";
import type { CloudflareEnv } from "@tom/utils/config";
import { logLevelFromEnv, otelConfigFromEnv } from "@tom/utils/logging";
import type { LogContext } from "@tom/utils/logging";
import { getAdapterBaseUrl } from "~/data/adapter";
import { createRequestQueryClient } from "~/data/query-client";
import { withPublicPageCache } from "~/server/public-page-cache";
import { handleFeed, handleRobots, handleSitemap } from "~/server/static-routes";

const bookmarkPath = /^\/b\/([^/]+)$/u;

/**
 * Proxy a public bookmark open to the adapter without following its 302.
 * The adapter records the open and answers with the Location header. A 404
 * falls through to the site's own 404 page.
 */
const proxyBookmark = async (request: Request, id: string): Promise<Response> => {
  const headers = new Headers();
  const simulator = request.headers.get("x-use-simulator");
  if (simulator !== null) headers.set("x-use-simulator", simulator);
  return fetch(`${getAdapterBaseUrl()}/b/${id}`, {
    method: request.method,
    headers,
    redirect: "manual",
  });
};

/**
 * Per-request server middleware (start mode). Runs inside the request-event
 * scope for every dispatched request — pages and the non-HTML endpoints
 * below — so getRequestEvent() answers everywhere.
 */
export default async function middleware(event: RequestEvent, next: () => Promise<Response>) {
  const request = event.request;
  const env: CloudflareEnv = {
    ...(process.env.LOG_LEVEL !== undefined && { LOG_LEVEL: process.env.LOG_LEVEL }),
    ...(process.env.AXIOM_TOKEN !== undefined && { AXIOM_TOKEN: process.env.AXIOM_TOKEN }),
    ...(process.env.OTEL_ENDPOINT !== undefined && { OTEL_ENDPOINT: process.env.OTEL_ENDPOINT }),
    ...(process.env.OTEL_TRACES_DATASET !== undefined && {
      OTEL_TRACES_DATASET: process.env.OTEL_TRACES_DATASET,
    }),
    ...(process.env.OTEL_LOGS_DATASET !== undefined && {
      OTEL_LOGS_DATASET: process.env.OTEL_LOGS_DATASET,
    }),
  };
  const otel = await otelConfigFromEnv(env).catch(() => undefined);

  const logContext: LogContext = {
    serviceName: "tom-web",
    requestId: crypto.randomUUID(),
    method: request.method,
    path: new URL(request.url).pathname,
    url: request.url,
    logLevel: logLevelFromEnv(env),
    ...(otel && { otel }),
  };
  event.locals.logContext = logContext;
  // One fresh query cache per request so parallel SSR renders never share
  // cache state (Solid 2 request scopes are async-local).
  event.locals.queryClient = createRequestQueryClient();

  const pathname = new URL(request.url).pathname;
  if (pathname === "/feed.xml") return handleFeed();
  if (pathname === "/sitemap.xml") return handleSitemap();
  if (pathname === "/robots.txt") return handleRobots();

  const bookmark = bookmarkPath.exec(pathname);
  if (bookmark?.[1] !== undefined && (request.method === "GET" || request.method === "HEAD")) {
    const id = Schema.decodeOption(BookmarkId)(bookmark[1]);
    if (Option.isSome(id)) {
      const response = await proxyBookmark(request, id.value);
      if (response.status !== 404) return response;
    }
  }

  return withPublicPageCache(request, next);
}
