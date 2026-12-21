import { SecureRandom } from "effect/crypto";
import { Effect, Schema } from "effect";
import { type CloudflareEnv } from "@tom/utils/config";
import { type LogContext, withLogging } from "@tom/utils/logging";
import { DatabaseService } from "@tom/db/service";
import { createServiceLayer } from "@tom/utils/service-layer";

export const createDbLayer = (env: CloudflareEnv) => createServiceLayer(env, DatabaseService.layer);

export const cryptoLayer = SecureRandom.layerWebCrypto;

export class AdapterError extends Schema.TaggedError<AdapterError>()("AdapterError", {
  status: Schema.Finite,
  message: Schema.String,
}) {}

export const runAdapter = <A, E>(
  effect: Effect.Effect<A, E>,
  toAdapterError: (error: E) => AdapterError,
  context: LogContext,
): Promise<A> =>
  Effect.runPromise(withLogging(effect.pipe(Effect.mapError(toAdapterError)), context));
