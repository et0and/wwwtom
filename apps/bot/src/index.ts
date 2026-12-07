import { Effect, Option, Schema } from "effect";
import { Webhook } from "standardwebhooks";
import { HttpStatus } from "@tom/constants/http";
import { ProblemType } from "@tom/constants/problem";
import { healthResponseSchema } from "@tom/schemas/health";
import { readCloudflareEnv } from "@tom/utils/config";
import { logLevelFromEnv, otelConfigFromResolvedEnv } from "@tom/utils/logging";
import {
  attachRequestContext,
  logContextFromRequest,
  runEffect,
  toErrorMessage,
  toProblemResponse,
} from "@tom/utils/worker";
import { BotSecrets, type BotEnv } from "./env.ts";
import { Bot } from "./object.ts";
import { toTurn, Turn } from "./photon.ts";

/** The Worker's env before the secret bundle is parsed and merged in. */
type WorkerEnv = Omit<BotEnv, keyof BotSecrets>;

class BotRequestError extends Schema.TaggedError<BotRequestError>()("BotRequestError", {
  message: Schema.String,
  cause: Schema.optional(Schema.Defect()),
}) {}

const webhookHeaders = (request: Request) => ({
  "webhook-id": request.headers.get("webhook-id") ?? "",
  "webhook-timestamp": request.headers.get("webhook-timestamp") ?? "",
  "webhook-signature": request.headers.get("webhook-signature") ?? "",
});

/**
 * Verify the signature over the exact bytes Photon signed, before parsing
 * anything. A rejected request never reaches a Durable Object.
 */
const verifyWebhook = (secret: string, request: Request, body: string): Effect.Effect<boolean> =>
  Effect.try({
    try: () => {
      new Webhook(secret).verify(body, webhookHeaders(request), { jsonParse: false });
    },
    catch: (cause) =>
      new BotRequestError({ message: "Photon signature verification failed", cause }),
  }).pipe(
    Effect.as(true),
    Effect.catch((error) =>
      Effect.gen(function* () {
        yield* Effect.logWarning(error.message, { error: toErrorMessage(error) });
        return false;
      }),
    ),
  );

const handleRequest = (request: Request, env: WorkerEnv): Effect.Effect<Response> =>
  Effect.gen(function* () {
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return Response.json(
        Schema.encodeSync(healthResponseSchema)({ status: "healthy", timestamp: Date.now() }),
      );
    }
    if (url.pathname !== "/photon") {
      return toProblemResponse(HttpStatus.NotFound, "Not found", { type: ProblemType.NotFound });
    }
    if (request.method !== "POST") {
      return toProblemResponse(HttpStatus.MethodNotAllowed, "Method not allowed");
    }

    const secrets = Option.getOrUndefined(Schema.decodeUnknownOption(BotSecrets)(env));
    if (secrets === undefined) {
      yield* Effect.logError("bot secrets are invalid");
      return toProblemResponse(HttpStatus.InternalServerError, "Bot secrets are invalid");
    }

    const body = yield* Effect.promise(() => request.text());
    if (!(yield* verifyWebhook(secrets.PHOTON_WEBHOOK_SECRET, request, body))) {
      return toProblemResponse(HttpStatus.BadRequest, "Invalid Photon signature", {
        type: ProblemType.Unauthorized,
      });
    }

    const turn = toTurn(request.headers.get("webhook-id") ?? "", body);
    if (turn === undefined) return new Response(null, { status: HttpStatus.NoContent });

    const queued = yield* Effect.tryPromise({
      try: () =>
        env.BOT.getByName(turn.spaceId).fetch("https://bot/enqueue", {
          method: "POST",
          body: JSON.stringify(Schema.encodeSync(Turn)(turn)),
        }),
      catch: (cause) =>
        new BotRequestError({ message: "Failed to reach the space Durable Object", cause }),
    }).pipe(
      Effect.tapError((error) =>
        Effect.logError(error.message, { spaceId: turn.spaceId, error: toErrorMessage(error) }),
      ),
      Effect.option,
    );

    // Photon retries a non-2xx, and the turn's dedupe key makes that safe.
    if (Option.isNone(queued) || !queued.value.ok) {
      return toProblemResponse(HttpStatus.ServiceUnavailable, "Failed to queue the turn", {
        type: ProblemType.Upstream,
      });
    }

    return new Response(null, { status: HttpStatus.NoContent });
  });

const worker = {
  fetch: async (request: Request, rawEnv: WorkerEnv): Promise<Response> => {
    // Resolve the TOM_SECRETS bundle into plain vars first; the spread keeps
    // the BOT binding and the plain vars from the Worker's own env.
    const resolved = await readCloudflareEnv(rawEnv);
    const env: WorkerEnv = {
      ...resolved,
      BOT: rawEnv.BOT,
      AGENT_BASE_URL: rawEnv.AGENT_BASE_URL,
      AGENT_MODEL: rawEnv.AGENT_MODEL,
    };

    const otel = otelConfigFromResolvedEnv(resolved);
    attachRequestContext(request, {
      requestId: crypto.randomUUID(),
      logLevel: logLevelFromEnv(env),
      ...(otel && { otel }),
    });

    return runEffect(handleRequest(request, env), logContextFromRequest(request, "wwwtom-bot"));
  },
};

export default worker;

// Cloudflare finds a Durable Object class by its export from the Worker's main
// module. `className` on the binding defaults to the binding name, so the class
// must be exported as `Bot`.
export { Bot };
