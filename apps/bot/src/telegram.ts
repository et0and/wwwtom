import { Effect, Option, Schema } from "effect";
import { Headers, HttpBody, HttpClient, HttpClientResponse } from "effect/http";
import type { BotEnv } from "./env.ts";

/**
 * A queued turn. It is the only thing the webhook writes and the only thing the
 * queue stores, so a retried webhook and a retried alarm converge on it.
 */
export const Turn = Schema.Struct({
  eventId: Schema.String, // Telegram update_id, the dedupe key
  messageId: Schema.String, // Telegram message_id, the reply parent
  chatId: Schema.String, // the Durable Object name and the reply target
  text: Schema.String,
  receivedAt: Schema.Finite,
});

export type Turn = Schema.Schema.Type<typeof Turn>;

const TelegramMessage = Schema.Struct({
  message_id: Schema.Finite,
  chat: Schema.Struct({ id: Schema.Finite, type: Schema.String }),
  from: Schema.optional(Schema.Struct({ id: Schema.Finite, is_bot: Schema.Boolean })),
  text: Schema.optional(Schema.String),
});

/** Only the fields the bot reads. Every other update type decodes away. */
const TelegramUpdate = Schema.Struct({
  update_id: Schema.Finite,
  message: Schema.optional(TelegramMessage),
});

const decodeUpdate = Schema.decodeUnknownOption(Schema.fromJsonString(TelegramUpdate));

/**
 * The turn an update asks for, or `undefined` when it asks for nothing.
 * Telegram delivers edited messages, bot messages, group traffic and channel
 * posts through the same webhook, so the owner and the chat type decide.
 */
export const toTurn = (body: string, ownerId: string): Turn | undefined => {
  const decoded = decodeUpdate(body);
  if (Option.isNone(decoded)) return undefined;

  const update = decoded.value;
  const message = update.message;
  if (message === undefined) return undefined;
  // A bot replying to a bot would loop forever.
  if (message.from?.is_bot === true) return undefined;
  if (message.chat.type !== "private") return undefined;
  if (String(message.chat.id) !== ownerId) return undefined;

  const text = message.text;
  if (text === undefined || text.trim().length === 0) return undefined;

  return {
    eventId: String(update.update_id),
    messageId: String(message.message_id),
    chatId: String(message.chat.id),
    text,
    receivedAt: Date.now(),
  };
};

export class TelegramSendError extends Schema.TaggedError<TelegramSendError>()(
  "TelegramSendError",
  {
    message: Schema.String,
    cause: Schema.optional(Schema.Defect()),
  },
) {}

const TelegramSendResponse = Schema.Struct({
  ok: Schema.Boolean,
  description: Schema.optional(Schema.String),
});

/** Telegram rejects a message over 4096 characters, so replies split. */
export const TELEGRAM_MESSAGE_LIMIT = 4000;

const hardSplit = (paragraph: string, limit: number): ReadonlyArray<string> =>
  Array.from({ length: Math.ceil(paragraph.length / limit) }, (_, index) =>
    paragraph.slice(index * limit, (index + 1) * limit),
  );

/**
 * Split a reply on blank lines first, so a long answer keeps its paragraph
 * boundaries, and hard-split any single paragraph that is longer than one
 * message.
 */
export const splitMessage = (
  text: string,
  limit: number = TELEGRAM_MESSAGE_LIMIT,
): ReadonlyArray<string> => {
  if (text.trim().length === 0) return [];

  return text.split(/\n{2,}/).reduce<ReadonlyArray<string>>((chunks, paragraph) => {
    if (paragraph.length > limit) return [...chunks, ...hardSplit(paragraph, limit)];

    const current = chunks.at(-1);
    if (current !== undefined && current.length + paragraph.length + 2 <= limit) {
      return [...chunks.slice(0, -1), `${current}\n\n${paragraph}`];
    }
    return [...chunks, paragraph];
  }, []);
};

type TelegramCredentials = Pick<BotEnv, "TELEGRAM_AGENT_BOT_TOKEN">;

const sendMessage = (
  credentials: TelegramCredentials,
  turn: Turn,
  text: string,
  reply: boolean,
): Effect.Effect<void, TelegramSendError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    const response = yield* client
      .post(`https://api.telegram.org/bot${credentials.TELEGRAM_AGENT_BOT_TOKEN}/sendMessage`, {
        headers: Headers.fromInput({ "Content-Type": "application/json" }),
        body: HttpBody.jsonUnsafe({
          chat_id: turn.chatId,
          text,
          ...(reply && { reply_parameters: { message_id: Number(turn.messageId) } }),
          link_preview_options: { is_disabled: true },
        }),
      })
      .pipe(
        Effect.mapError(
          (cause) => new TelegramSendError({ message: "Telegram send request failed", cause }),
        ),
      );

    if (response.status < 200 || response.status >= 300) {
      const detail = yield* response.text.pipe(Effect.orElseSucceed(() => ""));
      return yield* new TelegramSendError({
        message: `Telegram send failed with status ${response.status}: ${detail.slice(0, 300)}`,
      });
    }

    const body = yield* HttpClientResponse.schemaBodyJson(TelegramSendResponse)(response).pipe(
      Effect.mapError(
        (cause) =>
          new TelegramSendError({ message: "Telegram returned an unexpected body", cause }),
      ),
    );
    if (!body.ok) {
      return yield* new TelegramSendError({
        message: body.description ?? "Telegram rejected the message",
      });
    }
  });

/**
 * Show "typing…" in the chat. Telegram clears it after about five seconds, so a
 * long turn has to keep asking; the caller repeats this every four.
 */
export const sendTyping = (
  credentials: TelegramCredentials,
  chatId: string,
): Effect.Effect<void, TelegramSendError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    const response = yield* client
      .post(`https://api.telegram.org/bot${credentials.TELEGRAM_AGENT_BOT_TOKEN}/sendChatAction`, {
        headers: Headers.fromInput({ "Content-Type": "application/json" }),
        body: HttpBody.jsonUnsafe({ chat_id: chatId, action: "typing" }),
      })
      .pipe(
        Effect.mapError(
          (cause) => new TelegramSendError({ message: "Telegram typing update failed", cause }),
        ),
      );

    if (response.status < 200 || response.status >= 300) {
      return yield* new TelegramSendError({
        message: `Telegram typing update failed with status ${response.status}`,
      });
    }
  });

/** Sends the answer into the chat, first chunk answering the inbound message. */
export const replyTo = (
  credentials: TelegramCredentials,
  turn: Turn,
  text: string,
): Effect.Effect<void, TelegramSendError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const chunks = splitMessage(text);
    if (chunks.length === 0) return;

    yield* Effect.forEach(
      chunks,
      (chunk, index) => sendMessage(credentials, turn, chunk, index === 0),
      { concurrency: 1 },
    );
  });
