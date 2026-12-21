import * as Cloudflare from "@alchemy.run/cloudflare";
import { ALCHEMY_DEV } from "alchemy";
import { Effect } from "effect";
import { ConfigError } from "effect/Config";
import { SourceError } from "effect/ConfigProvider";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { stageHost, tomSecrets, workerObservability } from "../shared.run.ts";
import { resolveTomSecrets } from "../secrets/tom-secrets.ts";
import { turboKv } from "../kv/turbo.kv.ts";

export const turbo = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;

  const source = yield* resolveTomSecrets;
  const devSecrets = isAlchemyDev ? source.secrets : {};
  const sharedSecrets = isAlchemyDev ? undefined : yield* tomSecrets(source.json);

  return yield* Cloudflare.Worker("wwwtom-turbo", {
    main: `${import.meta.dirname}/src/index.ts`,
    compatibility: { date: "2026-08-12", flags: ["nodejs_compat"] },
    workersDev: false,
    dev: {
      port: 8790,
    },
    observability: workerObservability,
    ...(stage === "production"
      ? { name: "wwwtom-turbo", domain: stageHost(stage, "turbo.infra") }
      : { name: `wwwtom-turbo-${stage}`, domain: stageHost(stage, "turbo.infra") }),
    env: {
      NODE_ENV: "production",
      ...devSecrets,
      TURBO_CACHE_KV: turboKv,
      ...(sharedSecrets && { TOM_SECRETS: sharedSecrets }),
    },
  });
});

export default Stack(
  "wwwtom-turbo",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const worker = yield* turbo;

    return {
      url: worker.url,
    };
  }).pipe(
    Effect.mapError(
      (error) => new ConfigError(new SourceError({ message: error.message, cause: error })),
    ),
  ),
);
