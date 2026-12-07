import { afterEach, describe, expect, it, vi } from "vitest";
import { Effect } from "effect";
import { liveHttpClient } from "../assistant.ts";
import { replyTo, type Turn } from "../photon.ts";

const credentials = { PHOTON_API_KEY: "photon-key", PHOTON_PROJECT_ID: "project-id" };

const turn: Turn = {
  eventId: "evt_1",
  messageId: "pho_msg_1",
  spaceId: "pho_space_1",
  senderId: "pho_agent_1",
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

const send = () =>
  Effect.runPromise(replyTo(credentials, turn, "on my way").pipe(Effect.provide(liveHttpClient())));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("replyTo", () => {
  it("replies in the space as the agent user, idempotent per inbound message", async () => {
    const calls = stubFetch(() => new Response(null, { status: 202 }));

    await send();

    const request = calls[0];
    expect(request?.url).toBe("https://api.photon.codes/v1/projects/project-id/messages");
    expect(request?.method).toBe("POST");
    expect(request?.headers.get("authorization")).toBe("Bearer photon-key");
    expect(request?.headers.get("idempotency-key")).toBe("reply-pho_msg_1");
    await expect(request?.json()).resolves.toEqual({
      spaceId: "pho_space_1",
      senderId: "pho_agent_1",
      parentMessageId: "pho_msg_1",
      content: { type: "text", format: "plain", text: "on my way" },
    });
  });

  it("fails the turn when Photon rejects the send, so the alarm retries it", async () => {
    stubFetch(() => new Response(null, { status: 503 }));

    await expect(send()).rejects.toMatchObject({ _tag: "PhotonSendError" });
  });
});
