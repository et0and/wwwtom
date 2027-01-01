import { Elysia } from "elysia";
import { Effect } from "effect";
import { LOCAL_SERVICE_URLS } from "@tom/constants/service-urls";
import { Env } from "@tom/utils/env";
import { getRequestEnv, logContextFromRequest } from "@tom/utils/worker";
import { requireAdminSession } from "../frame/shared";
import { allowLocalOriginsForAdapter, tenantFromValue } from "../origins";
import { proxyUpstream } from "../upstream";
import { requireTrustedWriteOrigin } from "../write-origin-gate";

/**
 * Transparent proxy for the document archive (`/archive/*` → the archive
 * Worker's same path without the prefix). The archive Worker only trusts the
 * internal token, so every hop is gated here first: a trusted write origin
 * for mutations, then the admin session. Bodies stream through untouched so
 * a large upload never buffers whole in the adapter; downloads stream back
 * the same way via the proxied response.
 */
const proxyArchive = async (request: Request): Promise<Response> => {
  const env = await Effect.runPromise(Env.make(getRequestEnv(request)));
  const pathname = new URL(request.url).pathname;
  const path = pathname.slice("/archive".length) || "/";
  const archive = env.ARCHIVE;

  return proxyUpstream({
    request,
    apiUrl: env.ARCHIVE_URL ?? LOCAL_SERVICE_URLS.archive,
    path,
    token: env.INTERNAL_API_TOKEN,
    bodyMode: "stream",
    unavailableMessage: "Archive unavailable",
    context: logContextFromRequest(request, "tom-adapter"),
    gate: Effect.gen(function* () {
      yield* requireTrustedWriteOrigin(request, {
        adapterOrigin: env.ADAPTER_URL ?? LOCAL_SERVICE_URLS.adapter,
        allowLocalOrigins: allowLocalOriginsForAdapter(env.ADAPTER_URL),
        tenant: tenantFromValue(env.TENANT),
        exemptSafeMethods: true,
        message: "Untrusted archive origin",
      });
      yield* requireAdminSession(request, env);
    }),
    ...(archive !== undefined && {
      fetcher: (url: string, init: RequestInit) => archive.fetch(url, init),
    }),
  });
};

export const proxyArchiveRoute = new Elysia()
  .all("/archive", async ({ request }) => proxyArchive(request), {
    detail: { description: "Document archive proxy (admin session only)", tags: ["archive"] },
  })
  .all("/archive/*", async ({ request }) => proxyArchive(request), {
    detail: { description: "Document archive proxy (admin session only)", tags: ["archive"] },
  });
