import { Effect, Layer, Schema } from "effect";
import { TomWorkMessage } from "@tom/schemas/queue";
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

type QueueMessage = {
  readonly id: string;
  readonly body: unknown;
  readonly ack: () => void;
  readonly retry: () => void;
};
export type MessageBatch = { readonly messages: readonly QueueMessage[] };

export const buildGuestbookSignAlert = (message: TomWorkMessage): string =>
  [
    "*New guestbook signature*",
    "",
    `*From:* @${message.fediverseUsername} (${message.displayName})`,
    `*Message:* ${message.message}`,
  ].join("\n");

const handleGuestbookSign = Effect.fn("api.queue.guestbook-sign")((message: TomWorkMessage) =>
  Effect.gen(function* () {
    const telegram = yield* TelegramService;
    yield* telegram.sendAlert(buildGuestbookSignAlert(message));
  }),
);

export const processMessage = (
  message: TomWorkMessage,
): Effect.Effect<void, TelegramError, TelegramService> =>
  Effect.gen(function* () {
    yield* Effect.logInfo("api:queue:process", { kind: message.kind });
    yield* handleGuestbookSign(message);
  });

const telegramLayer = (env: CloudflareEnv) =>
  Layer.provide(TelegramService.layer, makeAppConfigLayer(env));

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
        for (const message of batch.messages) {
          yield* Schema.decodeUnknownEffect(TomWorkMessage)(message.body).pipe(
            Effect.flatMap(processMessage),
            Effect.tap(() => Effect.sync(() => message.ack())),
            Effect.catch((cause) =>
              Effect.gen(function* () {
                yield* Effect.logError("api:queue:message-failed", {
                  messageId: message.id,
                  cause: String(cause),
                });
                yield* Effect.sync(() => message.retry());
              }),
            ),
          );
        }
      }).pipe(Effect.provide(telegramLayer(resolved))),
      context,
    ),
  );
};
