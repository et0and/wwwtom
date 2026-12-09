import * as Cloudflare from "@alchemy.run/cloudflare";
import { ALCHEMY_DEV } from "alchemy";
import { Effect, Schema } from "effect";
import { ConfigError } from "effect/Config";
import { SourceError } from "effect/ConfigProvider";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { InfrastructureConfigError } from "@tom/types/errors";
import { stageHost, tomSecrets, workerObservability } from "../shared.run.ts";
import { resolveTomSecrets } from "../secrets/tom-secrets.ts";

/** The keys `BotSecrets` decodes, checked before a deploy instead of in a request. */
const requiredSecrets = [
  "OPENCODE_GO_API_KEY",
  "TELEGRAM_AGENT_BOT_TOKEN",
  "TELEGRAM_WEBHOOK_SECRET",
  "TELEGRAM_OWNER_ID",
] as const;

const TelegramWebhookResult = Schema.Struct({
  ok: Schema.Boolean,
  description: Schema.optional(Schema.String),
});

/**
 * Point the bot's webhook at this stage.
 *
 * Telegram only delivers to a URL that was registered with it, and the token
 * that does the registering is a secret no human should have to copy around.
 * `setWebhook` is idempotent, so every deploy can call it. Only `message`
 * updates are subscribed: the bot ignores every other kind.
 */
const registerWebhook = (url: string, token: string, secret: string) =>
  Effect.gen(function* () {
    const failed = (message: string, cause?: unknown) =>
      new InfrastructureConfigError({
        variable: "TELEGRAM_AGENT_BOT_TOKEN",
        message,
        ...(cause !== undefined && { cause }),
      });

    const response = yield* Effect.tryPromise({
      try: () =>
        fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            url,
            secret_token: secret,
            allowed_updates: ["message"],
          }),
        }),
      catch: (cause) => failed(`Telegram setWebhook request failed: ${String(cause)}`, cause),
    });

    const body: unknown = yield* Effect.tryPromise({
      try: () => response.json(),
      catch: (cause) => failed("Telegram setWebhook returned an unreadable body", cause),
    });

    const decoded = Schema.decodeUnknownOption(TelegramWebhookResult)(body);
    if (decoded._tag === "None" || !decoded.value.ok) {
      const description =
        decoded._tag === "Some" ? decoded.value.description : "unexpected response body";
      return yield* failed(`Telegram rejected the webhook: ${description ?? "no reason given"}`);
    }

    yield* Effect.logInfo(`telegram webhook registered: ${url}`);
  });

export const bot = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;

  const source = yield* resolveTomSecrets;

  // The bundle is a string record, so a missing or blank key would otherwise
  // surface as a 500 on the first webhook. Fail the deploy and name the keys.
  const missing = requiredSecrets.filter((key) => (source.secrets[key] ?? "").trim() === "");
  if (missing.length > 0) {
    return yield* new InfrastructureConfigError({
      variable: missing.join(", "),
      message: `The Infisical TOM_SECRETS bundle is missing: ${missing.join(", ")}`,
    });
  }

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

  const worker = yield* Cloudflare.Worker("wwwtom-bot", {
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
      // IANA zone for `current_time` and anything time-shaped Clay says.
      OWNER_TIMEZONE: "Pacific/Auckland",
      ...devSecrets,
      // The classic Durable Object class exported by src/index.ts. Cloudflare
      // env keys are exact and `className` defaults to the binding name, so
      // this key, the class name, and `env.Bot` in the Worker must all be `Bot`.
      Bot: Cloudflare.DurableObject("Bot"),
      ...(sharedSecrets && { TOM_SECRETS: sharedSecrets }),
      ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
    },
  });

  // Register after the Worker exists, so the first delivery cannot race the
  // deploy. Local dev has no public URL, so it is skipped there.
  if (!isAlchemyDev) {
    yield* registerWebhook(
      `https://${stageHost(stage, "bot")}/telegram`,
      source.secrets.TELEGRAM_AGENT_BOT_TOKEN ?? "",
      source.secrets.TELEGRAM_WEBHOOK_SECRET ?? "",
    );
  }

  return worker;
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
