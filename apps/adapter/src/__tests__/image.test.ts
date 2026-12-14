import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { app } from "../index";
import { fetchMock, requestWithEnv, stubFetch, testEnv, unstubFetch } from "../test/helpers";

beforeEach(stubFetch);

afterEach(unstubFetch);

const imageEnv = testEnv({ TENANT: "tom" });

const requestImage = (query: string) =>
  app.fetch(requestWithEnv(`http://localhost/image?${query}`, imageEnv));

describe("GET /image", () => {
  it.each([
    ["width below the minimum", "width=0"],
    ["width above the maximum", "width=2049"],
    ["fractional width", "width=800.5"],
    ["quality below the minimum", "quality=0"],
    ["quality above the maximum", "quality=101"],
  ])("rejects %s at the query boundary", async (_label, bounds) => {
    const response = await requestImage(`url=https://cdn.tom.so/photo.jpg&${bounds}`);

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not follow redirects from the image host", async () => {
    fetchMock.mockResolvedValue(
      new Response(null, { status: 302, headers: { Location: "https://evil.example/photo.jpg" } }),
    );

    const response = await requestImage("url=https://cdn.tom.so/photo.jpg");

    expect(response.status).toBe(500);
    expect(fetchMock).toHaveBeenCalledWith(expect.any(URL), { redirect: "manual" });
  });

  it("rejects a source that declares more than the byte limit", async () => {
    fetchMock.mockResolvedValue(
      new Response("too large", {
        headers: { "Content-Type": "image/jpeg", "Content-Length": String(11 * 1024 * 1024) },
      }),
    );

    const response = await requestImage("url=https://cdn.tom.so/photo.jpg");

    expect(response.status).toBe(413);
  });

  it.each([
    ["plain HTTP", "http://cdn.tom.so/photo.jpg"],
    ["a non-default port", "https://cdn.tom.so:8443/photo.jpg"],
    ["another host", "https://evil.example/photo.jpg"],
  ])("rejects %s", async (_label, url) => {
    const response = await requestImage(`url=${url}`);

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
