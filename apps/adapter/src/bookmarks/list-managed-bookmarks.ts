import { Elysia } from "elysia";
import { proxyBookmarks, requireBookmarksTenant } from "./shared";

export const listManagedBookmarksRoute = new Elysia().get(
  "/links",
  async ({ request }) => {
    requireBookmarksTenant(request);
    return proxyBookmarks(request, "bookmarks", (api) => api.internal.links.get());
  },
  { detail: { description: "List every bookmark (admin session)", tags: ["bookmarks"] } },
);
