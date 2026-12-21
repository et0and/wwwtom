import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";
import { Stage } from "alchemy/Stage";

export const tomQueue = Effect.gen(function* () {
  const stage = yield* Stage;

  return yield* Cloudflare.Queues.Queue("tom-work-queue", {
    name: stage === "production" ? "tom-work-queue" : `tom-work-queue-${stage}`,
  });
});

export const tomQueueDlq = Effect.gen(function* () {
  const stage = yield* Stage;

  return yield* Cloudflare.Queues.Queue("tom-work-queue-dlq", {
    name: stage === "production" ? "tom-work-queue-dlq" : `tom-work-queue-${stage}-dlq`,
  });
});
