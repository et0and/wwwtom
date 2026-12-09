import * as Cloudflare from "@alchemy.run/cloudflare";
import { ALCHEMY_DEV } from "alchemy";
import { Effect } from "effect";
import { ConfigError } from "effect/Config";
import { SourceError } from "effect/ConfigProvider";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { stageHost, tomSecrets, workerObservability } from "../shared.run.ts";
import { resolveTomSecrets } from "../secrets/tom-secrets.ts";

export const bot = Effect.gen(function* () {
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

  return yield* Cloudflare.Worker("wwwtom-bot", {
    main: `${import.meta.dirname}/../../apps/bot/src/index.ts`,
    compatibility: { date: "2026-08-12", flags: ["nodejs_compat"] },
    // Only the custom domain: workers.dev would bypass the zone edge rules.
    workersDev: false,
    // Local workerd dev server via `alchemy dev`; POST /telegram to test.
    dev: { port: 8791 },
    observability: workerObservability,
    // Every stage gets a deterministic worker name and custom domain.
    ...(stage === "production"
      ? { name: "wwwtom-bot", domain: stageHost(stage, "bot") }
      : { name: `wwwtom-bot-${stage}`, domain: stageHost(stage, "bot") }),
    env: {
      NODE_ENV: "production",
      // OpenCode Go serves DeepSeek on the OpenAI chat-completions wire. Both
      // values are stage config, not secrets.
      AGENT_BASE_URL: "https://opencode.ai/inference/go/openai/v1",
      AGENT_MODEL: "deepseek-v4.1-flash",
      ...devSecrets,
      // The classic Durable Object class exported by src/index.ts. Cloudflare
      // env keys are exact and `className` defaults to the binding name, so
      // this key, the class name, and `env.Bot` in the Worker must all be `Bot`.
      Bot: Cloudflare.DurableObject("Bot"),
      ...(sharedSecrets && { TOM_SECRETS: sharedSecrets }),
      ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
    },
  });
});

export default Stack(
  "wwwtom-bot",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const worker = yield* bot;

    return {
      url: worker.url,
    };
  }).pipe(
    Effect.mapError(
      (error) => new ConfigError(new SourceError({ message: error.message, cause: error })),
    ),
  ),
);
