import { DateTime, Effect, Layer, Ref, Schema } from "effect";
import { Chat, Prompt, Tool, Toolkit } from "effect/ai";
import type { LanguageModel } from "effect/ai";
import * as Arr from "effect/Array";
import type { HttpClient } from "effect/http";
import { BackingPersistence, PersistenceError } from "effect/persistence/Persistence";
import type { BackingPersistenceStore } from "effect/persistence/Persistence";
import { liveHttpClient } from "@tom/utils/http";
import type { BotEnv } from "./env.ts";
import { modelLayer as openAiChatLayer } from "./openai-chat.ts";
import { replyTo, type Turn } from "./telegram.ts";

/** The store id `Chat.layerPersisted` prefixes every chat key with. */
const CHAT_STORE_ID = "alchemy.chat";
const MAX_TOOL_ROUNDS = 3;

export class TurnError extends Schema.TaggedError<TurnError>()("TurnError", {
  message: Schema.String,
  cause: Schema.optional(Schema.Defect()),
}) {}

/**
 * `BackingPersistence` over Durable Object storage. One key per chat, prefixed
 * by store id, so a space DO holds only its own conversations.
 */
const backingStore = (storeId: string, storage: DurableObjectStorage): BackingPersistenceStore => {
  const prefixed = (key: string) => `${storeId}:${key}`;
  const failed = (operation: string, key?: string) => (cause: unknown) =>
    PersistenceError.make({
      message: `Failed to ${operation}${key === undefined ? "" : ` key ${key}`} in Durable Object storage`,
      cause,
    });

  return {
    get: (key) =>
      Effect.tryPromise({
        try: () => storage.get<object>(prefixed(key)),
        catch: failed("get", key),
      }),
    getMany: (keys) =>
      Effect.tryPromise({
        try: () => storage.get<object>(keys.map(prefixed)),
        catch: failed("getMany"),
      }).pipe(Effect.map((values) => Arr.map(keys, (key) => values.get(prefixed(key))))),
    set: (key, value, _ttl) =>
      Effect.tryPromise({
        try: () => storage.put({ [prefixed(key)]: value }),
        catch: failed("set", key),
      }),
    setMany: (entries) =>
      Effect.tryPromise({
        try: () =>
          storage.put(Object.fromEntries(entries.map(([key, value]) => [prefixed(key), value]))),
        catch: failed("setMany"),
      }),
    remove: (key) =>
      Effect.tryPromise({
        try: () => storage.delete(prefixed(key)),
        catch: failed("remove", key),
      }).pipe(Effect.asVoid),
    clear: Effect.gen(function* () {
      const stored = yield* Effect.tryPromise({
        try: () => storage.list({ prefix: `${storeId}:` }),
        catch: failed("clear"),
      });
      const keys = [...stored.keys()];
      if (keys.length === 0) return;
      yield* Effect.tryPromise({ try: () => storage.delete(keys), catch: failed("clear") }).pipe(
        Effect.asVoid,
      );
    }),
  };
};

export const chatLayer = (storage: DurableObjectStorage): Layer.Layer<Chat.Persistence> =>
  Chat.layerPersisted({ storeId: CHAT_STORE_ID }).pipe(
    Layer.provide(
      Layer.succeed(
        BackingPersistence,
        BackingPersistence.of({
          make: (storeId) => Effect.sync(() => backingStore(storeId, storage)),
        }),
      ),
    ),
  );

const modelLayer = (
  env: BotEnv,
  sessionId: string,
): Layer.Layer<LanguageModel.LanguageModel, never, HttpClient.HttpClient> =>
  openAiChatLayer(env, sessionId);

const CurrentTime = Tool.make("current_time", {
  description: "Read the current time in ISO 8601 format.",
  success: Schema.String,
});

const BotToolkit = Toolkit.make(CurrentTime);

const toolsLayer = BotToolkit.toLayer(
  BotToolkit.of({
    current_time: () =>
      Effect.gen(function* () {
        const now = yield* DateTime.now;
        return DateTime.formatIso(now);
      }),
  }),
);

/** Everything one turn needs, built once per Durable Object instance. */
export const botLayer = (ctx: DurableObjectState, env: BotEnv) =>
  Layer.mergeAll(
    chatLayer(ctx.storage),
    // The object id is one stable value per chat, which is what OpenCode Go
    // asks a client to send as its session.
    modelLayer(env, ctx.id.toString()),
    toolsLayer,
  ).pipe(Layer.provideMerge(liveHttpClient()));

/**
 * Cut the history back to a byte budget without separating an assistant tool
 * call from the tool result that answers it.
 *
 * A SQLite-backed Durable Object allows 8 MB per value, and the whole exported
 * chat is one value that is read and rewritten on every turn. 1 MiB keeps that
 * read cheap and leaves room for the incoming message and tool rounds.
 */
export const MAX_HISTORY_BYTES = 1024 * 1024;

const byteSize = (message: Prompt.Message): number =>
  new TextEncoder().encode(JSON.stringify(message)).byteLength;

export const trimHistory = (
  content: ReadonlyArray<Prompt.Message>,
  budget: number = MAX_HISTORY_BYTES,
): ReadonlyArray<Prompt.Message> => {
  // suffix[index] is the encoded size of every message from `index` to the end.
  const suffix = content.reduceRight<ReadonlyArray<number>>(
    (totals, message) => [(totals[0] ?? 0) + byteSize(message), ...totals],
    [0],
  );

  const start = suffix.findIndex((total) => total <= budget);
  if (start <= 0) return content;

  // A window may only begin on a user message, so a tool result never arrives
  // without the assistant tool call that produced it. When no user message
  // remains at or after `start`, fall back to the last one before it.
  const nextUser = content.findIndex((message, index) => index >= start && message.role === "user");
  if (nextUser !== -1) return content.slice(nextUser);

  const previousUser = content.reduce(
    (found, message, index) => (index < start && message.role === "user" ? index : found),
    -1,
  );
  return previousUser === -1 ? content : content.slice(previousUser);
};

const compact = (chat: Chat.Persisted): Effect.Effect<void> =>
  Effect.gen(function* () {
    const history = yield* Ref.get(chat.history);
    const content = trimHistory(history.content);
    if (content.length === history.content.length) return;

    const note = `Compacted ${history.content.length - content.length} earlier messages.`;
    yield* Ref.set(chat.history, Prompt.make([{ role: "system", content: note }, ...content]));
  });

/**
 * One turn: compact, ask the model until it stops calling tools, reply. A
 * failed send fails the turn, which leaves it queued for the alarm to retry.
 */
export const runTurn = (ctx: DurableObjectState, env: BotEnv, turn: Turn) =>
  Effect.gen(function* () {
    const persistence = yield* Chat.Persistence;
    const toolkit = yield* BotToolkit;
    const chat = yield* persistence.getOrCreate(turn.chatId);

    yield* compact(chat);

    for (const round of Array.from({ length: MAX_TOOL_ROUNDS }, (_, index) => index)) {
      const response = yield* chat.generateText({
        prompt: round === 0 ? turn.text : [],
        toolkit,
      });
      if (response.toolCalls.length === 0) {
        yield* replyTo(env, turn, response.text);
        return;
      }
    }

    return yield* new TurnError({ message: "The model never stopped calling tools" });
  });
