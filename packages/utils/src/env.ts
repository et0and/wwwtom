import { Context, Effect, Layer } from "effect";
import { type CloudflareEnv, type ResolvedCloudflareEnv, readCloudflareEnv } from "./config";
import { SecretsError } from "@tom/types/errors";

export class Env extends Context.Service<Env, ResolvedCloudflareEnv>()("@tom/utils/Env") {
  static readonly make = (raw: CloudflareEnv) =>
    Effect.tryPromise({
      try: () => readCloudflareEnv(raw),
      catch: (cause) =>
        cause instanceof SecretsError
          ? cause
          : new SecretsError({
              message: cause instanceof Error ? cause.message : "Failed to read worker env",
              cause,
            }),
    });

  static readonly layer = (raw: CloudflareEnv) => Layer.effect(Env, Env.make(raw));
}
