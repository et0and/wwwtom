import type { SecureRandom } from "effect/crypto";
import { Effect, Layer, Match, Schema } from "effect";
import { DatabaseService, type GuestbookEntry } from "@tom/db/service";
import { TomQueueService } from "@tom/utils/queue";
import { HttpStatus } from "@tom/constants/http";
import { type CloudflareEnv } from "@tom/utils/config";
import { Env } from "@tom/utils/env";
import type { LogContext } from "@tom/utils/logging";
import {
  DatabaseConnectionError,
  MissingFieldError,
  ProfanityError,
  type AuthenticationError,
  type GuestbookConflictError,
  type GuestbookValidationError,
  type OAuthSessionError,
  HttpError,
} from "@tom/types/errors";
import { AdapterError, createDbLayer, cryptoLayer, runAdapter } from "../runtime";
import { GuestbookEntrySchema } from "../schemas";

export type GuestbookError =
  | MissingFieldError
  | ProfanityError
  | AuthenticationError
  | GuestbookValidationError
  | GuestbookConflictError
  | OAuthSessionError
  | HttpError
  | DatabaseConnectionError;

export const guestbookStatus = Match.typeTags<GuestbookError, number>()({
  HttpError: (error) => error.status,
  AuthenticationError: () => HttpStatus.Unauthorized,
  MissingFieldError: () => HttpStatus.BadRequest,
  ProfanityError: () => HttpStatus.BadRequest,
  GuestbookValidationError: () => HttpStatus.BadRequest,
  GuestbookConflictError: () => HttpStatus.Conflict,
  OAuthSessionError: () => HttpStatus.BadRequest,
  DatabaseConnectionError: () => HttpStatus.InternalServerError,
});

export const guestbookMessage = Match.typeTags<GuestbookError, string>()({
  MissingFieldError: (error) => `Missing required field: ${error.field}`,
  HttpError: (error) => error.message,
  AuthenticationError: (error) => error.message,
  ProfanityError: (error) => error.message,
  GuestbookValidationError: (error) => error.message,
  GuestbookConflictError: (error) => error.message,
  OAuthSessionError: (error) => error.message,
  DatabaseConnectionError: (error) => error.message,
});

const resolveGuestbookEnv = (env: CloudflareEnv): Effect.Effect<CloudflareEnv, HttpError> =>
  Env.make(env).pipe(
    Effect.mapError(
      (cause) =>
        new HttpError({
          message: "Guestbook configuration unavailable",
          status: HttpStatus.InternalServerError,
          cause,
        }),
    ),
  );

export const runGuestbook = <T>(
  env: CloudflareEnv,
  effect: Effect.Effect<
    T,
    GuestbookError,
    DatabaseService | TomQueueService | SecureRandom.SecureRandom
  >,
  context: LogContext,
): Promise<T> =>
  runAdapter(
    resolveGuestbookEnv(env).pipe(
      Effect.flatMap((resolved) =>
        effect.pipe(
          Effect.provide(
            Layer.mergeAll(createDbLayer(resolved), TomQueueService.layer(resolved), cryptoLayer),
          ),
        ),
      ),
      Effect.mapError((error) =>
        error._tag === "HttpError"
          ? error
          : new HttpError({
              message: guestbookMessage(error),
              status: guestbookStatus(error),
              cause: error,
            }),
      ),
    ),
    (error) => new AdapterError({ status: guestbookStatus(error), message: error.message }),
    context,
  );

export const notifyGuestbookSign = (
  entry: GuestbookEntry,
): Effect.Effect<void, never, TomQueueService> =>
  Effect.gen(function* () {
    const queue = yield* TomQueueService;
    yield* queue
      .send({
        kind: "guestbook-sign",
        entryId: entry.id,
        fediverseUsername: entry.fediverse_username,
        displayName: entry.display_name ?? "",
        message: entry.message,
      })
      .pipe(
        Effect.catchTag("QueueError", (error) =>
          Effect.logWarning("guestbook:sign:enqueue-failed", { error: error.message }),
        ),
      );
  });

const SimulatorEntriesSchema = Schema.Struct({
  results: Schema.Array(GuestbookEntrySchema),
});

export const simulatorEntries = (
  simulatorUrl: string,
): Effect.Effect<ReadonlyArray<typeof GuestbookEntrySchema.Type>, HttpError, never> => {
  return Effect.gen(function* () {
    yield* Effect.logInfo("guestbook:entries:simulator");
    const response = yield* Effect.tryPromise({
      try: () => fetch(`${simulatorUrl}/guestbook/entries`),
      catch: (cause) =>
        new HttpError({
          message: "Guestbook simulator unavailable",
          status: HttpStatus.BadGateway,
          cause,
        }),
    });
    if (!response.ok) {
      return yield* new HttpError({
        message: "Guestbook simulator error",
        status: HttpStatus.BadGateway,
      });
    }
    const payload: unknown = yield* Effect.tryPromise({
      try: () => response.json(),
      catch: () =>
        new HttpError({
          message: "Guestbook simulator parse error",
          status: HttpStatus.BadGateway,
        }),
    });
    const body = yield* Schema.decodeUnknownEffect(SimulatorEntriesSchema)(payload).pipe(
      Effect.mapError(
        (cause) =>
          new HttpError({
            message: "Guestbook simulator parse error",
            status: HttpStatus.BadGateway,
            cause,
          }),
      ),
    );
    yield* Effect.logInfo("guestbook:entries:simulator:success");
    return body.results;
  });
};

export const GuestbookEntryRowSchema = GuestbookEntrySchema.mapFields((fields) => ({
  ...fields,
  created_at: Schema.DateFromString,
  updated_at: Schema.DateFromString,
}));

const encodeEntry = Schema.encodeSync(GuestbookEntryRowSchema);

export const dbEntries: Effect.Effect<
  ReadonlyArray<typeof GuestbookEntrySchema.Type>,
  GuestbookError,
  DatabaseService
> = Effect.gen(function* () {
  yield* Effect.logInfo("guestbook:entries:start");
  const db = yield* DatabaseService;
  const data = yield* db.getGuestbookEntries({ page: 1, page_size: 100 });
  yield* Effect.logInfo("guestbook:entries:success");
  return data.results.map((entry) => encodeEntry(entry));
});
