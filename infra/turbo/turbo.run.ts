import * as Cloudflare from "@alchemy.run/cloudflare";
import { ALCHEMY_DEV } from "alchemy";
import { Effect, Layer } from "effect";
import { ConfigError } from "effect/Config";
import { SourceError } from "effect/ConfigProvider";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { stageHost, tomSecrets, workerObservability } from "../shared.run.ts";
import { tomSecretBundle, parseTomSecrets } from "../secrets/tom-secrets.ts";
import * as Infisical from "../secrets/infisical.ts";
import { turboKv } from "../kv/turbo.kv.ts";

/**
 * KV-backed Turborepo remote cache (`turbo.infra.tom.so`). The Turbo CLI
 * uploads task artifacts to `PUT /v8/artifacts/{hash}` and restores them
 * from `GET /v8/artifacts/{hash}`; every route requires the bearer token
 * seeded in the TOM_SECRETS bundle as `TURBO_CACHE_TOKEN`. Artifacts are
 * HMAC-signed (tag = base64 HMAC-SHA256 over hash || teamId || body with
 * `TURBO_CACHE_SIGNATURE_KEY`), so a leaked write token cannot poison the
 * cache with forged artifacts.
 *
 * Set in CI:
 * - `TURBO_API=https://turbo.infra.tom.so` (custom-server URL)
 * - `TURBO_TOKEN=<TURBO_CACHE_TOKEN>`
 * - `TURBO_TEAM` (required or Turbo keeps remote caching disabled)
 * - `TURBO_REMOTE_CACHE_SIGNATURE_KEY=<TURBO_CACHE_SIGNATURE_KEY>` (Turbo's
 *   client-side name for the signature key)
 */
export const turbo = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;

  const bundle = yield* tomSecretBundle;
  const bundleJson = yield* bundle.json;
  // Secrets Store bindings are not supported in local workerd mode, so under
  // `alchemy dev` the Infisical bundle is split into plain vars instead.
  const devSecrets = isAlchemyDev ? yield* parseTomSecrets(yield* bundleJson) : {};
  const sharedSecrets = isAlchemyDev ? undefined : yield* tomSecrets(bundle);

  return yield* Cloudflare.Worker("wwwtom-turbo", {
    main: `${import.meta.dirname}/src/index.ts`,
    compatibility: { date: "2026-08-12", flags: ["nodejs_compat"] },
    // Only the custom domain: workers.dev would bypass the zone edge rules.
    workersDev: false,
    dev: {
      // Local workerd dev server via `alchemy dev`.
      port: 8790,
    },
    observability: workerObservability,
    // Every stage gets a deterministic worker name and custom domain so other
    // stacks can reference it (production adopts the existing worker).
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
    providers: Layer.mergeAll(Cloudflare.providers(), Infisical.providers()),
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
