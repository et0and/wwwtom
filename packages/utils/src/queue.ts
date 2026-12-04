import { Context, Effect, Layer, Option } from "effect";
import type { TomWorkMessageEncoded } from "@tom/schemas/queue";
import { QueueError } from "@tom/types/errors";
import type { CloudflareEnv } from "./config";
import { WorkQueueBindingPort } from "./config";

export interface TomQueueServiceContract {
  readonly send: (message: TomWorkMessageEncoded) => Effect.Effect<void, QueueError>;
}

export class TomQueueService extends Context.Service<TomQueueService, TomQueueServiceContract>()(
  "TomQueueService",
) {}

const resolveQueue = (
  env: CloudflareEnv,
): Effect.Effect<NonNullable<CloudflareEnv["WORK_QUEUE"]>, QueueError> =>
  Effect.serviceOption(WorkQueueBindingPort).pipe(
    Effect.flatMap((option) => {
      const queue = Option.isSome(option) ? option.value : env.WORK_QUEUE;
      if (!queue) {
        return Effect.fail(new QueueError({ message: "WORK_QUEUE binding missing from worker env" }));
      }
      return Effect.succeed(queue);
    }),
  );

const sendToQueue = (
  env: CloudflareEnv,
  operation: (queue: NonNullable<CloudflareEnv["WORK_QUEUE"]>) => Promise<void>,
): Effect.Effect<void, QueueError> =>
  resolveQueue(env).pipe(
    Effect.flatMap((queue) =>
      Effect.tryPromise({
        try: () => operation(queue),
        catch: (cause) => new QueueError({ message: "Failed to send to tom work queue", cause }),
      }),
    ),
  );

/**
 * Build the queue service from a request's env. Bindings are per-request in
 * the Elysia workers (see `attachRequestEnv`/`getRequestEnv`), so construct
 * this layer in a handler and provide it around the effect that uses
 * {@link TomQueueService}.
 */
export const makeTomQueueLayer = (env: CloudflareEnv): Layer.Layer<TomQueueService> =>
  Layer.succeed(TomQueueService, {
    send: Effect.fn("TomQueueService.send")((message: TomWorkMessageEncoded) =>
      sendToQueue(env, (queue) => queue.send(message)),
    ),
  });
