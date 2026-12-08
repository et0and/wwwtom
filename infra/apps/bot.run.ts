import * as Cloudflare from "@alchemy.run/cloudflare";
import { ALCHEMY_DEV } from "alchemy";
import { Effect, Option, Schema } from "effect";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { TomSecretsSchema } from "@tom/schemas/secrets";
import { stageHost, tomSecrets, workerObservability } from "../shared.run.ts";

export const bot = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;

  // Secrets Store bindings are not supported in local workerd mode, so under
  // `alchemy dev` the TOM_SECRETS bundle is split into plain vars instead.
  const devSecrets: Record<string, string> = {};
  if (isAlchemyDev) {
    const bundle = process.env.TOM_SECRETS;
    if (bundle) {
      const parsed = Schema.decodeUnknownOption(TomSecretsSchema)(bundle);
      if (Option.isSome(parsed)) Object.assign(devSecrets, parsed.value);
    }
  }

  return yield* Cloudflare.Worker("wwwtom-bot", {
    main: `${import.meta.dirname}/../../apps/bot/src/index.ts`,
    compatibility: { date: "2026-08-12", flags: ["nodejs_compat"] },
    // Only the custom domain: workers.dev would bypass the zone edge rules.
    workersDev: false,
    // Local workerd dev server via `alchemy dev`; POST /photon to test.
    dev: { port: 8791 },
    observability: workerObservability,
    // Every stage gets a deterministic worker name and custom domain.
    ...(stage === "production"
      ? { name: "wwwtom-bot", domain: stageHost(stage, "bot") }
      : { name: `wwwtom-bot-${stage}`, domain: stageHost(stage, "bot") }),
    env: {
      NODE_ENV: "production",
      // OpenCode Go serves DeepSeek on the OpenAI chat-completions wire.
      // `AGENT_API_KEY` holds the OpenCode Go key; both are stage config, not secrets.
      AGENT_BASE_URL: "https://opencode.ai/inference/go/openai/v1",
      AGENT_MODEL: "deepseek-v4.1-flash",
      ...devSecrets,
      // The classic Durable Object class exported by src/index.ts. Cloudflare
      // env keys are exact and `className` defaults to the binding name, so
      // this key, the class name, and `env.Bot` in the Worker must all be `Bot`.
      Bot: Cloudflare.DurableObject("Bot"),
      ...(isAlchemyDev ? undefined : { TOM_SECRETS: tomSecrets }),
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
  }),
);
