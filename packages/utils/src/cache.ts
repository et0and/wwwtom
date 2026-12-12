import { PUBLIC_CONTENT_CACHE_CONTROL } from "@tom/constants/cache";
import { hasSessionCredential } from "./session";

export type HeaderSink = {
  headers: Record<string, string | number>;
};

const PRIVATE_NO_STORE = "private, no-store";

/**
 * Edge-cache public content reads. Anonymous responses are identical for every
 * reader (published only), so they cache at the edge with
 * stale-while-revalidate; session requests carry drafts and never store.
 * Only anonymous responses ever populate the cache, so an admin preview
 * may read stale-published but an anonymous reader can never see drafts.
 * Call only after a successful read: error responses never store.
 */
export const setPublicContentCache = (request: Request, set: HeaderSink): void => {
  if (hasSessionCredential(request)) {
    set.headers["Cache-Control"] = PRIVATE_NO_STORE;
    return;
  }
  set.headers["Cache-Control"] = PUBLIC_CONTENT_CACHE_CONTROL;
  set.headers["CDN-Cache-Control"] = PUBLIC_CONTENT_CACHE_CONTROL;
};

/** Private response that must never reach the edge cache. */
export const setNoStore = (set: HeaderSink): void => {
  set.headers["Cache-Control"] = "no-store";
  // Legacy clients still read Pragma; keep both response headers together.
  set.headers["Pragma"] = "no-cache";
};

/** Public response with one cache policy for both browser and CDN. */
export const setPublicCache = (set: HeaderSink, cacheControl: string): void => {
  set.headers["Cache-Control"] = cacheControl;
  set.headers["CDN-Cache-Control"] = cacheControl;
};
