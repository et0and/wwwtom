import { Elysia } from "elysia";
import { CloudflareAdapter } from "elysia/adapter/cloudflare-worker";
import { openapi } from "@elysiajs/openapi";
import { Schema } from "effect";
import { CmsError, HttpError } from "@tom/types/errors";
import { logLevelFromEnv } from "@tom/utils/logging";
import { makeErrorHandler } from "@tom/utils/error-handler";
import { beginRequest } from "@tom/utils/request-context";
import { requireSophieTenant } from "@tom/utils/tenant";
import { attachRequestContext, attachRequestEnv } from "@tom/utils/worker";
import { type CloudflareEnv } from "@tom/utils/config";
import { HttpStatus } from "@tom/constants/http";
import { healthRoutes } from "./health";
import { requireInternalTokenBeforeHandle } from "./internal";
import { authRoutes } from "./auth";
import { cmsRoutes, cmsWriteRoutes } from "./cms";
import { internalArenaRoutes } from "./arena";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";
import { ogRoutes } from "./og";
import { oauthRoutes } from "./oauth";
import { gavinRoutes } from "./gavin";
import { queueHandler, type MessageBatch } from "./queue/consumer";

/**
 * Not-found error for a route that belongs to another tenant. Each app keeps
 * its own tagged error; the tenant logic is shared.
 */
const tenantNotFound = () => new HttpError({ message: "Not found", status: HttpStatus.NotFound });

export const app = new Elysia({
  adapter: CloudflareAdapter,
  name: "tom-api",
})
  .use(
    openapi({
      path: "/",
      specPath: "/openapi.json",
      documentation: {
        info: {
          title: "Tom API",
          version: "1.1.0",
          description: "A multi faceted API service",
        },
        servers: [
          { url: "https://api.tom.so", description: "Production API service" },
          { url: "https://staging-api.tom.so", description: "Staging API service, pre-prod" },
          { url: "https://dev-api.tom.so", description: "Development API service, unstable" },
        ],
        components: {
          securitySchemes: {
            InternalToken: {
              type: "apiKey",
              in: "header",
              name: INTERNAL_TOKEN_HEADER,
              description: "Shared secret the adapter presents to the API's protected routes",
            },
          },
        },
      },
    }),
  )
  .onRequest(async ({ set, request }) => {
    const { requestId, env, otel } = await beginRequest(request, set);
    attachRequestContext(request, {
      requestId,
      logLevel: logLevelFromEnv(env),
      ...(otel && { otel }),
    });
  })
  .onError(
    makeErrorHandler({
      service: "tom-api",
      unhandledAlertMessage: "Unhandled API error",
      classifyDomainError: (error) => {
        if (Schema.is(HttpError)(error)) {
          return { status: error.status, message: error.message };
        }

        if (!Schema.is(CmsError)(error)) return undefined;

        if (error.status < HttpStatus.InternalServerError) {
          return { status: error.status, message: error.message };
        }

        return {
          status: HttpStatus.InternalServerError,
          message: "Internal server error",
          alertOnServerError: true,
          alertMessage: "CMS request failed",
          genericOnServerError: true,
        };
      },
    }),
  )
  .use(healthRoutes)
  .use(oauthRoutes)
  // OG image generation is a public route: social crawlers (Twitter, Slack,
  // iMessage) fetch the image URL without any auth headers.
  .use(ogRoutes)
  // are.na content is Tom-only and internal: only the adapter calls it, with
  // the shared internal token. Sophie's blog reads its D1 CMS instead.
  .use(internalArenaRoutes)
  // The CMS is Sophie's only. Tom's editor is retired and its site reads
  // are.na, so no CMS read or write route exists on the Tom worker.
  .guard({ transform: requireSophieTenant(tenantNotFound) }, (app) =>
    app
      .use(cmsRoutes)
      .guard({ beforeHandle: requireInternalTokenBeforeHandle }, (cmsWrites) =>
        cmsWrites.use(cmsWriteRoutes),
      ),
  )
  .guard({ beforeHandle: requireInternalTokenBeforeHandle }, (app) =>
    app.use(authRoutes).use(gavinRoutes),
  )
  .compile();

export type ApiApp = typeof app;

const worker = {
  fetch: (request: Request, env: CloudflareEnv) => app.fetch(attachRequestEnv(request, env)),
  queue: (batch: MessageBatch, env: CloudflareEnv) => queueHandler(batch, env),
};

export default worker;
