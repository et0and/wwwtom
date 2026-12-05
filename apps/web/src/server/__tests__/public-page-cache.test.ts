import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withPublicPageCache } from "~/server/public-page-cache";

/** Minimal Cache API stand-in: one Map keyed by request URL. */
const createCache = () => {
  const store = new Map<string, Response>();
  return {
    store,
    match: vi.fn(async (request: Request) => store.get(request.url)?.clone()),
    put: vi.fn(async (request: Request, response: Response) => {
      store.set(request.url, response.clone());
    }),
  };
};

const page = (path: string, headers: Record<string, string> = {}) =>
  new Request(`https://tom.so${path}`, { headers });

const render = (body = "rendered") => vi.fn(async () => new Response(body, { status: 200 }));

let cache: ReturnType<typeof createCache>;

beforeEach(() => {
  cache = createCache();
  vi.stubGlobal("caches", { default: cache });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("withPublicPageCache", () => {
  it("renders the first request then serves the second from cache", async () => {
    const next = render();

    const first = await withPublicPageCache(page("/posts"), next);
    const second = await withPublicPageCache(page("/posts"), next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(await first.text()).toBe("rendered");
    expect(await second.text()).toBe("rendered");
  });

  it("keys paginated posts by their query string", async () => {
    const next = render();

    await withPublicPageCache(page("/posts?page=1"), next);
    await withPublicPageCache(page("/posts?page=2"), next);

    expect(next).toHaveBeenCalledTimes(2);
  });

  it("never caches a session request", async () => {
    const next = render();
    const request = page("/posts", { cookie: "better-auth.session_token=abc" });

    await withPublicPageCache(request, next);
    await withPublicPageCache(request, next);

    expect(next).toHaveBeenCalledTimes(2);
    expect(cache.put).not.toHaveBeenCalled();
  });

  it("passes through paths that are not public indexes", async () => {
    const next = render();

    await withPublicPageCache(page("/about"), next);
    await withPublicPageCache(page("/posts/a-slug"), next);

    expect(next).toHaveBeenCalledTimes(2);
    expect(cache.put).not.toHaveBeenCalled();
  });

  it("passes through non-GET methods", async () => {
    const next = render();

    await withPublicPageCache(new Request("https://tom.so/posts", { method: "POST" }), next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(cache.put).not.toHaveBeenCalled();
  });

  it("does not store a failed render", async () => {
    const next = vi.fn(async () => new Response("boom", { status: 500 }));

    await withPublicPageCache(page("/work"), next);
    await withPublicPageCache(page("/work"), next);

    expect(next).toHaveBeenCalledTimes(2);
    expect(cache.put).not.toHaveBeenCalled();
  });

  it("does not store a response that sets a cookie", async () => {
    const next = vi.fn(async () => new Response("ok", { headers: { "set-cookie": "a=b" } }));

    await withPublicPageCache(page("/work"), next);

    expect(cache.put).not.toHaveBeenCalled();
  });

  it("renders when the Cache API is unavailable", async () => {
    vi.stubGlobal("caches", undefined);
    const next = render();

    await withPublicPageCache(page("/posts"), next);
    await withPublicPageCache(page("/posts"), next);

    expect(next).toHaveBeenCalledTimes(2);
  });
});
