import { describe, expect, it } from "vitest";
import { Prompt } from "effect/ai";
import { trimHistory } from "../assistant.ts";

const history = (turns: number) => {
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: "You answer iMessages." },
  ];
  for (let index = 0; index < turns; index += 1) {
    messages.push({ role: index % 2 === 0 ? "user" : "assistant", content: `message ${index}` });
  }
  return Prompt.make(messages).content;
};

describe("trimHistory", () => {
  it("leaves a short history alone", () => {
    const content = history(10);

    expect(trimHistory(content)).toHaveLength(content.length);
  });

  it("keeps the newest 40 messages and starts on a user message", () => {
    const content = history(45);

    const trimmed = trimHistory(content);

    expect(trimmed.length).toBeLessThanOrEqual(40);
    // A tool result always follows a user message, so a user boundary never
    // separates an assistant tool call from its result.
    expect(trimmed[0]?.role).toBe("user");
    expect(trimmed.at(-1)).toEqual(content.at(-1));
  });

  it("prepends the compaction note to the trimmed history", () => {
    const content = history(45);

    const prompt = Prompt.make([{ role: "system", content: "note" }, ...trimHistory(content)]);

    expect(prompt.content[0]?.role).toBe("system");
    expect(prompt.content).toHaveLength(40);
  });
});
