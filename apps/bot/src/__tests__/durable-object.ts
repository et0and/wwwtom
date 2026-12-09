import { DatabaseSync } from "node:sqlite";
import type { BotEnv, BotNamespace } from "../env.ts";

type FakeTransaction = {
  readonly get: <T>(key: string) => Promise<T | undefined>;
  readonly put: <T>(entries: Record<string, T>) => Promise<void>;
};

/** Real SQLite for the Durable Object's SQL storage, with the cursor shape it needs. */
export const fakeSql = (): SqlStorage => {
  const db = new DatabaseSync(":memory:");

  const cursor = (rows: ReadonlyArray<unknown>) => ({
    toArray: () => [...rows],
    one: () => {
      if (rows.length !== 1) throw new Error("one() needs exactly one row");
      return rows[0];
    },
  });

  return {
    exec: (query: string, ...bindings: ReadonlyArray<string | number | null>) => {
      const statement = query.trim().replace(/;$/, "");
      if (/^select\b/i.test(statement)) {
        return cursor(db.prepare(statement).all(...bindings));
      }
      db.prepare(statement).run(...bindings);
      return cursor([]);
    },
  } as SqlStorage;
};

/**
 * A Durable Object's storage, in memory: one Map, a transaction that commits on
 * resolve, and the alarm slot. Enough to drive the queue and the chat store.
 */
export const fakeState = () => {
  const data = new Map<string, unknown>();
  let alarm: number | undefined;

  const get = <T>(key: string): Promise<T | undefined> =>
    Promise.resolve(data.get(key) as T | undefined);
  const put = <T>(entries: Record<string, T>): Promise<void> => {
    for (const [key, value] of Object.entries(entries)) data.set(key, value);
    return Promise.resolve();
  };

  const storage = {
    get,
    put,
    delete: (key: string | Array<string>): Promise<boolean | number> =>
      Promise.resolve(
        Array.isArray(key)
          ? key.reduce((count, each) => count + (data.delete(each) ? 1 : 0), 0)
          : data.delete(key),
      ),
    list: <T>(options: { prefix: string }): Promise<Map<string, T>> =>
      Promise.resolve(
        new Map(
          [...data].filter(([key]) => key.startsWith(options.prefix)) as ReadonlyArray<[string, T]>,
        ),
      ),
    setAlarm: (scheduledTime: number): Promise<void> => {
      alarm = scheduledTime;
      return Promise.resolve();
    },
    transaction: <T>(closure: (txn: FakeTransaction) => Promise<T>): Promise<T> =>
      closure({ get, put }),
  } as DurableObjectStorage;

  return {
    state: {
      storage: { ...storage, sql: fakeSql() },
      id: { toString: () => "do-id-1" },
    } as DurableObjectState,
    data,
    alarmAt: () => alarm,
  };
};

const unusedNamespace: BotNamespace = {
  getByName: () => {
    throw new Error("this test never forwards to a Durable Object");
  },
};

export const botEnv = (overrides: Partial<BotEnv> = {}): BotEnv => ({
  Bot: unusedNamespace,
  OPENCODE_GO_API_KEY: "agent-key",
  AGENT_BASE_URL: "https://agent.test",
  AGENT_MODEL: "test-model",
  OWNER_TIMEZONE: "Pacific/Auckland",
  TELEGRAM_AGENT_BOT_TOKEN: "bot-token",
  TELEGRAM_OWNER_ID: "424242",
  TELEGRAM_WEBHOOK_SECRET: "webhook-secret",
  ...overrides,
});
