import { assert, choice, host, test, type Choice } from "@anomaly/tear/mbt";

/**
 * Pass-1 stack test. It drives the running adapter (127.0.0.1:8788) with the
 * simulator switch on, so every read really hops adapter → api routes →
 * simulator fixtures over HTTP. Start the stack first:
 *
 *   pnpm --filter @tom/simulator start
 *   SIMULATOR_URL=http://127.0.0.1:8789 pnpm --filter @tom/e2e exec tsx server/adapter.ts
 */

type Op = "listPosts" | "getPost" | "missingPost" | "listWorks";

type Act = { readonly op: Op };

type Reply = {
  readonly status: number;
  readonly contentType: string | null;
  readonly cacheControl: string | null;
  readonly requestId: string | null;
  readonly body: unknown;
};

const POST_SLUG = "the-holy-grail-war-of-the-modern-web";

const paths = {
  listPosts: "/content/posts?page=1&pageSize=2",
  listWorks: "/content/works?page=1&pageSize=2",
  getPost: `/content/posts/${POST_SLUG}`,
  missingPost: "/content/posts/not-a-post",
} satisfies Record<Op, string>;

const stack = host<{ readonly base: string }, Act, Reply, Record<string, never>>({
  open: () => ({ base: "http://127.0.0.1:8788" }),
  act: async (app, action) => {
    const response = await fetch(`${app.base}${paths[action.op]}`, {
      headers: { "x-use-simulator": "1" },
      // A server that accepts the socket and never replies would otherwise
      // stall the run until the runner's job timeout.
      signal: AbortSignal.timeout(10_000),
    });

    return {
      status: response.status,
      contentType: response.headers.get("content-type"),
      cacheControl: response.headers.get("cache-control"),
      requestId: response.headers.get("x-request-id"),
      body: await response.json().catch(() => null),
    };
  },
  observe: () => ({}),
});

const isProblem = (reply: Reply): boolean =>
  reply.contentType?.includes("application/problem+json") === true;

const isJson = (reply: Reply): boolean => reply.contentType?.includes("application/json") === true;

export default test<Act, Record<string, never>, { stack: typeof stack }>({
  id: "adapter-simulator-stack",
  maxSteps: 10,
  concurrency: 2,
  hosts: { stack },
  state: () => ({}),
  choices(): Choice<Act>[] {
    return [
      choice<Act>({ op: "listPosts" }, 2),
      choice<Act>({ op: "getPost" }, 2),
      choice<Act>({ op: "listWorks" }),
      choice<Act>({ op: "missingPost" }, 2),
    ];
  },
  act(w, action) {
    w.hosts.stack.send(action);
  },
  reply(w, sent, reply) {
    const result = reply as Reply;
    assert(
      result.status < 500,
      "no-5xx",
      `step ${w.step}: ${sent.action.op} returned ${result.status}`,
    );
    assert(result.requestId !== null, "has-request-id", `step ${w.step}: missing x-request-id`);

    if (sent.action.op === "missingPost") {
      assert(
        result.status === 404,
        "missing-post-is-404",
        `step ${w.step}: missing post returned ${result.status}`,
      );
      assert(
        isProblem(result),
        "missing-is-problem",
        `step ${w.step}: 404 was not a problem response`,
      );
      const body = result.body as { readonly status?: number } | null;
      assert(
        body?.status === 404,
        "problem-status-matches",
        `step ${w.step}: problem body status ${String(body?.status)} != 404`,
      );
      return;
    }

    assert(
      result.status === 200,
      "read-is-200",
      `step ${w.step}: ${sent.action.op} returned ${result.status}`,
    );
    assert(isJson(result), "read-is-json", `step ${w.step}: ${sent.action.op} was not JSON`);

    if (sent.action.op === "getPost") {
      const body = result.body as { readonly slug?: string } | null;
      assert(
        body?.slug === POST_SLUG,
        "post-slug-round-trips",
        `step ${w.step}: slug was ${String(body?.slug)}`,
      );
      return;
    }

    const body = result.body as { readonly docs?: ReadonlyArray<unknown> } | null;
    assert(
      Array.isArray(body?.docs),
      "list-has-docs",
      `step ${w.step}: ${sent.action.op} body has no docs array`,
    );
    assert(
      result.cacheControl?.includes("s-maxage=3600") === true,
      "public-cache-headers",
      `step ${w.step}: cache-control was ${String(result.cacheControl)}`,
    );
  },
  check() {
    // Per-reply contract checks only; the stack holds no cross-step state.
  },
});
