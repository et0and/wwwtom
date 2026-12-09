import { Effect, Layer, Ref, Schema } from "effect";
import { Chat, Prompt } from "effect/ai";
import type { LanguageModel } from "effect/ai";
import type { HttpClient } from "effect/http";
import { liveHttpClient } from "@tom/utils/http";
import { ClayToolkit, clayTools, persona, readFacts } from "./clay.ts";
import type { BotEnv } from "./env.ts";
import { modelLayer as openAiChatLayer } from "./openai-chat.ts";
import { replyTo, type Turn } from "./telegram.ts";
import { appendMessages, countMessages, ensureTranscript, loadWindow } from "./transcript.ts";

const MAX_TOOL_ROUNDS = 3;

export class TurnError extends Schema.TaggedError<TurnError>()("TurnError", {
  message: Schema.String,
  cause: Schema.optional(Schema.Defect()),
}) {}

const modelLayer = (
  env: BotEnv,
  sessionId: string,
): Layer.Layer<LanguageModel.LanguageModel, never, HttpClient.HttpClient> =>
  openAiChatLayer(env, sessionId);

/** Everything one turn needs, built once per Durable Object instance. */
export const botLayer = (ctx: DurableObjectState, env: BotEnv) =>
  Layer.mergeAll(
    // The object id is one stable value per chat, which is what OpenCode Go
    // asks a client to send as its session.
    modelLayer(env, ctx.id.toString()),
    clayTools(ctx.storage, env),
  ).pipe(Layer.provideMerge(liveHttpClient()));

/**
 * One turn.
 *
 * The transcript lives in SQL and nothing is deleted, so the model is given a
 * window over the newest rows rather than a truncated copy of the conversation.
 * `Chat` still runs the turn: it owns the tool loop and appends the assistant's
 * answer and tool results to the prompt it was seeded with.
 *
 * The new messages are written before the reply. A failed send then retries
 * with the message already stored, which is harmless duplicate context, rather
 * than a duplicate message on the owner's phone.
 */
export const runTurn = (ctx: DurableObjectState, env: BotEnv, turn: Turn) =>
  Effect.gen(function* () {
    const toolkit = yield* ClayToolkit;
    const sql = ctx.storage.sql;

    yield* ensureTranscript(sql);

    const [window, stored, facts] = yield* Effect.all([
      loadWindow(sql),
      countMessages(sql),
      readFacts(ctx.storage),
    ]);

    const older = Math.max(0, stored - window.length);
    const seeded = window.length + 1;

    const chat = yield* Chat.fromPrompt(
      Prompt.make([
        { role: "system", content: persona(facts, older, env.OWNER_TIMEZONE) },
        ...window,
        { role: "user", content: turn.text },
      ]),
    );

    for (const _round of Array.from({ length: MAX_TOOL_ROUNDS }, (_, index) => index)) {
      // The prompt is already in the history, so every round sends it as-is.
      const response = yield* chat.generateText({ prompt: [], toolkit });
      if (response.toolCalls.length === 0) {
        const history = yield* Ref.get(chat.history);
        yield* appendMessages(sql, history.content.slice(seeded), turn.eventId);
        yield* replyTo(env, turn, response.text);
        return;
      }
    }

    return yield* new TurnError({ message: "The model never stopped calling tools" });
  });
