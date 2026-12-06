import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";
import type { CloudflareEnv } from "@tom/utils/config";
import { app } from "../index";
import {
  fetchMock,
  jsonResponse,
  requestWithEnv,
  stubFetch,
  testEnv,
  unstubFetch,
} from "../test/helpers";

beforeEach(stubFetch);

afterEach(unstubFetch);

const PUBLIC_ID = "11111111-1111-4111-8111-111111111111";

const envFor = (overrides: Partial<CloudflareEnv> = {}): CloudflareEnv =>
  testEnv({
    TENANT: "tom",
    API_URL: "http://localhost:8787",
    ADAPTER_URL: "https://adapter.tom.so",
    INTERNAL_API_TOKEN: "adapter-token",
    ...overrides,
  });

const bookmark = {
  id: PUBLIC_ID,
  url: "https://example.com/fixture",
  title: "Fixture",
  description: null,
  tags: ["test"],
  isPublic: true,
  isPinned: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  archivedAt: null,
};

describe("bookmarks integration", () => {
  it("passes the public list through with the token and cookie", async () => {
    const list = { bookmarks: [bookmark], truncated: false };
    fetchMock.mockResolvedValue(jsonResponse(list));

    const response = await app.fetch(
      requestWithEnv("https://adapter.tom.so/bookmarks", envFor(), {
        headers: { cookie: "better-auth.session_token=abc" },
      }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(list);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8787/internal/bookmarks/public");
    const headers = new Headers(init.headers);
    expect(headers.get(INTERNAL_TOKEN_HEADER)).toBe("adapter-token");
    expect(headers.get("cookie")).toBe("better-auth.session_token=abc");
  });

  it("forwards a bookmark redirect with its Location and no-store intact", async () => {
    fetchMock.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: {
          location: "https://example.com/fixture",
          "cache-control": "no-store",
          "referrer-policy": "no-referrer",
          "x-robots-tag": "noindex",
        },
      }),
    );

    const response = await app.fetch(
      requestWithEnv(`https://adapter.tom.so/b/${PUBLIC_ID}`, envFor(), {
        headers: { cookie: "better-auth.session_token=abc" },
      }),
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://example.com/fixture");
    expect(response.headers.get("cache-control")).toBe("no-store");
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`http://localhost:8787/internal/b/${PUBLIC_ID}`);
    expect(init.redirect).toBe("manual");
    const headers = new Headers(init.headers);
    expect(headers.get(INTERNAL_TOKEN_HEADER)).toBe("adapter-token");
    expect(headers.get("cookie")).toBe("better-auth.session_token=abc");
  });

  it("404s every bookmark route on the Sophie tenant", async () => {
    const response = await app.fetch(
      requestWithEnv("https://adapter.sophie.st/bookmarks", envFor({ TENANT: "sophie" })),
    );

    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
