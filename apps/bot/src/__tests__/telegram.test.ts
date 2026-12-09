import { describe, expect, it } from "vitest";
import { splitMessage, toTurn } from "../telegram.ts";

const OWNER = "424242";

type MessageOverrides = {
  chat?: { id: number; type: string };
  from?: { id: number; is_bot: boolean };
  text?: string | undefined;
};

const update = (overrides: MessageOverrides = {}) =>
  JSON.stringify({
    update_id: 991,
    message: {
      message_id: 77,
      chat: { id: 424242, type: "private" },
      from: { id: 424242, is_bot: false },
      text: "hello",
      ...overrides,
    },
  });

describe("toTurn", () => {
  it("turns a private text from the owner into a queued turn", () => {
    expect(toTurn(update(), OWNER)).toEqual({
      eventId: "991",
      messageId: "77",
      chatId: "424242",
      text: "hello",
      receivedAt: expect.any(Number),
    });
  });

  it("ignores every chat that is not the owner", () => {
    expect(toTurn(update({ chat: { id: 5, type: "private" } }), OWNER)).toBeUndefined();
  });

  it("ignores group traffic", () => {
    expect(toTurn(update({ chat: { id: 424242, type: "group" } }), OWNER)).toBeUndefined();
  });

  it("ignores a message from another bot, so two bots cannot loop", () => {
    expect(toTurn(update({ from: { id: 424242, is_bot: true } }), OWNER)).toBeUndefined();
  });

  it("ignores updates with no message, such as an edited message or a callback", () => {
    expect(toTurn(JSON.stringify({ update_id: 991, edited_message: {} }), OWNER)).toBeUndefined();
  });

  it("ignores a message with no text", () => {
    expect(toTurn(update({ text: undefined }), OWNER)).toBeUndefined();
  });

  it("ignores a body that is not a Telegram update", () => {
    expect(toTurn("not json", OWNER)).toBeUndefined();
  });
});

describe("splitMessage", () => {
  it("leaves a short reply as one message", () => {
    expect(splitMessage("hello there")).toEqual(["hello there"]);
  });

  it("returns nothing for blank text", () => {
    expect(splitMessage("   \n  ")).toEqual([]);
  });

  it("splits on paragraph boundaries before reaching the limit", () => {
    const text = ["a".repeat(30), "b".repeat(30), "c".repeat(30)].join("\n\n");

    const chunks = splitMessage(text, 70);

    expect(chunks).toHaveLength(2);
    expect(chunks.every((chunk) => chunk.length <= 70)).toBe(true);
  });

  it("hard-splits one paragraph that is longer than a message", () => {
    const chunks = splitMessage("x".repeat(25), 10);

    expect(chunks).toEqual(["x".repeat(10), "x".repeat(10), "x".repeat(5)]);
  });
});
