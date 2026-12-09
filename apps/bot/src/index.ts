import { Effect, Option, Schema } from "effect";
import { HttpStatus } from "@tom/constants/http";
import { ProblemType } from "@tom/constants/problem";
import { healthResponseSchema } from "@tom/schemas/health";
import { timingSafeEqual } from "@tom/utils/auth";
import { readCloudflareEnv } from "@tom/utils/config";
import { logLevelFromEnv, otelConfigFromResolvedEnv } from "@tom/utils/logging";
import {
  attachRequestContext,
  logContextFromRequest,
  runEffect,
  toErrorMessage,
  toProblemResponse,
} from "@tom/utils/worker";
import { resolveBotEnv, type BotBindings, type BotEnv } from "./env.ts";
import { Bot } from "./object.ts";
import { toTurn, Turn } from "./telegram.ts";

class BotRequestError extends Schema.TaggedError<BotRequestError>()("BotRequestError", {
  message: Schema.String,
  cause: Schema.optional(Schema.Defect()),
}) {}

const handleRequest = (request: Request, env: BotEnv): Effect.Effect<Response> =>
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

    const provided = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
    if (!(yield* Effect.sync(() => timingSafeEqual(provided, env.TELEGRAM_WEBHOOK_SECRET)))) {
      return toProblemResponse(HttpStatus.BadRequest, "Invalid Telegram secret token", {
        type: ProblemType.Unauthorized,
      });
    }

    const body = yield* Effect.promise(() => request.text());
    const turn = toTurn(body, env.TELEGRAM_OWNER_ID);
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
  fetch: async (request: Request, rawEnv: BotBindings): Promise<Response> => {
    // A misconfigured bundle is a deploy error, not a request error: let it
    // throw so the runtime logs it and Telegram retries the delivery.
    const meta = await readCloudflareEnv(rawEnv);
    const env = await resolveBotEnv(rawEnv);

    const otel = otelConfigFromResolvedEnv(meta);
    attachRequestContext(request, {
      requestId: crypto.randomUUID(),
      logLevel: logLevelFromEnv(meta),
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
