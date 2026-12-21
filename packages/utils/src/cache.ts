import { PUBLIC_CONTENT_CACHE_CONTROL } from "@tom/constants/cache";
import { hasSessionCredential } from "./session";

export type HeaderSink = {
  headers: Record<string, string | number>;
};

const PRIVATE_NO_STORE = "private, no-store";

export const setPublicContentCache = (request: Request, set: HeaderSink): void => {
  if (hasSessionCredential(request)) {
    set.headers["Cache-Control"] = PRIVATE_NO_STORE;
    return;
  }
  set.headers["Cache-Control"] = PUBLIC_CONTENT_CACHE_CONTROL;
  set.headers["CDN-Cache-Control"] = PUBLIC_CONTENT_CACHE_CONTROL;
};

export const setNoStore = (set: HeaderSink): void => {
  set.headers["Cache-Control"] = "no-store";
  set.headers["Pragma"] = "no-cache";
};

export const setPublicCache = (set: HeaderSink, cacheControl: string): void => {
  set.headers["Cache-Control"] = cacheControl;
  set.headers["CDN-Cache-Control"] = cacheControl;
};
