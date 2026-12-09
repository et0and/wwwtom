import { Schema } from "effect";
import { readCloudflareEnv, type CloudflareEnv } from "@tom/utils/config";

/**
 * The bot's secret contract, parsed at the Worker boundary per request and
 * merged into `BotEnv` before anything else reads the env.
 */
export const BotSecrets = Schema.Struct({
  OPENCODE_API_KEY: Schema.String.check(Schema.isMinLength(1)),
  TELEGRAM_AGENT_BOT_TOKEN: Schema.String.check(Schema.isMinLength(1)),
  TELEGRAM_WEBHOOK_SECRET: Schema.String.check(Schema.isMinLength(1)),
  /** The one Telegram user id allowed to talk to the bot. */
  TELEGRAM_OWNER_ID: Schema.String.check(Schema.isMinLength(1)),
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
};

/** Bindings with the secret bundle resolved into top-level keys. */
export type BotEnv = BotBindings & BotSecrets;

/**
 * Resolve the `TOM_SECRETS` bundle into plain top-level keys.
 *
 * A Durable Object receives the Worker's raw bindings, so it must resolve the
 * bundle itself before it reads a credential. The Worker does the same for its
 * own requests; `readCloudflareEnv` caches the bundle per binding.
 */
export const resolveBotEnv = async (raw: BotBindings): Promise<BotEnv> => {
  const resolved = await readCloudflareEnv(raw);
  return {
    ...resolved,
    ...Schema.decodeUnknownSync(BotSecrets)(resolved),
    Bot: raw.Bot,
    AGENT_BASE_URL: raw.AGENT_BASE_URL,
    AGENT_MODEL: raw.AGENT_MODEL,
  };
};
