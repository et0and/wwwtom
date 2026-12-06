import { Elysia } from "elysia";
import { createBookmarkRoute } from "./create-bookmark";
import { deleteBookmarkRoute } from "./delete-bookmark";
import { listManagedBookmarksRoute } from "./list-managed-bookmarks";
import { listPublicBookmarksRoute } from "./list-public-bookmarks";
import { previewBookmarkRoute } from "./preview-bookmark";
import { resolveBookmarkRoute } from "./resolve-bookmark";
import { updateBookmarkRoute } from "./update-bookmark";

/**
 * Public bookmark surface for Tom. Every route proxies the api's internal
 * routes: the api owns the data, the adapter keeps the browser contract.
 */
export const bookmarksIntegration = new Elysia({ name: "bookmarks" })
  .use(listPublicBookmarksRoute)
  .use(listManagedBookmarksRoute)
  .use(createBookmarkRoute)
  .use(updateBookmarkRoute)
  .use(deleteBookmarkRoute)
  .use(previewBookmarkRoute)
  .use(resolveBookmarkRoute);
