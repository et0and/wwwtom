import { afterEach, describe, expect, it, vi } from "vitest";
import { Effect } from "effect";
import { liveHttpClient } from "../assistant.ts";
import { replyTo, type Turn } from "../telegram.ts";

const credentials = { TELEGRAM_AGENT_BOT_TOKEN: "bot-token" };

const turn: Turn = {
  eventId: "991",
  messageId: "77",
  chatId: "424242",
  text: "hello",
  receivedAt: 1_700_000_000_000,
};

const stubFetch = (respond: (request: Request) => Response) => {
  const calls: Request[] = [];
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    calls.push(request);
    return respond(request);
  });
  return calls;
};

const ok = () => Response.json({ ok: true, result: { message_id: 78 } });

const send = (text = "on my way") =>
  Effect.runPromise(replyTo(credentials, turn, text).pipe(Effect.provide(liveHttpClient())));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("replyTo", () => {
  it("sends the answer into the chat, answering the inbound message", async () => {
    const calls = stubFetch(ok);

    await send();

    const request = calls[0];
    expect(request?.url).toBe("https://api.telegram.org/botbot-token/sendMessage");
    expect(request?.method).toBe("POST");
    await expect(request?.json()).resolves.toEqual({
      chat_id: "424242",
      text: "on my way",
      reply_parameters: { message_id: 77 },
      link_preview_options: { is_disabled: true },
    });
  });

  it("sends one message per chunk and answers only with the first", async () => {
    const calls = stubFetch(ok);

    // Two paragraphs that each fit, so the reply splits on the boundary.
    await send(["a".repeat(3990), "b".repeat(3990)].join("\n\n"));

    expect(calls).toHaveLength(2);
    const first = await calls[0]?.json();
    expect(first).toHaveProperty("reply_parameters");
    const second = await calls[1]?.json();
    expect(second).not.toHaveProperty("reply_parameters");
  });

  it("fails the turn when Telegram rejects the send, so the alarm retries it", async () => {
    stubFetch(() => Response.json({ ok: false, description: "chat not found" }, { status: 400 }));

    await expect(send()).rejects.toMatchObject({ _tag: "TelegramSendError" });
  });

  it("fails the turn when Telegram answers 200 with ok: false", async () => {
    stubFetch(() => Response.json({ ok: false, description: "blocked by the user" }));

    await expect(send()).rejects.toMatchObject({ _tag: "TelegramSendError" });
  });
});
