import { describe, expect, it } from "vitest";
import { app } from "../index";
import { requestWithEnv, testEnv } from "../test/helpers";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";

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
    const og = await app.fetch(requestWithEnv("http://localhost/og", testEnv()));
    expect(og.status).not.toBe(401);
  });

  it("leaves /health public", async () => {
    const response = await app.fetch(requestWithEnv("http://localhost/health", testEnv()));
    expect(response.status).toBe(200);
  });
});
