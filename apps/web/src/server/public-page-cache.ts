import { workerCache } from "@tom/utils/http";
import { hasSessionCredential } from "@tom/utils/session";

/**
 * Paths whose anonymous HTML is identical for every reader: the published
 * collection indexes. Detail pages can carry drafts, so they stay uncached.
 */
const PUBLIC_INDEX_PATHS: ReadonlySet<string> = new Set(["/posts", "/work"]);

/**
 * The deploy revision, inlined at build time from the same env the footer
 * stamps. Keying on it makes a deploy serve fresh HTML without a purge: the
 * new bundle looks up a new key, so an entry from the previous deploy is never
 * read. Local builds and tests fall back to a stable tag.
 */
const BUILD_ID = (import.meta.env.VITE_COMMIT_HASH as string | undefined) || "dev";

/**
 * The Cache API keys on the full request, so pin the key to the page URL
 * under a stable synthetic origin; the live origin differs per stage. The
 * build id prefixes the path, so a deploy starts from an empty key space.
 */
export const pageCacheKey = (url: URL, buildId: string = BUILD_ID): Request =>
  new Request(`https://web-cache.internal/${buildId}${url.pathname}${url.search}`, {
    method: "GET",
  });

/**
 * Tags the stored page so a content edit can clear every data center at once
 * with "purge by tag" (`cache.delete` only clears the current one). The shared
 * `public-page` tag purges every cached index; the path tag narrows to one.
 * Tags survive deploys, so a purge also clears entries from older builds.
 */
export const pageCacheTags = (pathname: string): string => `public-page,${pathname.slice(1)}`;

/**
 * Return `response` carrying `Cache-Tag`. The tag must ride on the response the
 * CDN receives, not only on the stored copy: Cloudflare builds its own cache
 * entry from that response, and a purge by tag can only match an entry that
 * carries the tag. `cache.match()` strips the header, so a hit re-applies it.
 * A new Response keeps the cached entry untouched and works with a frozen
 * header guard.
 */
const withCacheTag = (response: Response, tags: string): Response => {
  const tagged = new Response(response.body, response);
  tagged.headers.set("Cache-Tag", tags);
  return tagged;
};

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

  const tags = pageCacheTags(url.pathname);
  const key = pageCacheKey(url);
  const hit = await cache.match(key).catch(() => undefined);
  if (hit) return withCacheTag(hit, tags);

  const response = await next();
  if (response.status === 200 && response.headers.get("set-cookie") === null) {
    const store = response.clone();
    store.headers.set("Cache-Tag", tags);
    await cache.put(key, store).catch(() => undefined);
    return withCacheTag(response, tags);
  }
  return response;
};
