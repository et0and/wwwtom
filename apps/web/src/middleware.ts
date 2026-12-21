import type { RequestEvent } from "@solidjs/web";
import type { CloudflareEnv } from "@tom/utils/config";
import { logLevelFromEnv, otelConfigFromEnv } from "@tom/utils/logging";
import type { LogContext } from "@tom/utils/logging";
import { createRequestQueryClient } from "~/data/query-client";
import { withPublicPageCache } from "~/server/public-page-cache";
import { handleFeed, handleRobots, handleSitemap } from "~/server/static-routes";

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
  event.locals.queryClient = createRequestQueryClient();

  const pathname = new URL(request.url).pathname;
  if (pathname === "/feed.xml") return handleFeed();
  if (pathname === "/sitemap.xml") return handleSitemap();
  if (pathname === "/robots.txt") return handleRobots();

  return withPublicPageCache(request, next);
}
