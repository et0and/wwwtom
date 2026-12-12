import { describe, expect, it } from "vitest";
import { app } from "../index";
import { requestWithEnv, testEnv } from "../test/helpers";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";

/** A body that passes the route schema, so the token guard is what rejects. */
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

describe("internal token auth", () => {
  it("rejects /posts without the token", async () => {
    const response = await app.fetch(
      requestWithEnv("http://localhost/posts", testEnv(), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: validPostBody,
      }),
    );
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      type: "https://errors.tom.so/unauthorized",
      status: 401,
      title: "Unauthorized",
    });
  });

  it("rejects /posts with a wrong token", async () => {
    const response = await app.fetch(
      requestWithEnv("http://localhost/posts", testEnv(), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          [INTERNAL_TOKEN_HEADER]: "wrong-token",
        },
        body: validPostBody,
      }),
    );
    expect(response.status).toBe(401);
    expect((await response.json()).type).toBe("https://errors.tom.so/unauthorized");
  });

  it("rejects a malformed body before the token lookup", async () => {
    // Elysia parses and validates before beforeHandle runs, so a malformed
    // body is a 400 even without a token. That is the intended order: the
    // worker never reaches Better Auth or D1 for input it cannot decode.
    const response = await app.fetch(
      requestWithEnv("http://localhost/posts", testEnv(), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: 1 }),
      }),
    );
    expect(response.status).toBe(400);
    expect((await response.json()).type).toBe("https://errors.tom.so/validation");
  });

  it("leaves /og public for social crawlers", async () => {
    // The OG image route must be reachable without the token — Twitter,
    // Slack and iMessage fetch og:image URLs with no auth headers. (The
    // route then generates or 502s on font fetch, but never 401s.)
    const og = await app.fetch(requestWithEnv("http://localhost/og", testEnv()));
    expect(og.status).not.toBe(401);
  });

  it("leaves /health public", async () => {
    const response = await app.fetch(requestWithEnv("http://localhost/health", testEnv()));
    expect(response.status).toBe(200);
  });
});
