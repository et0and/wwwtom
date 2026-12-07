import { afterEach, describe, expect, it, vi } from "vitest";
import { Option, Schema } from "effect";
import { Bot } from "../object.ts";
import type { Turn } from "../photon.ts";
import { botEnv, fakeState } from "./durable-object.ts";

const AnthropicRequest = Schema.Struct({
  messages: Schema.Array(
    Schema.Struct({
      role: Schema.String,
      content: Schema.Array(
        Schema.Struct({ type: Schema.String, text: Schema.optional(Schema.String) }),
      ),
    }),
  ),
});

const PhotonReply = Schema.Struct({ content: Schema.Struct({ text: Schema.String }) });

/** Echo the last user text so a recorded reply proves which turn produced it. */
const lastUserText = (body: string): string => {
  const decoded = Schema.decodeUnknownOption(Schema.fromJsonString(AnthropicRequest))(body);
  if (Option.isNone(decoded)) return "pong";
  const users = decoded.value.messages.filter((message) => message.role === "user");
  return users.at(-1)?.content[0]?.text ?? "pong";
};

const anthropicReply = (text: string) =>
  Response.json({
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: "test-model",
    content: [{ type: "text", text }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  });

const stubPhoton = (photonStatus = 202) => {
  const sent: string[] = [];
  const historyLengths: number[] = [];

  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    if (request.url.startsWith("https://api.photon.codes")) {
      const reply = Schema.decodeUnknownSync(Schema.fromJsonString(PhotonReply))(
        await request.text(),
      );
      sent.push(reply.content.text);
      return new Response(null, { status: photonStatus });
    }

    const body = await request.text();
    const decoded = Schema.decodeUnknownOption(Schema.fromJsonString(AnthropicRequest))(body);
    if (Option.isSome(decoded)) historyLengths.push(decoded.value.messages.length);
    return anthropicReply(lastUserText(body));
  });

  return { sent, historyLengths };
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
    const { sent, historyLengths } = stubPhoton();
    const bot = new Bot(state, botEnv());

    await enqueue(bot, makeTurn("pho_msg_1", "one"));
    await enqueue(bot, makeTurn("pho_msg_2", "two"));
    await bot.alarm();

    expect(sent).toEqual(["one", "two"]);
    expect(historyLengths).toEqual([1, 3]);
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
});
