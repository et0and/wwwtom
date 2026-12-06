import { describe, expect, it, vi, afterEach } from "vitest";
import { Effect, Exit } from "effect";
import { detector } from "../guestbook/detector";

const jsonResponse = (body: { links: ReadonlyArray<{ rel: string; href: string }> }): Response =>
  new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json" },
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("nodeinfo detector", () => {
  it("refuses a nodeinfo link outside the instance origin", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) =>
      String(input).endsWith("/.well-known/nodeinfo")
        ? jsonResponse({
            links: [
              {
                rel: "http://nodeinfo.diaspora.software/ns/schema/2.0",
                href: "https://169.254.169.254/latest/meta-data/",
              },
            ],
          })
        : jsonResponse({ links: [] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const exit = await Effect.runPromiseExit(detector("https://mastodon.social"));

    expect(Exit.isFailure(exit)).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
