import { Elysia } from "elysia";
import { requireBookmarksTenant, writeBookmarks } from "./shared";

export const deleteBookmarkRoute = new Elysia().delete(
  "/links/:id",
  async ({ params, request }) => {
    requireBookmarksTenant(request);
    return writeBookmarks(request, "bookmark", (api) =>
      api.internal.links({ id: params.id }).delete(),
    );
  },
  { detail: { description: "Delete a bookmark (admin session)", tags: ["bookmarks"] } },
);
