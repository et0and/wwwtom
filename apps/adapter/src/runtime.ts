import { SecureRandom } from "effect/crypto";
import { Effect, Schema } from "effect";
import { type CloudflareEnv } from "@tom/utils/config";
import { type LogContext, withLogging } from "@tom/utils/logging";
import { DatabaseService } from "@tom/db/service";
import { createServiceLayer } from "@tom/utils/service-layer";

export const createDbLayer = (env: CloudflareEnv) => createServiceLayer(env, DatabaseService.layer);

/**
 * Randomness bound to the Worker's Web Crypto. `layerWebCrypto` reads
 * `getRandomValues` from the platform `WebCrypto` reference, so the isolate
 * needs no extra wiring.
 */
export const cryptoLayer = SecureRandom.layerWebCrypto;

/**
 * Error thrown by integration runners when the underlying Effect fails.
 * The global onError hook maps it to a JSON response with the right status.
 */
export class AdapterError extends Schema.TaggedError<AdapterError>()("AdapterError", {
  status: Schema.Finite,
  message: Schema.String,
}) {}

/**
 * Run an effect (already provided with its layer) and reject with an AdapterError
 * on failure, so Elysia's onError can map it to a JSON response.
 * Error mapping happens in the Effect error channel, so errors stay values.
 */
export const runAdapter = <A, E>(
  effect: Effect.Effect<A, E>,
  toAdapterError: (error: E) => AdapterError,
  context: LogContext,
): Promise<A> =>
  Effect.runPromise(withLogging(effect.pipe(Effect.mapError(toAdapterError)), context));
