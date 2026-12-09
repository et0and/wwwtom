import { Schema } from "effect";
import { readCloudflareEnv, type CloudflareEnv } from "@tom/utils/config";

/**
 * The bot's secret contract. These keys are not in the shared `secretKeys`
 * list: like Gavin's OpenCode key, they stay inside `TOM_SECRETS` and never
 * materialize in the other workers.
 */
export const BotSecrets = Schema.Struct({
  OPENCODE_GO_API_KEY: Schema.String.check(Schema.isMinLength(1)),
  TELEGRAM_AGENT_BOT_TOKEN: Schema.String.check(Schema.isMinLength(1)),
  TELEGRAM_WEBHOOK_SECRET: Schema.String.check(Schema.isMinLength(1)),
  /** The one Telegram user id allowed to talk to the bot. */
  TELEGRAM_OWNER_ID: Schema.String.check(Schema.isMinLength(1)),
  /** Optional: without it Clay can open a URL but cannot search the web. */
  EXA_API_KEY: Schema.optional(Schema.String),
});

export type BotSecrets = Schema.Schema.Type<typeof BotSecrets>;

/**
 * The slice of the Durable Object namespace binding the Worker uses. The real
 * `DurableObjectNamespace<Bot>` satisfies it; tests fake it without a cast.
 */
export type BotNamespace = {
  readonly getByName: (name: string) => {
    readonly fetch: (input: string, init: RequestInit) => Promise<Response>;
  };
};

/**
 * What a Worker or a Durable Object actually receives. Secrets are absent here:
 * in production they live only inside the `TOM_SECRETS` binding, so code must
 * resolve them before reading one.
 */
export type BotBindings = CloudflareEnv & {
  /** One Durable Object per Telegram chat; the object name is the chat id. */
  readonly Bot: BotNamespace;
  /** OpenAI chat-completions base URL, e.g. OpenCode Go's `/openai/v1`. */
  readonly AGENT_BASE_URL: string;
  /** Model id on that endpoint, e.g. `deepseek-v4.1-flash`. */
  readonly AGENT_MODEL: string;
  /** IANA zone the owner lives in, e.g. `Pacific/Auckland`. */
  readonly OWNER_TIMEZONE: string;
};

/** Bindings with the secret bundle resolved into top-level keys. */
export type BotEnv = BotBindings & BotSecrets;

/**
 * Read the bot's keys straight out of the `TOM_SECRETS` bundle.
 *
 * They are deliberately absent from the shared `secretKeys` list, so
 * `readCloudflareEnv` does not lift them and the bot owns the read. Under
 * `alchemy dev` the bundle is split into plain vars instead, so the raw env is
 * a valid source too.
 */
export const resolveBotSecrets = async (raw: BotBindings): Promise<BotSecrets> => {
  if (raw.TOM_SECRETS === undefined) return Schema.decodeUnknownSync(BotSecrets)(raw);

  const parsed: unknown = JSON.parse(await raw.TOM_SECRETS.get());
  return Schema.decodeUnknownSync(BotSecrets)(parsed);
};

/**
 * Resolve the secret bundle into plain top-level keys.
 *
 * A Durable Object receives the Worker's raw bindings, so it must resolve the
 * bundle itself before it reads a credential.
 */
export const resolveBotEnv = async (raw: BotBindings): Promise<BotEnv> => ({
  ...(await readCloudflareEnv(raw)),
  ...(await resolveBotSecrets(raw)),
  Bot: raw.Bot,
  AGENT_BASE_URL: raw.AGENT_BASE_URL,
  AGENT_MODEL: raw.AGENT_MODEL,
  OWNER_TIMEZONE: raw.OWNER_TIMEZONE,
});
