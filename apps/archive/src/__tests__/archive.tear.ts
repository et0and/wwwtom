import { assert, choice, g, generated, host, test, type Choice } from "@anomaly/tear/mbt";
import { Predicate } from "effect";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";
import type { CloudflareEnv } from "@tom/utils/config";
import { makeArchiveHandler } from "../index";
import { makeFakeArchiveStorage, type FakeArchiveStorage } from "../test/fakes";

/**
 * Model test for the document archive: random upload / list / search /
 * get / retag / delete sequences against the real handler, with D1 faked
 * by real SQLite running the Alchemy migration and R2 by a map. The model
 * tracks every document the server accepted; after every step the D1 ids
 * and R2 keys must match the live model exactly — no orphan blobs, no
 * dangling rows, no resurrected deletes.
 */

const TITLES = ["invoice", "passport", "lease", "receipt"] as const;
const TAGS = ["tax", "legal", "personal"] as const;
const TOKEN = "tear-internal-token";

type Act =
  | { readonly op: "upload"; readonly title: string; readonly tag: string }
  | { readonly op: "list" }
  | { readonly op: "search"; readonly q: string }
  | { readonly op: "get"; readonly id: string }
  | { readonly op: "retag"; readonly id: string; readonly tag: string }
  | { readonly op: "delete"; readonly id: string }
  | { readonly op: "unauthorised" };

type Reply = {
  readonly status: number;
  readonly body: {
    readonly id?: string;
    readonly title?: string;
    readonly tags?: ReadonlyArray<string>;
    readonly docs?: ReadonlyArray<{ readonly id: string }>;
  } | null;
};

type ModelDoc = {
  readonly title: string;
  readonly tags: ReadonlyArray<string>;
  readonly deleted: boolean;
};

type State = { readonly docs: Record<string, ModelDoc> };

type Harness = {
  readonly storage: FakeArchiveStorage;
  readonly fetch: (request: Request) => Promise<Response>;
};

const makeHarness = (): Harness => {
  const storage = makeFakeArchiveStorage();
  const env: CloudflareEnv = {
    NODE_ENV: "test",
    TENANT: "tom",
    INTERNAL_API_TOKEN: TOKEN,
    ARCHIVE_D1: storage.db,
    ARCHIVE_FILES: storage.bucket,
  };
  return { storage, fetch: makeArchiveHandler(env) };
};

const requestFor = (action: Act): Request => {
  const headers = { [INTERNAL_TOKEN_HEADER]: TOKEN };
  switch (action.op) {
    case "upload": {
      const form = new FormData();
      form.set(
        "file",
        new File([`body of ${action.title}`], `${action.title}.txt`, { type: "text/plain" }),
      );
      form.set("title", action.title);
      form.set("tags", action.tag);
      return new Request("http://localhost/documents", { method: "POST", headers, body: form });
    }
    case "list":
      return new Request("http://localhost/documents?limit=200", { headers });
    case "search":
      return new Request(`http://localhost/documents?q=${encodeURIComponent(action.q)}&limit=200`, {
        headers,
      });
    case "get":
      return new Request(`http://localhost/documents/${action.id}`, { headers });
    case "retag":
      return new Request(`http://localhost/documents/${action.id}`, {
        method: "PUT",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({ tags: [action.tag] }),
      });
    case "delete":
      return new Request(`http://localhost/documents/${action.id}`, {
        method: "DELETE",
        headers,
      });
    case "unauthorised":
      return new Request("http://localhost/documents");
  }
};

const archive = host<
  Harness,
  Act,
  Reply,
  { docIds: ReadonlyArray<string>; blobIds: ReadonlyArray<string> }
>({
  open: () => makeHarness(),
  act: async (harness, action) => {
    const response = await harness.fetch(requestFor(action));
    return {
      status: response.status,
      body: (await response.json().catch(() => null)) as Reply["body"],
    };
  },
  observe: (harness) => ({
    docIds: harness.storage.documentIds(),
    blobIds: harness.storage
      .blobKeys()
      .map((key) => key.split("/")[1] ?? key)
      .sort(),
  }),
});

const liveIds = (state: State): ReadonlyArray<string> =>
  Object.entries(state.docs)
    .filter(([, doc]) => !doc.deleted)
    .map(([id]) => id)
    .sort();

const sameIds = (a: ReadonlyArray<string>, b: ReadonlyArray<string>): boolean =>
  JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

/**
 * FTS5 prefix-term semantics: the query term must prefix-match an indexed
 * word (title, filename "<title>.txt", extracted text "body of <title>"),
 * or substring-match a tag name (tags search via LIKE, not FTS).
 */
const searchMatches = (doc: ModelDoc, q: string): boolean =>
  [doc.title, "txt", "body", "of", doc.title].some((word) => word.startsWith(q)) ||
  doc.tags.some((tag) => tag.includes(q));

type CollectionAct = Exclude<Act, { readonly id: string }>;
type ItemAct = Extract<Act, { readonly id: string }>;

const assertCollectionReply = (
  state: State,
  action: CollectionAct,
  result: Reply,
  step: number,
): void => {
  switch (action.op) {
    case "upload": {
      assert(
        result.status === 201 && Predicate.isString(result.body?.id),
        "upload-201",
        `step ${step}: upload -> ${result.status}`,
      );
      const id = result.body?.id ?? "";
      state.docs[id] = { title: action.title, tags: [action.tag], deleted: false };
      break;
    }
    case "list": {
      const got = (result.body?.docs ?? []).map((doc) => doc.id);
      assert(
        result.status === 200 && sameIds(got, liveIds(state)),
        "list-matches-model",
        `step ${step}: list ${JSON.stringify(got)} != model ${JSON.stringify(liveIds(state))}`,
      );
      break;
    }
    case "search": {
      const want = Object.entries(state.docs)
        .filter(([, doc]) => !doc.deleted && searchMatches(doc, action.q))
        .map(([id]) => id);
      const got = (result.body?.docs ?? []).map((doc) => doc.id);
      assert(
        result.status === 200 && sameIds(got, want),
        "search-matches-model",
        `step ${step}: search ${action.q} ${JSON.stringify(got)} != ${JSON.stringify(want)}`,
      );
      break;
    }
    case "unauthorised": {
      assert(
        result.status === 401,
        "unauthorised-401",
        `step ${step}: unauthorised -> ${result.status}`,
      );
      break;
    }
  }
};

const assertItemReply = (state: State, action: ItemAct, result: Reply, step: number): void => {
  const doc = state.docs[action.id];
  const live = doc !== undefined && !doc.deleted;
  switch (action.op) {
    case "get": {
      assert(
        result.status === (live ? 200 : 404),
        "get-status",
        `step ${step}: get ${action.id} -> ${result.status}`,
      );
      if (result.status === 200 && doc !== undefined) {
        assert(
          result.body?.title === doc.title && sameIds(result.body?.tags ?? [], doc.tags),
          "get-matches-model",
          `step ${step}: get ${action.id} body mismatch`,
        );
      }
      break;
    }
    case "retag": {
      assert(
        result.status === (live ? 200 : 404),
        "retag-status",
        `step ${step}: retag ${action.id} -> ${result.status}`,
      );
      if (result.status === 200 && doc !== undefined) {
        state.docs[action.id] = { ...doc, tags: [action.tag] };
      }
      break;
    }
    case "delete": {
      assert(
        result.status === (live ? 204 : 404),
        "delete-status",
        `step ${step}: delete ${action.id} -> ${result.status}`,
      );
      if (result.status === 204 && doc !== undefined) {
        state.docs[action.id] = { ...doc, deleted: true };
      }
      break;
    }
  }
};

export default test<Act, State, { archive: typeof archive }>({
  id: "document-archive",
  description: "Upload/search/tag/delete sequences keep D1, R2, and the model in agreement",
  maxSteps: 30,
  hosts: { archive },
  state: () => ({ docs: {} }),
  choices(w): Choice<Act>[] {
    const ids = Object.keys(w.state.docs);
    return [
      generated(
        "upload",
        g.object({ op: "upload", title: g.element(TITLES), tag: g.element(TAGS) }),
        3,
      ),
      choice<Act>({ op: "list" }, 2),
      generated(
        "search",
        g.object({
          op: "search",
          q: g.element([...TITLES, ...TAGS, "absent", "body", "inv", "pass", "ta", "txt"]),
        }),
        2,
      ),
      choice<Act>({ op: "unauthorised" }),
      choice<Act>({ op: "get", id: "missing" }),
      choice<Act>({ op: "delete", id: "missing" }),
      ...ids.flatMap((id) => [
        choice<Act>({ op: "get", id }),
        choice<Act>({ op: "delete", id }),
        generated("retag", g.object({ op: "retag", id, tag: g.element(TAGS) })),
      ]),
    ];
  },
  act(w, action) {
    w.hosts.archive.send(action);
  },
  reply(w, sent, reply) {
    const result = reply as Reply;
    const action = sent.action as Act;
    assert(result.status < 500, "no-5xx", `step ${w.step}: ${action.op} -> ${result.status}`);
    if (action.op === "get" || action.op === "retag" || action.op === "delete") {
      assertItemReply(w.state, action, result, w.step);
    } else {
      assertCollectionReply(w.state, action, result, w.step);
    }
  },
  check(w) {
    const want = liveIds(w.state);
    assert(
      sameIds(w.snapshots.archive.docIds, want),
      "metadata-matches-model",
      `step ${w.step}: D1 ${JSON.stringify(w.snapshots.archive.docIds)} != model ${JSON.stringify(want)}`,
    );
    assert(
      sameIds(w.snapshots.archive.blobIds, want),
      "no-orphan-blobs",
      `step ${w.step}: R2 ${JSON.stringify(w.snapshots.archive.blobIds)} != model ${JSON.stringify(want)}`,
    );
  },
});
