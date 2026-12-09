import { afterEach, describe, expect, it, vi } from "vitest";
import { Option, Schema } from "effect";
import { Bot } from "../object.ts";
import type { Turn } from "../photon.ts";
import type { BotBindings } from "../env.ts";
import { botEnv, fakeState } from "./durable-object.ts";

/** The chat-completions request: one flat `messages` array, roles plus text. */
const ChatRequest = Schema.Struct({
  model: Schema.String,
  messages: Schema.Array(
    Schema.Struct({
      role: Schema.String,
      content: Schema.optional(Schema.NullOr(Schema.String)),
    }),
  ),
});

const PhotonReply = Schema.Struct({ content: Schema.Struct({ text: Schema.String }) });

/** Echo the last user text so a recorded reply proves which turn produced it. */
const lastUserText = (body: string): string => {
  const decoded = Schema.decodeUnknownOption(Schema.fromJsonString(ChatRequest))(body);
  if (Option.isNone(decoded)) return "pong";
  const users = decoded.value.messages.filter((message) => message.role === "user");
  return users.at(-1)?.content ?? "pong";
};

const chatReply = (text: string) =>
  Response.json({
    id: "chatcmpl_1",
    object: "chat.completion",
    choices: [{ index: 0, message: { role: "assistant", content: text }, finish_reason: "stop" }],
    usage: { prompt_tokens: 1, completion_tokens: 1 },
  });

const stubPhoton = (photonStatus = 202) => {
  const sent: string[] = [];
  const historyLengths: number[] = [];
  const models: string[] = [];
  const photonAuth: string[] = [];

  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    if (new URL(request.url).origin === "https://api.photon.codes") {
      photonAuth.push(request.headers.get("authorization") ?? "");
      const reply = Schema.decodeUnknownSync(Schema.fromJsonString(PhotonReply))(
        await request.text(),
      );
      sent.push(reply.content.text);
      return new Response(null, { status: photonStatus });
    }

    const body = await request.text();
    const decoded = Schema.decodeUnknownOption(Schema.fromJsonString(ChatRequest))(body);
    if (Option.isSome(decoded)) {
      historyLengths.push(decoded.value.messages.length);
      models.push(decoded.value.model);
    }
    return chatReply(lastUserText(body));
  });

  return { sent, historyLengths, models, photonAuth };
};

const makeTurn = (messageId: string, text: string, eventId = `evt_${messageId}`): Turn => ({
  eventId,
  messageId,
  spaceId: "pho_space_1",
  senderId: "pho_agent_1",
  text,
  receivedAt: 1_700_000_000_000,
});

const enqueue = (bot: Bot, turn: Turn) =>
  bot.fetch(new Request("https://bot/enqueue", { method: "POST", body: JSON.stringify(turn) }));

const queuedTurns = (data: Map<string, unknown>) =>
  [...data.keys()].filter((key) => key.startsWith("turn:"));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Bot queue", () => {
  it("enqueues a webhook once and treats the retry as a duplicate", async () => {
    const { state, data } = fakeState();
    const bot = new Bot(state, botEnv());
    const turn = makeTurn("pho_msg_1", "hello");

    expect((await enqueue(bot, turn)).status).toBe(204);
    expect((await enqueue(bot, turn)).status).toBe(204);

    expect(queuedTurns(data)).toEqual(["turn:0"]);
    expect(data.get("nextSeq")).toBe(1);
  });

  it("rejects a body that is not a turn", async () => {
    const { state } = fakeState();
    const bot = new Bot(state, botEnv());

    const response = await bot.fetch(
      new Request("https://bot/enqueue", { method: "POST", body: "{}" }),
    );

    expect(response.status).toBe(400);
  });

  it("answers queued turns in arrival order and keeps the conversation", async () => {
    const { state, data } = fakeState();
    const { sent, historyLengths, models } = stubPhoton();
    const bot = new Bot(state, botEnv());
    // A successful turn compacts the history: one user message, then the pair.
    await enqueue(bot, makeTurn("pho_msg_1", "one"));
    await enqueue(bot, makeTurn("pho_msg_2", "two"));
    await bot.alarm();

    expect(sent).toEqual(["one", "two"]);
    expect(historyLengths).toEqual([1, 3]);
    // The configured model reaches the wire, so the stack's choice is honoured.
    expect(new Set(models)).toEqual(new Set(["test-model"]));
    expect(queuedTurns(data)).toEqual([]);
  });

  it("keeps the turn queued when the reply cannot be sent", async () => {
    const { state, data, alarmAt } = fakeState();
    const { sent } = stubPhoton(503);
    const bot = new Bot(state, botEnv());

    await enqueue(bot, makeTurn("pho_msg_1", "one"));
    await bot.alarm();

    expect(sent).toEqual(["one"]);
    expect(queuedTurns(data)).toEqual(["turn:0"]);
    expect(alarmAt()).toBeTypeOf("number");
  });

  it("resolves the secret bundle inside the Durable Object", async () => {
    const { state } = fakeState();
    const { sent, photonAuth } = stubPhoton();
    // Production hands the object raw bindings: the credentials exist only
    // inside the TOM_SECRETS bundle, never as top-level env keys.
    const raw: BotBindings = {
      Bot: botEnv().Bot,
      AGENT_BASE_URL: "https://agent.test",
      AGENT_MODEL: "test-model",
      TOM_SECRETS: {
        get: async () =>
          JSON.stringify({
            OPENCODE_API_KEY: "agent-key",
            PHOTON_API_KEY: "photon-key",
            PHOTON_PROJECT_ID: "project-id",
            PHOTON_WEBHOOK_SECRET: "whsec_c2VjcmV0",
          }),
      },
    };

    const bot = new Bot(state, raw);
    await enqueue(bot, makeTurn("pho_msg_1", "one"));
    await bot.alarm();

    expect(sent).toEqual(["one"]);
    // An unresolved bundle would send `Bearer undefined` here.
    expect(photonAuth).toEqual(["Bearer photon-key"]);
  });
});
