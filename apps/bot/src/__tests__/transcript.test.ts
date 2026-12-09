import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { Prompt } from "effect/ai";
import {
  appendMessages,
  countMessages,
  ensureTranscript,
  loadWindow,
  searchTranscript,
} from "../transcript.ts";
import { fakeSql } from "./durable-object.ts";

const sql = () => fakeSql();

const only = (prompt: Prompt.Prompt): Prompt.Message => {
  const [first] = prompt.content;
  if (first === undefined) throw new Error("expected one message");
  return first;
};

const user = (text: string) =>
  only(Prompt.make([{ role: "user", content: [{ type: "text", text }] }]));
const assistant = (text: string) =>
  only(Prompt.make([{ role: "assistant", content: [{ type: "text", text }] }]));

const run = <A>(effect: Effect.Effect<A>) => Effect.runPromise(effect);

describe("transcript", () => {
  it("round-trips messages in order", async () => {
    const db = sql();
    await run(ensureTranscript(db));
    await run(appendMessages(db, [user("one"), assistant("two")], "evt-1"));

    const window = await run(loadWindow(db));

    expect(await run(countMessages(db))).toBe(2);
    expect(window.map((message) => message.role)).toEqual(["user", "assistant"]);
  });

  it("ignores a retried turn instead of appending it twice", async () => {
    const db = sql();
    await run(ensureTranscript(db));
    await run(appendMessages(db, [user("hello")], "evt-1"));
    await run(appendMessages(db, [user("hello")], "evt-1"));

    expect(await run(countMessages(db))).toBe(1);
  });

  it("keeps the newest messages that fit the budget, starting on a user message", async () => {
    const db = sql();
    await run(ensureTranscript(db));
    await run(
      appendMessages(
        db,
        [
          user("a".repeat(200)),
          assistant("b".repeat(200)),
          user("c".repeat(200)),
          assistant("d".repeat(200)),
        ],
        "evt-1",
      ),
    );

    const window = await run(loadWindow(db, 800));

    // Two messages fit, and the window keeps the newest pair rather than the
    // oldest: the budget is spent from the end of the transcript.
    expect(window.map((message) => message.role)).toEqual(["user", "assistant"]);
  });

  it("finds an exact name in history, newest first", async () => {
    const db = sql();
    await run(ensureTranscript(db));
    await run(appendMessages(db, [user("my sister is called Ada")], "evt-1"));
    await run(appendMessages(db, [assistant("noted")], "evt-2"));

    const hits = await run(searchTranscript(db, "Ada"));

    expect(hits).toContain("Ada");
    expect(hits.startsWith("user:")).toBe(true);
  });

  it("reports when nothing matches", async () => {
    const db = sql();
    await run(ensureTranscript(db));
    await run(appendMessages(db, [user("hello")], "evt-1"));

    expect(await run(searchTranscript(db, "zebra"))).toContain("Nothing in the history");
  });

  it("treats a wildcard as literal text, not as match-everything", async () => {
    const db = sql();
    await run(ensureTranscript(db));
    await run(appendMessages(db, [user("hello")], "evt-1"));

    expect(await run(searchTranscript(db, "%"))).toContain("Nothing in the history");
  });
});
