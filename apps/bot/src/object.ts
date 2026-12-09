import { Cause, Effect, Option, Schema } from "effect";
import { HttpStatus } from "@tom/constants/http";
import { ProblemType } from "@tom/constants/problem";
import { toErrorMessage, toProblemResponse } from "@tom/utils/worker";
import { botLayer, runTurn } from "./assistant.ts";
import { resolveBotEnv, type BotBindings, type BotEnv } from "./env.ts";
import { replyTo, Turn } from "./telegram.ts";

const TURN_PREFIX = "turn:";
const ATTEMPTS_PREFIX = "attempts:";
const NEXT_SEQ_KEY = "nextSeq";
const SEEN_PREFIX = "seen:";
/** Telegram retries a delivery for about a day; keep keys well past that. */
const SEEN_RETENTION_MS = 5 * 24 * 60 * 60 * 1000;
const PRUNE_EVERY = 100;
/** A failed turn retries soon, but not in a hot loop against Telegram. */
const RETRY_DELAY_MS = 30_000;
/** Past this, a turn is dropped so one poison message cannot block the chat. */
const MAX_TURN_ATTEMPTS = 5;

const turnKey = (seq: number) => `${TURN_PREFIX}${seq}`;
const attemptsKey = (seq: number) => `${ATTEMPTS_PREFIX}${seq}`;
const seenKey = (eventId: string) => `${SEEN_PREFIX}${eventId}`;

type QueuedTurn = {
  readonly seq: number;
  readonly turn: Turn;
};

const decodeTurn = Schema.decodeUnknownOption(Schema.fromJsonString(Turn));

/**
 * Oldest first. The queue is small (one object per space, drained on every
 * alarm), so a list plus a sort beats a cursor key.
 */
const pendingTurns = (storage: DurableObjectStorage): Effect.Effect<ReadonlyArray<QueuedTurn>> =>
  Effect.promise(async () => {
    const stored = await storage.list<Turn>({ prefix: TURN_PREFIX });
    return [...stored.entries()]
      .map(([key, turn]) => ({ seq: Number(key.slice(TURN_PREFIX.length)), turn }))
      .sort((left, right) => left.seq - right.seq);
  });

/**
 * One transaction, so a Telegram retry of the same `update_id` never enqueues a
 * second turn: the dedupe read and the queue write commit together.
 */
const enqueue = (
  storage: DurableObjectStorage,
  turn: Turn,
): Effect.Effect<{ readonly status: "queued" | "duplicate"; readonly seq: number }> =>
  Effect.promise(() =>
    storage.transaction(async (txn) => {
      if ((await txn.get(seenKey(turn.eventId))) !== undefined) {
        return { status: "duplicate", seq: 0 } as const;
      }

      const seq = (await txn.get<number>(NEXT_SEQ_KEY)) ?? 0;
      await txn.put({
        [NEXT_SEQ_KEY]: seq + 1,
        [turnKey(seq)]: turn,
        // The value is the arrival time so the dedupe set can be pruned.
        [seenKey(turn.eventId)]: turn.receivedAt,
      });
      return { status: "queued", seq } as const;
    }),
  );

/**
 * Telegram retries a delivery for about a day, so a dedupe key is only needed that
 * long. Prune on every hundredth enqueue so the `seen:*` set stays bounded
 * instead of growing by one key per message forever.
 */
const pruneSeen = (storage: DurableObjectStorage, now: number): Effect.Effect<void> =>
  Effect.promise(async () => {
    const seen = await storage.list<number>({ prefix: SEEN_PREFIX });
    const expired = [...seen.entries()]
      .filter(([, at]) => now - at > SEEN_RETENTION_MS)
      .map(([key]) => key);
    if (expired.length > 0) await storage.delete(expired);
  });

/**
 * The innermost typed failure's message, or a rendered cause when the failure
 * was a defect. Rendering the whole `Cause` gives the owner a screen of JSON
 * for a one-line problem.
 */
const failureDetail = (cause: Cause.Cause<unknown>): string => {
  const failure = Cause.findErrorOption(cause);
  const text = Option.isSome(failure) ? toErrorMessage(failure.value) : toErrorMessage(cause);
  return text.length > 400 ? `${text.slice(0, 400)}…` : text;
};

/** Tell the owner a turn was dropped. Best effort: a reply may be what failed. */
const reportFailure = (env: BotEnv, turn: Turn, detail: string) =>
  replyTo(env, turn, `I could not answer that one.\n\n${detail}`).pipe(
    Effect.tapError((error) =>
      Effect.logError("failed to report a dropped turn", {
        chatId: turn.chatId,
        error: toErrorMessage(error),
      }),
    ),
    Effect.ignore,
  );

/**
 * Drain the queue oldest first, one turn at a time. A failed turn stays queued
 * and re-arms the alarm; nothing after it runs until it succeeds, so replies
 * keep the order the messages arrived in.
 *
 * A turn that keeps failing is dropped after `MAX_TURN_ATTEMPTS`, so one poison
 * message cannot block the chat forever. `catchCause`, not `catch`, because
 * `Chat.Persisted` saves the transcript under `Effect.orDie`, so a storage
 * failure arrives as a defect rather than a typed error.
 */
const drain = (ctx: DurableObjectState, env: BotEnv) =>
  Effect.gen(function* () {
    for (;;) {
      const queued = yield* pendingTurns(ctx.storage);
      const head = queued[0];
      if (head === undefined) return;

      const failed = yield* runTurn(ctx, env, head.turn).pipe(
        Effect.as(false),
        Effect.catchCause((cause) =>
          Effect.gen(function* () {
            const attempts =
              ((yield* Effect.promise(() => ctx.storage.get<number>(attemptsKey(head.seq)))) ?? 0) +
              1;

            yield* Effect.logError("turn failed; leaving it queued", {
              chatId: head.turn.chatId,
              messageId: head.turn.messageId,
              attempts,
              error: toErrorMessage(cause),
            });

            if (attempts >= MAX_TURN_ATTEMPTS) {
              // Give up on this one so the chat can move on, and say so. A
              // silent drop is indistinguishable from a message that never
              // arrived, which is how the session-header bug presented itself.
              yield* Effect.logError("dropping a turn that repeatedly failed", {
                chatId: head.turn.chatId,
                messageId: head.turn.messageId,
                attempts,
              });
              yield* Effect.promise(() =>
                ctx.storage.delete([turnKey(head.seq), attemptsKey(head.seq)]),
              );
              yield* reportFailure(env, head.turn, failureDetail(cause));
              return false;
            }

            yield* Effect.promise(() => ctx.storage.put({ [attemptsKey(head.seq)]: attempts }));
            return true;
          }),
        ),
      );

      if (failed) {
        yield* Effect.promise(() => ctx.storage.setAlarm(Date.now() + RETRY_DELAY_MS));
        return;
      }

      yield* Effect.promise(() => ctx.storage.delete([turnKey(head.seq), attemptsKey(head.seq)]));
      yield* Effect.logInfo("replied to a Telegram message", {
        chatId: head.turn.chatId,
        messageId: head.turn.messageId,
      });
    }
  });

/**
 * One Durable Object per Telegram chat. The Worker forwards a `Turn`; this class
 * owns the Chat, the queue and the single alarm-driven turn at a time.
 */
export class Bot {
  private readonly ctx: DurableObjectState;
  private readonly env: BotBindings;

  constructor(ctx: DurableObjectState, env: BotBindings) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/enqueue") {
      return toProblemResponse(HttpStatus.NotFound, "Not found", { type: ProblemType.NotFound });
    }
    if (request.method !== "POST") {
      return toProblemResponse(HttpStatus.MethodNotAllowed, "Method not allowed");
    }

    const turn = decodeTurn(await request.text());
    if (Option.isNone(turn)) {
      return toProblemResponse(HttpStatus.BadRequest, "Invalid turn", {
        type: ProblemType.Validation,
      });
    }

    const result = await Effect.runPromise(enqueue(this.ctx.storage, turn.value));
    if (result.status === "queued" && (result.seq + 1) % PRUNE_EVERY === 0) {
      await Effect.runPromise(pruneSeen(this.ctx.storage, Date.now()));
    }

    // Arm on the duplicate path too: a retry that arrives because `setAlarm`
    // failed the first time must not leave the turn stranded.
    await this.ctx.storage.setAlarm(Date.now());
    return new Response(null, { status: HttpStatus.NoContent });
  }

  async alarm(): Promise<void> {
    // A Durable Object receives the Worker's raw bindings, so the TOM_SECRETS
    // bundle is still a binding here. Resolve it before building the layer, or
    // the model and Telegram calls would read `undefined` credentials.
    const env = await resolveBotEnv(this.env);

    await Effect.runPromise(drain(this.ctx, env).pipe(Effect.provide(botLayer(this.ctx, env))));
  }
}
