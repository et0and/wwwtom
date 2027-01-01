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
import { archiveIntegration } from "./archive";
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

/**
 * The guestbook session cookie is a bearer token, so logs and alerts must not
 * carry it: anyone who can read Axiom, Workers Logs or the Telegram chat could
 * replay it. Annotate a stable hash instead, which still correlates requests
 * from one signed-in visitor without exposing the credential.
 */
const sessionFingerprint = async (token: string): Promise<string> => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16);
};

/**
 * Not-found error for a route that belongs to another tenant. Each app keeps
 * its own tagged error; the tenant logic is shared.
 */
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
        // Local editors are trusted only when this worker itself runs on
        // localhost — never on the request hostname, which a client
        // controls, and never via NODE_ENV, which harnesses run as
        // production. Each tenant trusts only its own hosts (TENANT).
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
      // Archive downloads carry their filename here; without exposing it a
      // cross-origin fetch cannot read it (anchor downloads still work).
      exposeHeaders: ["Content-Disposition"],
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
  // are.na content, the guestbook, the desk frame and the document archive
  // are Tom-only: Sophie's blog reads its CMS and its adapter binds no
  // database to hold guestbook entries.
  .guard({ transform: requireTomTenant(tenantNotFound) }, (app) =>
    app
      .use(arenaIntegration)
      .use(guestbookIntegration)
      .use(frameIntegration)
      .use(gavinIntegration)
      .use(archiveIntegration),
  )
  // The CMS is Sophie-only. Tom's editor is retired and its site reads
  // are.na, so no CMS read or write route exists on the Tom adapter.
  .guard({ transform: requireSophieTenant(tenantNotFound) }, (app) => app.use(cmsIntegration))
  .compile();

export type AdapterApp = typeof app;

const worker = {
  fetch: (request: Request, env: CloudflareEnv) => app.fetch(attachRequestEnv(request, env)),
};

export default worker;
