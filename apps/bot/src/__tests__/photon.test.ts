import { describe, expect, it } from "vitest";
import { toTurn } from "../photon.ts";

const webhook = (options: { sentByKind?: string; contentType?: string; text?: string } = {}) =>
  JSON.stringify({
    type: "message.received",
    data: {
      object: {
        id: "pho_msg_1",
        platform: "imessage",
        status: "received",
        content: {
          type: options.contentType ?? "text",
          format: "plain",
          text: options.text ?? "hello",
        },
        sentBy: { id: "pho_user_1", kind: options.sentByKind ?? "human" },
        receivedBy: { id: "pho_agent_1", kind: "agent" },
        space: { id: "pho_space_1", kind: "direct" },
      },
    },
  });

describe("toTurn", () => {
  it("turns a human text message into a turn for the space", () => {
    const turn = toTurn("evt_1", webhook({ text: "are you there?" }));

    expect(turn).toMatchObject({
      eventId: "evt_1",
      messageId: "pho_msg_1",
      spaceId: "pho_space_1",
      senderId: "pho_agent_1",
      text: "are you there?",
    });
    expect(turn?.receivedAt).toBeTypeOf("number");
  });

  it("ignores messages an agent sent, so two agents cannot loop", () => {
    expect(toTurn("evt_1", webhook({ sentByKind: "agent" }))).toBeUndefined();
  });

  it("ignores reactions and typing indicators", () => {
    expect(toTurn("evt_1", webhook({ contentType: "reaction" }))).toBeUndefined();
  });

  it("ignores a body that is not a Photon message", () => {
    expect(toTurn("evt_1", "not json")).toBeUndefined();
    expect(toTurn("evt_1", JSON.stringify({ type: "message.sent" }))).toBeUndefined();
  });
});
