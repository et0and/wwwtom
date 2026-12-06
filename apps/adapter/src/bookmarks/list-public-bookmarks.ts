import { Elysia } from "elysia";
import { proxyBookmarks, requireBookmarksTenant } from "./shared";

export const listPublicBookmarksRoute = new Elysia().get(
  "/bookmarks",
  async ({ request }) => {
    requireBookmarksTenant(request);
    return proxyBookmarks(request, "bookmarks", (api) => api.internal.bookmarks.public.get());
  },
  { detail: { description: "List public bookmarks", tags: ["bookmarks"] } },
);
