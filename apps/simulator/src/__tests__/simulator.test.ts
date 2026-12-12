import { describe, expect, it } from "vitest";
import type { CloudflareEnv } from "@tom/utils/config";
import { requestWithEnv } from "@tom/utils/testing";
import { app } from "../app";

const env: CloudflareEnv = {
  NODE_ENV: "test",
  TENANT: "tom",
  ARENA_API_URL: "http://127.0.0.1:8789",
  INTERNAL_API_TOKEN: "e2e",
};

const get = (path: string) => app.handle(requestWithEnv(`http://localhost${path}`, env));

describe("simulator", () => {
  it("serves an are.na channel fixture", async () => {
    const response = await get("/v3/channels/toms-place");
    expect(response.status).toBe(200);
    expect(((await response.json()) as { slug: string }).slug).toBe("toms-place");
  });

  it("returns a problem response for a missing channel", async () => {
    const response = await get("/v3/channels/not-a-channel");
    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/problem+json");
    expect((await response.json()) as { status: number }).toMatchObject({
      status: 404,
      title: "Not found",
    });
  });

  it("serves a CMS post fixture", async () => {
    const response = await get("/posts/the-holy-grail-war-of-the-modern-web");
    expect(response.status).toBe(200);
    expect(((await response.json()) as { slug: string }).slug).toBe(
      "the-holy-grail-war-of-the-modern-web",
    );
  });

  it("returns a problem response for a missing post", async () => {
    const response = await get("/posts/not-a-post");
    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/problem+json");
  });

  it("serves guestbook entries", async () => {
    const response = await get("/guestbook/entries");
    expect(response.status).toBe(200);
  });
});
