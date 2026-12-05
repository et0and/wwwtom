import { workerCache } from "@tom/utils/http";
import { hasSessionCredential } from "@tom/utils/session";

/**
 * Paths whose anonymous HTML is identical for every reader: the published
 * collection indexes. Detail pages can carry drafts, so they stay uncached.
 */
const PUBLIC_INDEX_PATHS: ReadonlySet<string> = new Set(["/posts", "/work"]);

/**
 * The Cache API keys on the full request, so pin the key to the page URL
 * under a stable synthetic origin; the live origin differs per stage.
 */
const cacheKey = (url: URL): Request =>
  new Request(`https://web-cache.internal${url.pathname}${url.search}`, { method: "GET" });

/**
 * Serve a public index page from the Workers Cache API before the SSR chain
 * runs. A hit skips the render and the web → adapter → api → are.na calls, so
 * a returning reader costs one cache lookup instead of three cold-capable
 * Workers. Misses render once and store the response for its own max-age.
 *
 * A session request is never cached: it can unlock drafts, so it always
 * renders. Only 200 responses without a Set-Cookie are stored. Cache failures
 * never fail the page.
 */
export const withPublicPageCache = async (
  request: Request,
  next: () => Promise<Response>,
): Promise<Response> => {
  const url = new URL(request.url);
  if (request.method !== "GET" || !PUBLIC_INDEX_PATHS.has(url.pathname)) return next();
  if (hasSessionCredential(request)) return next();

  const cache = workerCache();
  if (cache === null) return next();

  const key = cacheKey(url);
  const hit = await cache.match(key).catch(() => undefined);
  if (hit) return hit;

  const response = await next();
  if (response.status === 200 && response.headers.get("set-cookie") === null) {
    await cache.put(key, response.clone()).catch(() => undefined);
  }
  return response;
};
