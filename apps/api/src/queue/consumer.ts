import { Effect, Layer, Option, Schema } from "effect";
import { TomWorkMessage, type GuestbookSignMessage } from "@tom/schemas/queue";
import type { TelegramError } from "@tom/types/errors";
import { makeAppConfigLayer, type CloudflareEnv } from "@tom/utils/config";
import { Env } from "@tom/utils/env";
import {
  logLevelFromEnv,
  otelConfigFromResolvedEnv,
  withLogging,
  type LogContext,
} from "@tom/utils/logging";
import { TelegramService } from "@tom/utils/telegram";
import { recordBookmarkOpens } from "../bookmarks/record-opens";

// Structural subset of the queue event the runtime delivers; the Worker
// entry needs no full @cloudflare/workers-types dependency. `ack`/`retry`
// settle one message so a failure never re-runs its batch neighbours.
type QueueMessage = {
  readonly id: string;
  readonly body: unknown;
  readonly ack: () => void;
  readonly retry: () => void;
};
export type MessageBatch = { readonly messages: readonly QueueMessage[] };

/**
 * Markdown alert for the site owner, sent off the sign request path so the
 * response never waits on Telegram.
 */
export const buildGuestbookSignAlert = (message: GuestbookSignMessage): string =>
  [
    "*New guestbook signature*",
    "",
    `*From:* @${message.fediverseUsername} (${message.displayName})`,
    `*Message:* ${message.message}`,
  ].join("\n");

const handleGuestbookSign = Effect.fn("api.queue.guestbook-sign")((message: GuestbookSignMessage) =>
  Effect.gen(function* () {
    const telegram = yield* TelegramService;
    yield* telegram.sendAlert(buildGuestbookSignAlert(message));
  }),
);

/**
 * Dispatch one decoded queue message. Handler errors propagate to the batch
 * loop, which retries only that message; exhausted messages land in the DLQ.
 */
export const processMessage = (
  message: GuestbookSignMessage,
): Effect.Effect<void, TelegramError, TelegramService> =>
  Effect.gen(function* () {
    yield* Effect.logInfo("api:queue:process", { kind: message.kind });
    yield* handleGuestbookSign(message);
  });

const telegramLayer = (env: CloudflareEnv) =>
  Layer.provide(TelegramService.layer, makeAppConfigLayer(env));

type SettledMessage = {
  readonly message: QueueMessage;
  readonly job: Option.Option<TomWorkMessage>;
  readonly cause?: string;
};

/** Decode one message; a bad body is settled for retry, never fatal to the batch. */
const settleMessage = (message: QueueMessage): Effect.Effect<SettledMessage, never> =>
  Schema.decodeUnknownEffect(TomWorkMessage)(message.body).pipe(
    Effect.map((job) => ({ message, job: Option.some(job) })),
    Effect.catch((cause) =>
      Effect.succeed({ message, job: Option.none<TomWorkMessage>(), cause: String(cause) }),
    ),
  );

type BookmarkOpen = Extract<TomWorkMessage, { kind: "bookmark-open" }>;
type GuestbookSign = Extract<TomWorkMessage, { kind: "guestbook-sign" }>;

/**
 * Ack or retry every message that shares a settle decision. A grouped write
 * that fails retries all of its messages, never the whole batch.
 */
const settleEach = (
  entries: ReadonlyArray<{ readonly message: QueueMessage }>,
  settle: (message: QueueMessage) => void,
): Effect.Effect<void> =>
  Effect.sync(() => {
    for (const entry of entries) settle(entry.message);
  });

const handleOpens = (
  env: CloudflareEnv,
  entries: ReadonlyArray<{ readonly message: QueueMessage; readonly job: BookmarkOpen }>,
): Effect.Effect<void> =>
  entries.length === 0
    ? Effect.void
    : recordBookmarkOpens(
        env,
        entries.map((entry) => entry.job.id),
      ).pipe(
        Effect.tap(() => settleEach(entries, (message) => message.ack())),
        Effect.catch((cause) =>
          Effect.gen(function* () {
            yield* Effect.logError("api:queue:bookmark-opens-failed", { cause: String(cause) });
            yield* settleEach(entries, (message) => message.retry());
          }),
        ),
      );

const handleGuestbook = (entry: {
  readonly message: QueueMessage;
  readonly job: GuestbookSign;
}): Effect.Effect<void, never, TelegramService> =>
  processMessage(entry.job).pipe(
    Effect.tap(() => Effect.sync(() => entry.message.ack())),
    Effect.catch((cause) =>
      Effect.gen(function* () {
        yield* Effect.logError("api:queue:message-failed", {
          messageId: entry.message.id,
          cause: String(cause),
        });
        yield* Effect.sync(() => entry.message.retry());
      }),
    ),
  );

/**
 * The tom work queue consumer, hosted by the api worker (the script serves
 * HTTP and drains the queue; both handlers coexist). Each body arrives as
 * unknown JSON — decode at the boundary with TomWorkMessage. Bookmark opens
 * are grouped so one batch reads and writes each counter once. A message that
 * decodes and succeeds is acked; one that fails is retried on its own, so an
 * earlier message's Telegram alert never repeats because a later job in the
 * same batch failed. Exhausted messages land in the DLQ
 * (tom-work-queue-dlq).
 */
export const queueHandler = async (batch: MessageBatch, env: CloudflareEnv): Promise<void> => {
  const resolved = await Effect.runPromise(Env.make(env));
  const otel = otelConfigFromResolvedEnv(resolved);
  const context: LogContext = {
    serviceName: "tom-api",
    logLevel: logLevelFromEnv(resolved),
    ...(otel && { otel }),
  };
  await Effect.runPromise(
    withLogging(
      Effect.gen(function* () {
        const settled = yield* Effect.forEach(batch.messages, settleMessage);

        const invalid = settled.filter((entry) => Option.isNone(entry.job));
        yield* Effect.forEach(
          invalid,
          (entry) =>
            Effect.gen(function* () {
              yield* Effect.logError("api:queue:message-failed", {
                messageId: entry.message.id,
                cause: entry.cause,
              });
              yield* Effect.sync(() => entry.message.retry());
            }),
          { discard: true },
        );

        const valid = settled.flatMap((entry) =>
          Option.match(entry.job, {
            onNone: () => [],
            onSome: (job) => [{ message: entry.message, job }],
          }),
        );

        yield* handleOpens(
          env,
          valid.filter(
            (entry): entry is { message: QueueMessage; job: BookmarkOpen } =>
              entry.job.kind === "bookmark-open",
          ),
        );

        yield* Effect.forEach(
          valid.filter(
            (entry): entry is { message: QueueMessage; job: GuestbookSign } =>
              entry.job.kind === "guestbook-sign",
          ),
          handleGuestbook,
          { discard: true },
        );
      }).pipe(Effect.provide(telegramLayer(resolved))),
      context,
    ),
  );
};
