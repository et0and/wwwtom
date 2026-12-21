import { workerCache } from "@tom/utils/http";
import { hasSessionCredential } from "@tom/utils/session";

const PUBLIC_INDEX_PATHS: ReadonlySet<string> = new Set(["/posts", "/work"]);

const BUILD_ID = (import.meta.env.VITE_COMMIT_HASH as string | undefined) || "dev";

export const pageCacheKey = (url: URL, buildId: string = BUILD_ID): Request =>
  new Request(`https://web-cache.internal/${buildId}${url.pathname}${url.search}`, {
    method: "GET",
  });

export const pageCacheTags = (pathname: string): string => `public-page,${pathname.slice(1)}`;

const withCacheTag = (response: Response, tags: string): Response => {
  const tagged = new Response(response.body, response);
  tagged.headers.set("Cache-Tag", tags);
  return tagged;
};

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
