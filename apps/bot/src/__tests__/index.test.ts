import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../index.ts";
import { Bot } from "../object.ts";
import { botEnv, fakeState } from "./durable-object.ts";

const SECRET = "webhook-secret";

const body = JSON.stringify({
  update_id: 991,
  message: {
    message_id: 77,
    chat: { id: 424242, type: "private" },
    from: { id: 424242, is_bot: false },
    text: "hello",
  },
});

const post = (options: { secret?: string; payload?: string } = {}) =>
  new Request("https://bot.tom.so/telegram", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-telegram-bot-api-secret-token": options.secret ?? SECRET,
    },
    body: options.payload ?? body,
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("POST /telegram", () => {
  it("rejects a bad secret token before the update reaches a Durable Object", async () => {
    const forwarded: string[] = [];
    const env = botEnv({
      Bot: {
        getByName: (name) => {
          forwarded.push(name);
          return {
            fetch: () => {
              throw new Error("a rejected webhook must not reach the Durable Object");
            },
          };
        },
      },
    });

    const response = await worker.fetch(post({ secret: "not-the-secret" }), env);

    expect(response.status).toBe(400);
    expect(forwarded).toEqual([]);
  });

  it("forwards an owner update to the chat Durable Object and acks", async () => {
    const { state, data } = fakeState();
    const bot = new Bot(state, botEnv());
    const chats: string[] = [];
    const env = botEnv({
      Bot: {
        getByName: (name) => {
          chats.push(name);
          return { fetch: (input, init) => bot.fetch(new Request(input, init)) };
        },
      },
    });

    const response = await worker.fetch(post(), env);

    expect(response.status).toBe(204);
    expect(chats).toEqual(["424242"]);
    expect(data.get("turn:0")).toMatchObject({
      eventId: "991",
      messageId: "77",
      chatId: "424242",
      text: "hello",
    });
  });

  it("acks an update from a stranger without queuing it", async () => {
    const { state, data } = fakeState();
    const bot = new Bot(state, botEnv());
    const env = botEnv({
      Bot: { getByName: () => ({ fetch: (input, init) => bot.fetch(new Request(input, init)) }) },
    });

    const stranger = JSON.stringify({
      update_id: 992,
      message: {
        message_id: 78,
        chat: { id: 9, type: "private" },
        from: { id: 9, is_bot: false },
        text: "let me in",
      },
    });

    const response = await worker.fetch(post({ payload: stranger }), env);

    expect(response.status).toBe(204);
    expect([...data.keys()].filter((key) => key.startsWith("turn:"))).toEqual([]);
  });

  it("reports healthy", async () => {
    const response = await worker.fetch(
      new Request("https://bot.tom.so/health", { method: "GET" }),
      botEnv(),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ status: "healthy" });
  });
});
