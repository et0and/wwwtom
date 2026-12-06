import { Elysia } from "elysia";
import { CloudflareAdapter } from "elysia/adapter/cloudflare-worker";
import { openapi } from "@elysiajs/openapi";
import { Effect, Schema } from "effect";
import { CmsError, HttpError } from "@tom/types/errors";
import { otelConfigFromEnv, logLevelFromEnv } from "@tom/utils/logging";
import {
  attachRequestContext,
  attachRequestEnv,
  errorDetailsFromRequest,
  getRequestEnv,
  problemTypeForStatus,
  sendErrorAlert,
  toProblemResponse,
  toValidationProblems,
} from "@tom/utils/worker";
import { tenantFromValue, type CloudflareEnv } from "@tom/utils/config";
import { HttpStatus } from "@tom/constants/http";
import { ProblemType } from "@tom/constants/problem";
import { healthRoutes } from "./health";
import { requireInternalTokenBeforeHandle } from "./internal";
import { authRoutes } from "./auth";
import { cmsRoutes, cmsWriteRoutes } from "./cms";
import { internalArenaRoutes } from "./arena";
import { internalBookmarksRoutes } from "./bookmarks";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";
import { ogRoutes } from "./og";
import { oauthRoutes } from "./oauth";
import { gavinRoutes } from "./gavin";
import { queueHandler, type MessageBatch } from "./queue/consumer";

/**
 * Route gate for tenant-specific surfaces. Unset `TENANT` keeps the legacy
 * shared app (local dev, tests); a named tenant sees only its own routes.
 */
const requireTenantBeforeHandle =
  (tenant: "tom" | "sophie") =>
  ({ request }: { request: Request }): void => {
    const current = tenantFromValue(getRequestEnv(request).TENANT);
    if (current !== undefined && current !== tenant) {
      throw new HttpError({ message: "Not found", status: HttpStatus.NotFound });
    }
  };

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
    const requestId = crypto.randomUUID();
    set.headers["x-request-id"] = requestId;
    const env = getRequestEnv(request);
    const otel = await otelConfigFromEnv(env);
    attachRequestContext(request, {
      requestId,
      logLevel: logLevelFromEnv(env),
      ...(otel && { otel }),
    });
  })
  .onError(({ code, error, request }) => {
    Effect.runFork(Effect.logError("API error", { code, cause: String(error) }));
    if (Schema.is(HttpError)(error)) {
      const status = error.status;
      const type = problemTypeForStatus(status);
      if (status >= HttpStatus.InternalServerError) {
        Effect.runFork(
          Effect.logError("HTTP service error", {
            path: request.url,
            status,
            message: error.message,
          }),
        );
      } else {
        Effect.runFork(
          Effect.logWarning("HTTP client error", {
            path: request.url,
            status,
            message: error.message,
          }),
        );
      }
      return toProblemResponse(status, error.message, {
        ...(type && { type }),
        instance: request.url,
      });
    }
    if (Schema.is(CmsError)(error)) {
      const isKnownClientError =
        error.status === HttpStatus.BadRequest ||
        error.status === HttpStatus.Unauthorized ||
        error.status === HttpStatus.Forbidden ||
        error.status === HttpStatus.NotFound ||
        error.status === HttpStatus.Conflict ||
        error.status === HttpStatus.PayloadTooLarge;
      if (isKnownClientError) {
        Effect.runFork(
          Effect.logWarning("CMS client error", { path: request.url, status: error.status }),
        );
        const type = problemTypeForStatus(error.status);
        return toProblemResponse(error.status, error.message, {
          ...(type && { type }),
          instance: request.url,
        });
      }
      void sendErrorAlert(
        getRequestEnv(request),
        "CMS request failed",
        error,
        errorDetailsFromRequest(request, { service: "tom-api", status: error.status }),
      );
      return toProblemResponse(HttpStatus.InternalServerError, "Internal server error");
    }
    if (code === "NOT_FOUND") {
      Effect.runFork(Effect.logWarning("Not found", { path: request.url }));
      return toProblemResponse(HttpStatus.NotFound, "Not found", {
        type: ProblemType.NotFound,
        instance: request.url,
      });
    }
    if (code === "VALIDATION") {
      Effect.runFork(Effect.logWarning("Validation error", { path: request.url }));
      const errors = toValidationProblems(error);
      return toProblemResponse(HttpStatus.BadRequest, "Validation error", {
        type: ProblemType.Validation,
        instance: request.url,
        ...(errors && { errors }),
      });
    }
    void sendErrorAlert(
      getRequestEnv(request),
      "Unhandled API error",
      error,
      errorDetailsFromRequest(request, {
        service: "tom-api",
        status: HttpStatus.InternalServerError,
      }),
    );
    return toProblemResponse(HttpStatus.InternalServerError, "Internal server error");
  })
  .use(healthRoutes)
  .use(oauthRoutes)
  // OG image generation is a public route: social crawlers (Twitter, Slack,
  // iMessage) fetch the image URL without any auth headers.
  .use(ogRoutes)
  // are.na content is Tom-only and internal: only the adapter calls it, with
  // the shared internal token. Sophie's blog reads its D1 CMS instead.
  .use(internalArenaRoutes)
  // Bookmarks are Tom's data: the adapter proxies them, and the api owns KV.
  // The group is internal-token and Tom-tenant gated.
  .use(internalBookmarksRoutes)
  // The CMS is Sophie's only. Tom's editor is retired and its site reads
  // are.na, so no CMS read or write route exists on the Tom worker.
  .guard({ beforeHandle: requireTenantBeforeHandle("sophie") }, (app) =>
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
