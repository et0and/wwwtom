import { afterEach, describe, expect, it, vi } from "vitest";
import { Webhook } from "standardwebhooks";
import worker from "../index.ts";
import { Bot } from "../object.ts";
import { botEnv, fakeState } from "./durable-object.ts";

const secret = "whsec_c2VjcmV0";

const body = JSON.stringify({
  type: "message.received",
  data: {
    object: {
      id: "pho_msg_1",
      platform: "imessage",
      status: "received",
      content: { type: "text", format: "plain", text: "hello" },
      sentBy: { id: "pho_user_1", kind: "human" },
      receivedBy: { id: "pho_agent_1", kind: "agent" },
      space: { id: "pho_space_1", kind: "direct" },
    },
  },
});

const signedRequest = (options: { signature?: string } = {}) => {
  const timestamp = new Date();
  const headers = {
    "content-type": "application/json",
    "webhook-id": "evt_1",
    "webhook-timestamp": String(Math.floor(timestamp.getTime() / 1000)),
    "webhook-signature": options.signature ?? new Webhook(secret).sign("evt_1", timestamp, body),
  };
  return new Request("https://bot.tom.so/photon", { method: "POST", headers, body });
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("POST /photon", () => {
  it("rejects a bad signature before the turn reaches a Durable Object", async () => {
    const forwarded: string[] = [];
    const env = botEnv({
      BOT: {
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

    const response = await worker.fetch(signedRequest({ signature: "v1,bogus" }), env);

    expect(response.status).toBe(400);
    expect(forwarded).toEqual([]);
  });

  it("forwards a signed message to the space Durable Object and acks", async () => {
    const { state, data } = fakeState();
    const bot = new Bot(state, botEnv());
    const spaces: string[] = [];
    const env = botEnv({
      BOT: {
        getByName: (name) => {
          spaces.push(name);
          return { fetch: (input, init) => bot.fetch(new Request(input, init)) };
        },
      },
    });

    const response = await worker.fetch(signedRequest(), env);

    expect(response.status).toBe(204);
    expect(spaces).toEqual(["pho_space_1"]);
    expect(data.get("turn:0")).toMatchObject({
      eventId: "evt_1",
      messageId: "pho_msg_1",
      spaceId: "pho_space_1",
      senderId: "pho_agent_1",
      text: "hello",
    });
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
