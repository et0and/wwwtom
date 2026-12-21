import { Effect, Layer, Option, Schema } from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";
import { HttpStatus } from "@tom/constants/http";
import { problemDetailsSchema } from "@tom/schemas/error";
import { HttpError } from "@tom/types/errors";

export type EdenResult<T> = {
  data: T | null;
  error: { status: unknown; value: unknown } | null;
};

export type AdapterRequestMessages = {
  readonly failed: string;
  readonly timedOut: string;
};

const ADAPTER_TIMEOUT_MS = 5_000;

export const adapterErrorMessage = (
  error: NonNullable<EdenResult<unknown>["error"]>,
  fallbackMessage: string,
): string =>
  Option.getOrElse(
    Option.map(
      Schema.decodeUnknownOption(problemDetailsSchema)(error.value),
      (body) => body.detail ?? body.title,
    ),
    () => fallbackMessage,
  );

export const errorMessage = (cause: unknown, fallback = "Something went wrong"): string =>
  cause instanceof Error ? cause.message : fallback;

const ErrorStatus = Schema.Int.check(Schema.isBetween({ minimum: 400, maximum: 599 }));

export const adapterRequest = <T>(
  request: () => Promise<EdenResult<T>>,
  messages: AdapterRequestMessages,
): Effect.Effect<T, HttpError> =>
  Effect.tryPromise(() => request()).pipe(
    Effect.mapError(
      () =>
        new HttpError({
          message: messages.failed,
          status: HttpStatus.InternalServerError,
        }),
    ),
    Effect.flatMap((result) => {
      if (!result.error) return Effect.succeed(result.data as T);
      return Effect.fail(
        new HttpError({
          status: Option.getOrElse(
            Schema.decodeUnknownOption(ErrorStatus)(result.error.status),
            () => HttpStatus.InternalServerError,
          ),
          message: adapterErrorMessage(result.error, messages.failed),
        }),
      );
    }),
    Effect.timeoutOrElse({
      duration: ADAPTER_TIMEOUT_MS,
      orElse: () =>
        Effect.fail(
          new HttpError({
            message: messages.timedOut,
            status: HttpStatus.GatewayTimeout,
          }),
        ),
    }),
  );

// @effect-diagnostics-next-line lazyEffect:off
export const liveHttpClient = (): Layer.Layer<HttpClient.HttpClient> =>
  Layer.provideMerge(FetchHttpClient.layer, Layer.succeed(FetchHttpClient.Fetch, globalThis.fetch));

export const workerCache = (): Cache | null =>
  (globalThis as { caches?: { default?: Cache } }).caches?.default ?? null;

export const runClient = <A, E>(effect: Effect.Effect<A, E>): Promise<A> =>
  Effect.runPromise(effect);

export const runClientOrNull = <T>(effect: Effect.Effect<T, HttpError>): Promise<T | null> =>
  Effect.runPromise(
    effect.pipe(
      Effect.catchTag("HttpError", (error) =>
        error.status === HttpStatus.NotFound ? Effect.succeed(null) : Effect.fail(error),
      ),
    ),
  );
