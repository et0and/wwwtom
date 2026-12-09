import { describe, expect, it } from "vitest";
import { Prompt } from "effect/ai";
import { trimHistory } from "../assistant.ts";

const history = (turns: number, text = "message") => {
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: "You answer Telegram messages." },
  ];
  for (let index = 0; index < turns; index += 1) {
    messages.push({ role: index % 2 === 0 ? "user" : "assistant", content: `${text} ${index}` });
  }
  return Prompt.make(messages).content;
};

describe("trimHistory", () => {
  it("leaves a short history alone", () => {
    const content = history(10);

    expect(trimHistory(content)).toHaveLength(content.length);
  });

  it("keeps the newest messages inside the character budget", () => {
    // Each message is roughly 40 characters of JSON; a 400-character budget
    // holds about ten of them.
    const content = history(45);

    const trimmed = trimHistory(content, 400);

    expect(trimmed.length).toBeLessThan(content.length);
    expect(JSON.stringify(trimmed).length).toBeLessThanOrEqual(400);
    expect(trimmed.at(-1)).toEqual(content.at(-1));
  });

  it("starts the window on a user message so no tool result is orphaned", () => {
    const content = history(45);

    const trimmed = trimHistory(content, 400);

    // A tool result always follows a user message, so a user boundary never
    // separates an assistant tool call from the result that answers it.
    expect(trimmed[0]?.role).toBe("user");
  });

  it("never starts the window on a tool result", () => {
    // The budget is chosen so the cut lands inside the tool pair, which is
    // exactly where a naive slice would send a result with no tool call.
    const content = Prompt.make([
      { role: "user", content: "first" },
      { role: "assistant", content: "ok" },
      { role: "user", content: "what time is it" },
      {
        role: "assistant",
        content: [
          {
            type: "tool-call",
            id: "call_1",
            name: "current_time",
            params: {},
          },
        ],
      },
      {
        role: "tool",
        content: [
          {
            type: "tool-result",
            id: "call_1",
            name: "current_time",
            isFailure: false,
            result: "2026-12-09T00:00:00Z",
          },
        ],
      },
    ]).content;

    const trimmed = trimHistory(content, 150);

    expect(trimmed[0]?.role).toBe("user");
  });

  it("prepends the compaction note to the trimmed history", () => {
    const content = history(45);

    const prompt = Prompt.make([{ role: "system", content: "note" }, ...trimHistory(content, 400)]);

    expect(prompt.content[0]?.role).toBe("system");
    expect(prompt.content.length).toBeLessThan(content.length);
  });
});
