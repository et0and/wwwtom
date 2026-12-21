import * as Cloudflare from "@alchemy.run/cloudflare";
import { ALCHEMY_DEV } from "alchemy";
import { Effect } from "effect";
import { ConfigError } from "effect/Config";
import { SourceError } from "effect/ConfigProvider";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { stageHost, tomSecrets, workerObservability } from "../shared.run.ts";
import { resolveTomSecrets } from "../secrets/tom-secrets.ts";

/**
 * The rex stack: one Worker hosting one Durable Object that runs an
 * unkernel Linux guest with a Rex personal server on the tailnet. Auxiliary
 * like the runner: never part of the default deploy chain.
 */
export const rex = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;

  const source = yield* resolveTomSecrets;
  // Secrets Store bindings are not supported in local workerd mode, so under
  // `alchemy dev` the Infisical bundle is split into plain vars instead.
  const devSecrets = isAlchemyDev ? source.secrets : {};
  const sharedSecrets = isAlchemyDev ? undefined : yield* tomSecrets(source.json);

  // The Axiom ingest token is minted by the shared stack (production only);
  // reference it there instead of re-registering, which would fight over
  // dataset ownership. Secrets Store bindings are unsupported in local
  // workerd mode, so skip the ref under `alchemy dev`.
  const axiomToken =
    stage === "production" && !isAlchemyDev
      ? yield* Cloudflare.SecretsStore.Secret.ref("AXIOM_TOKEN", { stack: "wwwtom" })
      : undefined;

  return yield* Cloudflare.Worker("wwwtom-rex", {
    main: `${import.meta.dirname}/src/index.ts`,
    compatibility: { date: "2026-08-12", flags: ["nodejs_compat"] },
    // Only the custom domain: workers.dev would bypass the zone edge rules.
    workersDev: false,
    dev: {
      // Local workerd dev server via `alchemy dev`; POST /rex/boot to test.
      port: 8791,
    },
    observability: workerObservability,
    // Booting the guest kernel and installing Rex burn minutes of CPU in
    // the worst case; the default per-invocation budget is not enough.
    limits: { cpuMs: 300_000 },
    // Every stage gets a deterministic worker name and custom domain.
    ...(stage === "production"
      ? { name: "wwwtom-rex", domain: stageHost(stage, "rex") }
      : { name: `wwwtom-rex-${stage}`, domain: stageHost(stage, "rex") }),
    env: {
      NODE_ENV: "production",
      ...devSecrets,
      // Guest RAM in MiB. Alpine + Rex + tsnet need the headroom above the
      // 48 MiB boot floor; the whole machine must also fit the isolate limit.
      REX_MEMORY_MIB: "64",
      // The DO class exported by src/index.ts. The binding key is the env
      // name; className defaults to the first argument.
      REX_KERNEL: Cloudflare.DurableObject("RexKernel"),
      ...(sharedSecrets && { TOM_SECRETS: sharedSecrets }),
      ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
    },
  });
});

export default Stack(
  "wwwtom-rex",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const worker = yield* rex;

    return {
      url: worker.url,
    };
  }).pipe(
    Effect.mapError(
      (error) => new ConfigError(new SourceError({ message: error.message, cause: error })),
    ),
  ),
);
