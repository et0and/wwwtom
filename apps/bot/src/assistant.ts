import { AnthropicClient, AnthropicLanguageModel } from "@effect/ai-anthropic";
import { DateTime, Effect, Layer, Redacted, Ref, Schema } from "effect";
import { Chat, LanguageModel, Prompt, Tool, Toolkit } from "effect/ai";
import * as Arr from "effect/Array";
import { FetchHttpClient, HttpClient } from "effect/http";
import { BackingPersistence, PersistenceError } from "effect/persistence/Persistence";
import type { BackingPersistenceStore } from "effect/persistence/Persistence";
import type { BotEnv } from "./env.ts";
import { replyTo, type Turn } from "./photon.ts";

/** The store id `Chat.layerPersisted` prefixes every chat key with. */
const CHAT_STORE_ID = "alchemy.chat";
const COMPACT_NOTE_KEY = "compactNote";
/** Context is the real limit; Durable Object storage allows 8 MB per value. */
const MAX_HISTORY = 40;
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

/**
 * HttpClient bound to the current global fetch. Built once per Durable Object
 * because the Fetch reference default pins the first-seen implementation
 * process-wide.
 */
export const liveHttpClient = (): Layer.Layer<HttpClient.HttpClient> =>
  Layer.provideMerge(FetchHttpClient.layer, Layer.succeed(FetchHttpClient.Fetch, globalThis.fetch));

const modelLayer = (
  env: BotEnv,
): Layer.Layer<LanguageModel.LanguageModel, never, HttpClient.HttpClient> =>
  AnthropicLanguageModel.layer({ model: env.AGENT_MODEL }).pipe(
    Layer.provide(
      AnthropicClient.layer({
        apiKey: Redacted.make(env.AGENT_API_KEY),
        apiUrl: env.AGENT_BASE_URL,
      }),
    ),
  );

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
  Layer.mergeAll(chatLayer(ctx.storage), modelLayer(env), toolsLayer).pipe(
    Layer.provideMerge(liveHttpClient()),
  );

/**
 * Cut the history back to the last 40 messages without separating an assistant
 * tool call from the tool result that answers it: a tool result always follows
 * a user message in a fresh window.
 */
export const trimHistory = (
  content: ReadonlyArray<Prompt.Message>,
): ReadonlyArray<Prompt.Message> => {
  if (content.length <= MAX_HISTORY) return content;

  const firstUser = content.findIndex((message) => message.role === "user");
  const fromUser = firstUser <= 0 ? content : content.slice(firstUser);
  if (fromUser.length <= MAX_HISTORY) return fromUser;

  const window = fromUser.slice(fromUser.length - MAX_HISTORY);
  const boundary = window.findIndex((message) => message.role === "user");
  return boundary <= 0 ? window : window.slice(boundary);
};

const compact = (
  chat: Chat.Persisted,
  storage: DurableObjectStorage,
): Effect.Effect<void, TurnError> =>
  Effect.gen(function* () {
    const history = yield* Ref.get(chat.history);
    const content = trimHistory(history.content);
    if (content.length === history.content.length) return;

    const note = `Compacted ${history.content.length - content.length} earlier messages.`;
    yield* Effect.tryPromise({
      try: () => storage.put(COMPACT_NOTE_KEY, note),
      catch: (cause) => new TurnError({ message: "Failed to record the compaction note", cause }),
    });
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
    const chat = yield* persistence.getOrCreate(turn.spaceId);

    yield* compact(chat, ctx.storage);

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
