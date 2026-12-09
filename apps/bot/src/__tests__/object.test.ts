import { afterEach, describe, expect, it, vi } from "vitest";
import { Option, Schema } from "effect";
import { Bot } from "../object.ts";
import { Turn } from "../telegram.ts";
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

const TelegramSend = Schema.Struct({ chat_id: Schema.String, text: Schema.String });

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

const stubTelegram = (telegramStatus = 200, modelStatus = 200) => {
  const sent: string[] = [];
  const historyLengths: number[] = [];
  const models: string[] = [];
  const sendUrls: string[] = [];
  const sessions: string[] = [];
  const userAgents: string[] = [];
  const systemPrompts: string[] = [];
  const typingUpdates: string[] = [];

  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    if (new URL(request.url).origin === "https://api.telegram.org") {
      if (request.url.includes("/sendChatAction")) {
        typingUpdates.push(request.url);
        return Response.json({ ok: true });
      }
      sendUrls.push(request.url);
      const payload = Schema.decodeUnknownSync(Schema.fromJsonString(TelegramSend))(
        await request.text(),
      );
      sent.push(payload.text);
      return Response.json({ ok: true }, { status: telegramStatus });
    }

    if (modelStatus !== 200) {
      return Response.json({ error: { message: "provider exploded" } }, { status: modelStatus });
    }

    sessions.push(request.headers.get("x-opencode-session") ?? "");
    userAgents.push(request.headers.get("user-agent") ?? "");
    const body = await request.text();
    const decoded = Schema.decodeUnknownOption(Schema.fromJsonString(ChatRequest))(body);
    if (Option.isSome(decoded)) {
      historyLengths.push(decoded.value.messages.length);
      models.push(decoded.value.model);
      systemPrompts.push(
        decoded.value.messages
          .filter((message) => message.role === "system")
          .map((message) => message.content ?? "")
          .join("\n"),
      );
    }
    return chatReply(lastUserText(body));
  });

  return {
    sent,
    historyLengths,
    models,
    sendUrls,
    sessions,
    userAgents,
    systemPrompts,
    typingUpdates,
  };
};

const makeTurn = (messageId: string, text: string, eventId = `evt_${messageId}`): Turn => ({
  eventId,
  messageId,
  chatId: "424242",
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
  it("enqueues an update once and treats the retry as a duplicate", async () => {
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
    const { sent, historyLengths, models, sessions, userAgents, systemPrompts, typingUpdates } =
      stubTelegram();
    const bot = new Bot(state, botEnv());

    await enqueue(bot, makeTurn("1", "one"));
    await enqueue(bot, makeTurn("2", "two"));
    await bot.alarm();

    expect(sent).toEqual(["one", "two"]);
    // Each request carries the persona plus that turn's user message, so the
    // second turn sees the first exchange too: [user, assistant, system, user].
    expect(historyLengths).toEqual([2, 4]);
    // The configured model reaches the wire, so the stack's choice is honoured.
    expect(new Set(models)).toEqual(new Set(["test-model"]));
    // OpenCode Go answers 400 MissingSessionID without these two headers.
    expect(new Set(sessions)).toEqual(new Set(["do-id-1"]));
    expect(new Set(userAgents)).toEqual(new Set(["tom-bot/1.0"]));
    // Exactly one persona per request, and it names him.
    expect(new Set(systemPrompts.map((prompt) => prompt.includes("You are Clay")))).toEqual(
      new Set([true]),
    );
    // Telegram clears the indicator after ~5s, so a turn asks for it up front.
    expect(typingUpdates).toContain("https://api.telegram.org/botbot-token/sendChatAction");
    expect(queuedTurns(data)).toEqual([]);
  });

  it("keeps the turn queued when the reply cannot be sent", async () => {
    const { state, data, alarmAt } = fakeState();
    const { sent } = stubTelegram(500);
    const bot = new Bot(state, botEnv());

    await enqueue(bot, makeTurn("1", "one"));
    await bot.alarm();

    expect(sent).toEqual(["one"]);
    expect(queuedTurns(data)).toEqual(["turn:0"]);
    expect(alarmAt()).toBeTypeOf("number");
  });

  it("tells the owner when a turn is dropped for good", async () => {
    const { state, data } = fakeState();
    const { sent } = stubTelegram(200, 500);
    const bot = new Bot(state, botEnv());

    await enqueue(bot, makeTurn("1", "one"));
    // The alarm never fires by itself in the fake, so drive every attempt.
    for (let attempt = 0; attempt < 5; attempt += 1) await bot.alarm();

    expect(queuedTurns(data)).toEqual([]);
    // Silence is what a real provider bug looked like, so the bot reports it.
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("could not answer");
    expect(sent[0]).toContain("500");
  });

  it("resolves the secret bundle inside the Durable Object", async () => {
    const { state } = fakeState();
    const { sent, sendUrls } = stubTelegram();
    // Production hands the object raw bindings: the credentials exist only
    // inside the TOM_SECRETS bundle, never as top-level env keys.
    const raw: BotBindings = {
      Bot: botEnv().Bot,
      AGENT_BASE_URL: "https://agent.test",
      AGENT_MODEL: "test-model",
      OWNER_TIMEZONE: "Pacific/Auckland",
      TOM_SECRETS: {
        get: async () =>
          JSON.stringify({
            OPENCODE_GO_API_KEY: "agent-key",
            TELEGRAM_AGENT_BOT_TOKEN: "bot-token",
            TELEGRAM_WEBHOOK_SECRET: "webhook-secret",
            TELEGRAM_OWNER_ID: "424242",
          }),
      },
    };

    const bot = new Bot(state, raw);
    await enqueue(bot, makeTurn("1", "one"));
    await bot.alarm();

    expect(sent).toEqual(["one"]);
    // An unresolved bundle would send to `/botundefined/sendMessage` here.
    expect(sendUrls).toEqual(["https://api.telegram.org/botbot-token/sendMessage"]);
  });
});
