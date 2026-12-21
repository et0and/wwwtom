import { Elysia } from "elysia";
import { CloudflareAdapter } from "elysia/adapter/cloudflare-worker";
import { cors } from "@elysiajs/cors";
import { Option, Schema } from "effect";
import { logLevelFromEnv } from "@tom/utils/logging";
import { makeErrorHandler } from "@tom/utils/error-handler";
import { beginRequest } from "@tom/utils/request-context";
import { requireSophieTenant, requireTomTenant } from "@tom/utils/tenant";
import { attachRequestContext, attachRequestEnv, getRequestEnv } from "@tom/utils/worker";
import type { CloudflareEnv } from "@tom/utils/config";
import { HttpStatus } from "@tom/constants/http";
import { AdapterError } from "./runtime";
import { allowLocalOriginsForAdapter, isTrustedWebOrigin, tenantFromValue } from "./origins";
import { arenaIntegration } from "./arena";
import { authIntegration } from "./auth";
import { cmsIntegration } from "./cms";
import { frameIntegration } from "./frame";
import { gavinIntegration } from "./gavin";
import { guestbookIntegration } from "./guestbook";
import { githubIntegration } from "./github";
import { imageIntegration } from "./image";
import { ogIntegration } from "./og";
import { weatherIntegration } from "./weather";

const VISITOR_SESSION_MAX_AGE = 60 * 60 * 24 * 90;

const sessionFingerprint = async (token: string): Promise<string> => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16);
};

const tenantNotFound = () =>
  new AdapterError({ status: HttpStatus.NotFound, message: "Not found" });

export const app = new Elysia({
  adapter: CloudflareAdapter,
  name: "tom-adapter",
})
  .use(
    cors({
      origin: (request) => {
        const origin = request.headers.get("origin");
        if (!origin) return false;
        const env = getRequestEnv(request);
        return isTrustedWebOrigin(
          origin,
          allowLocalOriginsForAdapter(env.ADAPTER_URL),
          tenantFromValue(env.TENANT),
        );
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "x-use-simulator"],
    }),
  )
  .derive(async ({ set, request, cookie }) => {
    const { requestId, env, otel } = await beginRequest(request, set);

    const visitorId = Option.match(
      Schema.decodeUnknownOption(Schema.String)(cookie.tom_session?.value),
      {
        onNone: () => {
          const generated = crypto.randomUUID();
          cookie.tom_session?.set({
            value: generated,
            maxAge: VISITOR_SESSION_MAX_AGE,
            httpOnly: true,
            secure: env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
          });
          return generated;
        },
        onSome: (value) => value,
      },
    );

    const guestbookSession = Option.getOrElse(
      Schema.decodeUnknownOption(Schema.String)(cookie.guestbook_session?.value),
      () => null,
    );

    attachRequestContext(request, {
      requestId,
      sessionId: guestbookSession === null ? visitorId : await sessionFingerprint(guestbookSession),
      logLevel: logLevelFromEnv(env),
      ...(otel && { otel }),
    });
  })
  .onError(
    makeErrorHandler({
      service: "tom-adapter",
      unhandledAlertMessage: "Unhandled adapter error",
      classifyDomainError: (error) =>
        Schema.is(AdapterError)(error)
          ? {
              status: error.status,
              message: error.message,
              alertOnServerError: true,
              alertMessage: `Adapter ${error.status} error`,
            }
          : undefined,
    }),
  )
  .use(authIntegration)
  .use(githubIntegration)
  .use(imageIntegration)
  .use(ogIntegration)
  .use(weatherIntegration)
  .guard({ transform: requireTomTenant(tenantNotFound) }, (app) =>
    app.use(arenaIntegration).use(guestbookIntegration).use(frameIntegration).use(gavinIntegration),
  )
  .guard({ transform: requireSophieTenant(tenantNotFound) }, (app) => app.use(cmsIntegration))
  .compile();

export type AdapterApp = typeof app;

const worker = {
  fetch: (request: Request, env: CloudflareEnv) => app.fetch(attachRequestEnv(request, env)),
};

export default worker;
