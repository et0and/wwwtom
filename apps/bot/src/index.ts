import { Effect, Option, Schema } from "effect";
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
import { BotSecrets, type BotBindings } from "./env.ts";
import { Bot } from "./object.ts";
import { toTurn, Turn } from "./telegram.ts";

/** The Worker's env before the secret bundle is parsed and merged in. */
type WorkerEnv = BotBindings;

class BotRequestError extends Schema.TaggedError<BotRequestError>()("BotRequestError", {
  message: Schema.String,
  cause: Schema.optional(Schema.Defect()),
}) {}

const encoder = new TextEncoder();

/**
 * Constant-time byte compare, so a wrong secret guess leaks nothing through
 * timing. Lengths are compared first, which is not secret. WebCrypto has no
 * portable primitive for this, and the Cloudflare-only `timingSafeEqual` would
 * not run under Node in the tests.
 */
const constantTimeEqual = (left: Uint8Array, right: Uint8Array): boolean => {
  if (left.byteLength !== right.byteLength) return false;
  const diff = left.reduce((acc, byte, index) => acc | (byte ^ (right[index] ?? 0)), 0);
  return diff === 0;
};

const secretMatches = (provided: string, expected: string): Effect.Effect<boolean> =>
  Effect.sync(() => constantTimeEqual(encoder.encode(provided), encoder.encode(expected)));

const handleRequest = (request: Request, env: WorkerEnv): Effect.Effect<Response> =>
  Effect.gen(function* () {
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return Response.json(
        Schema.encodeSync(healthResponseSchema)({ status: "healthy", timestamp: Date.now() }),
      );
    }
    if (url.pathname !== "/telegram") {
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

    const provided = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
    if (!(yield* secretMatches(provided, secrets.TELEGRAM_WEBHOOK_SECRET))) {
      return toProblemResponse(HttpStatus.BadRequest, "Invalid Telegram secret token", {
        type: ProblemType.Unauthorized,
      });
    }

    const body = yield* Effect.promise(() => request.text());
    const turn = toTurn(body, secrets.TELEGRAM_OWNER_ID);
    if (turn === undefined) return new Response(null, { status: HttpStatus.NoContent });

    const queued = yield* Effect.tryPromise({
      try: () =>
        env.Bot.getByName(turn.chatId).fetch("https://bot/enqueue", {
          method: "POST",
          body: JSON.stringify(Schema.encodeSync(Turn)(turn)),
        }),
      catch: (cause) =>
        new BotRequestError({ message: "Failed to reach the chat Durable Object", cause }),
    }).pipe(
      Effect.tapError((error) =>
        Effect.logError(error.message, { chatId: turn.chatId, error: toErrorMessage(error) }),
      ),
      Effect.option,
    );

    // Telegram retries a non-2xx, and the turn's dedupe key makes that safe.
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
    // the Bot binding and the plain vars from the Worker's own env.
    const resolved = await readCloudflareEnv(rawEnv);
    const env: WorkerEnv = {
      ...resolved,
      Bot: rawEnv.Bot,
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
