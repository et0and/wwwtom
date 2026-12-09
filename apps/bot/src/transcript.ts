import { Effect, Schema } from "effect";
import { Prompt } from "effect/ai";

/**
 * The transcript, in Durable Object SQL.
 *
 * Every message is kept forever and the prompt is a window over the newest
 * rows. Nothing is deleted to make room, so `search_history` can reach what the
 * window cannot, and no compaction step has to decide what to forget.
 */

/** Roughly 64k tokens of English. The model allows 1M; this keeps a turn cheap. */
export const MAX_WINDOW_CHARS = 256 * 1024;

const MessageRow = Schema.Struct({ content: Schema.String });

export const ensureTranscript = (sql: SqlStorage): Effect.Effect<void> =>
  Effect.sync(() => {
    sql.exec(
      `CREATE TABLE IF NOT EXISTS message (
         id INTEGER PRIMARY KEY AUTOINCREMENT,
         role TEXT NOT NULL,
         content TEXT NOT NULL,
         created_at INTEGER NOT NULL,
         event_id TEXT
       )`,
    );
    // A retried turn re-appends the same inbound message. The unique index on
    // its Telegram update id makes that insert a no-op instead of a duplicate.
    sql.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS message_event ON message (event_id) WHERE event_id IS NOT NULL`,
    );
  });

/**
 * Append messages, oldest first. `eventId` is attached to the first user
 * message so a retried turn cannot insert it twice.
 */
export const appendMessages = (
  sql: SqlStorage,
  messages: ReadonlyArray<Prompt.Message>,
  eventId: string,
): Effect.Effect<void> =>
  Effect.sync(() => {
    const now = Date.now();

    for (const [index, message] of messages.entries()) {
      if (message.role === "system") continue;
      const encoded = Schema.encodeSync(Prompt.Message)(message);
      const dedupe = index === 0 && message.role === "user" ? eventId : null;
      sql.exec(
        `INSERT OR IGNORE INTO message (role, content, created_at, event_id) VALUES (?, ?, ?, ?)`,
        message.role,
        JSON.stringify(encoded),
        now,
        dedupe,
      );
    }
  });

/**
 * The newest messages that fit the character budget, oldest first, starting on
 * a user message so a tool result never arrives without its tool call.
 */
export const loadWindow = (
  sql: SqlStorage,
  budget: number = MAX_WINDOW_CHARS,
): Effect.Effect<ReadonlyArray<Prompt.Message>> =>
  Effect.sync(() => {
    const contents = sql
      .exec(`SELECT content FROM message ORDER BY id DESC`)
      .toArray()
      .flatMap((row) => {
        const decoded = Schema.decodeUnknownOption(MessageRow)(row);
        return decoded._tag === "Some" ? [decoded.value.content] : [];
      });

    // Rows arrive newest first; the budget is spent from the newest end, so
    // reverse into chronological order before summing.
    const chronological = contents.slice().reverse();
    const sizes = chronological.map((content) => content.length);
    const suffix = sizes.reduceRight<ReadonlyArray<number>>(
      (totals, size) => [(totals[0] ?? 0) + size, ...totals],
      [0],
    );
    const cut = suffix.findIndex((total) => total <= budget);
    const window = cut <= 0 ? chronological : chronological.slice(cut);

    const messages = window.flatMap((content) => {
      const decoded = Schema.decodeUnknownOption(Schema.fromJsonString(Prompt.Message))(content);
      return decoded._tag === "Some" ? [decoded.value] : [];
    });

    const firstUser = messages.findIndex((message) => message.role === "user");
    return firstUser <= 0 ? messages : messages.slice(firstUser);
  });

export const countMessages = (sql: SqlStorage): Effect.Effect<number> =>
  Effect.sync(() => {
    const row = sql.exec(`SELECT COUNT(*) AS total FROM message`).one();
    const decoded = Schema.decodeUnknownOption(Schema.Struct({ total: Schema.Finite }))(row);
    return decoded._tag === "Some" ? decoded.value.total : 0;
  });

/** Readable text for a stored message, used by search results. */
const render = (message: Prompt.Message): string => {
  switch (message.role) {
    case "system":
      return message.content;
    case "user":
      return message.content.flatMap((part) => (part.type === "text" ? [part.text] : [])).join(" ");
    case "assistant":
      return message.content
        .flatMap((part) => {
          if (part.type === "text") return [part.text];
          if (part.type === "tool-call") return [`[called ${part.name}]`];
          return [];
        })
        .join(" ");
    case "tool":
      return message.content
        .flatMap((part) =>
          part.type === "tool-result"
            ? [`[${part.name}] ${JSON.stringify(part.result ?? null)}`]
            : [],
        )
        .join(" ");
  }
};

/**
 * Exact substring search over every message ever stored, newest first. No
 * embeddings: for one person's history a `LIKE` scan is faster to reason about
 * and never misses an exact name.
 */
export const searchTranscript = (
  sql: SqlStorage,
  query: string,
  limit = 10,
): Effect.Effect<string> =>
  Effect.sync(() => {
    const needle = query.trim();
    if (needle.length === 0) return "Give me something to search for.";

    // Escape the LIKE wildcards so a query of "%" does not match everything.
    const pattern = `%${needle.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
    const rows = sql
      .exec(
        `SELECT role, content FROM message WHERE content LIKE ? ESCAPE '\\' ORDER BY id DESC LIMIT ?`,
        pattern,
        limit,
      )
      .toArray();

    const hits = rows.flatMap((row) => {
      const decoded = Schema.decodeUnknownOption(
        Schema.Struct({ role: Schema.String, content: Schema.String }),
      )(row);
      if (decoded._tag === "None") return [];

      const message = Schema.decodeUnknownOption(Schema.fromJsonString(Prompt.Message))(
        decoded.value.content,
      );
      if (message._tag === "None") return [];

      const text = render(message.value).trim();
      if (text.length === 0) return [];
      const snippet = text.length > 300 ? `${text.slice(0, 300)}…` : text;
      return [`${decoded.value.role}: ${snippet}`];
    });

    if (hits.length === 0) return `Nothing in the history mentions "${needle}".`;
    return hits.join("\n\n");
  });
