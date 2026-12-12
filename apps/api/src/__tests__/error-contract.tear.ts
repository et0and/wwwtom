import { assert, choice, host, test, type Choice } from "@anomaly/tear/mbt";
import type { CloudflareEnv } from "@tom/utils/config";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";
import { app } from "../index";
import { requestWithEnv } from "../test/helpers";

/**
 * Pass-1 model test for the route contract that changed with the CMS schema
 * work: validation runs before the cheap guards, the tenant guard hides
 * Sophie's CMS from Tom, and every failure is an RFC 9457 problem response.
 * No database is involved: these paths all stop before the handler.
 *
 * Elysia parses the body before `transform`, so a syntactically broken JSON
 * body on Tom is 400, not 404. That case is pinned explicitly; the tenant
 * guard still returns 404 for every well-formed request.
 */

type Target = "sophie" | "tom";

type Act =
  | { readonly target: Target; readonly op: "validWrite" }
  | { readonly target: Target; readonly op: "malformedWrite" }
  | { readonly target: Target; readonly op: "brokenJsonWrite" }
  | { readonly target: Target; readonly op: "wrongTokenWrite" }
  | { readonly target: Target; readonly op: "health" };

type Reply = {
  readonly status: number;
  readonly contentType: string | null;
  readonly body: unknown;
};

const validPostBody = JSON.stringify({
  slug: "hello-world",
  title: "Hello",
  summary: null,
  content: { type: "doc", content: [] },
  status: "draft",
  publishedAt: null,
  heroMediaId: null,
  categoryIds: [],
  meta: { title: null, description: null, image: null },
});

const malformedPostBody = JSON.stringify({ title: 1 });
const brokenJsonBody = "{";

const writeBodies = {
  validWrite: validPostBody,
  malformedWrite: malformedPostBody,
  brokenJsonWrite: brokenJsonBody,
  wrongTokenWrite: validPostBody,
} satisfies Record<Exclude<Act["op"], "health">, string>;

const bodyFor = (op: Act["op"]): string | undefined =>
  op === "health" ? undefined : writeBodies[op];

const baseEnv: CloudflareEnv = {
  NODE_ENV: "test",
  INTERNAL_API_TOKEN: "test-internal-token",
  BETTER_AUTH_SECRET: "test-secret-with-at-least-32-chars!!",
};

const makeHost = (env: CloudflareEnv) =>
  host<typeof app, Act, Reply, Record<string, never>>({
    open: () => app,
    act: async (application, action) => {
      const isHealth = action.op === "health";
      const body = bodyFor(action.op);
      const headers: Record<string, string> = isHealth
        ? {}
        : {
            "content-type": "application/json",
            ...(action.op === "wrongTokenWrite" && {
              [INTERNAL_TOKEN_HEADER]: "wrong-token",
            }),
          };

      const response = await application.handle(
        requestWithEnv(`http://localhost${isHealth ? "/health" : "/posts"}`, env, {
          method: isHealth ? "GET" : "POST",
          headers,
          body,
        }),
      );

      return {
        status: response.status,
        contentType: response.headers.get("content-type"),
        body: await response.json().catch(() => null),
      };
    },
    observe: () => ({}),
  });

const sophie = makeHost({ ...baseEnv, TENANT: "sophie" });
const tom = makeHost({ ...baseEnv, TENANT: "tom" });

const isProblem = (reply: Reply): boolean =>
  reply.contentType?.includes("application/problem+json") === true;

type ProblemBody = {
  readonly status?: number;
  readonly title?: string;
  readonly instance?: string;
};

export default test<Act, Record<string, never>, { sophie: typeof sophie; tom: typeof tom }>({
  id: "api-error-contract",
  maxSteps: 10,
  concurrency: 2,
  hosts: { sophie, tom },
  state: () => ({}),
  choices(): Choice<Act>[] {
    return (["sophie", "tom"] as const).flatMap((target) => [
      choice<Act>({ target, op: "validWrite" }, 2),
      choice<Act>({ target, op: "malformedWrite" }, 2),
      choice<Act>({ target, op: "brokenJsonWrite" }),
      choice<Act>({ target, op: "wrongTokenWrite" }),
      choice<Act>({ target, op: "health" }),
    ]);
  },
  act(w, action) {
    w.hosts[action.target].send(action);
  },
  reply(w, sent, reply) {
    const result = reply as Reply;
    const body = result.body as ProblemBody | null;
    assert(
      result.status < 500,
      "no-5xx",
      `step ${w.step}: ${sent.action.op} returned ${result.status}`,
    );

    if (sent.action.op === "health") {
      assert(
        result.status === 200,
        "health-is-200",
        `step ${w.step}: health returned ${result.status}`,
      );
      return;
    }

    if (sent.action.op === "brokenJsonWrite") {
      // Parse runs before the tenant transform, so this is 400 on both tenants.
      assert(
        result.status === 400,
        "broken-json-is-400",
        `step ${w.step}: broken JSON returned ${result.status}, not 400`,
      );
      assert(
        body?.title === "Malformed request body",
        "broken-json-title",
        `step ${w.step}: broken JSON title was ${String(body?.title)}`,
      );
      assert(
        isProblem(result),
        "broken-json-is-problem",
        `step ${w.step}: broken JSON was not a problem response`,
      );
      return;
    }

    if (sent.action.target === "tom") {
      // The CMS is Sophie-only: the tenant guard answers before validation.
      assert(
        result.status === 404,
        "tom-cms-is-404",
        `step ${w.step}: Tom ${sent.action.op} returned ${result.status}, not 404`,
      );
      assert(
        isProblem(result),
        "tom-error-is-problem",
        `step ${w.step}: Tom ${sent.action.op} was not a problem response`,
      );
      return;
    }

    if (sent.action.op === "malformedWrite") {
      assert(
        result.status === 400,
        "malformed-is-400",
        `step ${w.step}: malformed body returned ${result.status}, not 400`,
      );
    } else {
      assert(
        result.status === 401,
        "unauth-is-401",
        `step ${w.step}: ${sent.action.op} returned ${result.status}, not 401`,
      );
      // The internal-token guard has no `instance`; a session failure does.
      assert(
        body?.instance === undefined,
        "token-guard-shape",
        `step ${w.step}: ${sent.action.op} did not stop at the token guard`,
      );
    }

    assert(
      isProblem(result),
      "error-is-problem",
      `step ${w.step}: ${sent.action.op} was not a problem response`,
    );
    assert(
      body?.status === result.status,
      "problem-status-matches",
      `step ${w.step}: problem body status ${String(body?.status)} != ${result.status}`,
    );
  },
  check() {
    // The route contract is checked per reply; no cross-step state to assert.
  },
});
