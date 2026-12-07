import { Schema } from "effect";
import type { CloudflareEnv } from "@tom/utils/config";

/**
 * The bot's secret contract, parsed at the Worker boundary per request and
 * merged into `BotEnv` before anything else reads the env.
 */
export const BotSecrets = Schema.Struct({
  AGENT_API_KEY: Schema.String.check(Schema.isMinLength(1)),
  PHOTON_API_KEY: Schema.String.check(Schema.isMinLength(1)),
  PHOTON_PROJECT_ID: Schema.String.check(Schema.isMinLength(1)),
  PHOTON_WEBHOOK_SECRET: Schema.String.check(Schema.isMinLength(1)),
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

export type BotEnv = CloudflareEnv &
  BotSecrets & {
    /** One Durable Object per Photon space; the object name is the space id. */
    readonly BOT: BotNamespace;
    /** OpenAI chat-completions base URL, e.g. OpenCode Go's `/openai/v1`. */
    readonly AGENT_BASE_URL: string;
    /** Model id on that endpoint, e.g. `deepseek-v4.1-flash`. */
    readonly AGENT_MODEL: string;
  };
