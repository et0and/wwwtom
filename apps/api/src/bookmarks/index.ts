import { Elysia } from "elysia";
import { requireInternalTokenBeforeHandle } from "../internal";
import { createBookmarkRoute } from "./create-bookmark";
import { deleteBookmarkRoute } from "./delete-bookmark";
import { listManagedBookmarksRoute } from "./list-managed-bookmarks";
import { listPublicBookmarksRoute } from "./list-public-bookmarks";
import { previewBookmarkRoute } from "./preview-bookmark";
import { resolveBookmarkRoute } from "./resolve-bookmark";
import { updateBookmarkRoute } from "./update-bookmark";
import { requireBookmarksTenant } from "./shared";

/**
 * Internal bookmark routes. The adapter is the only caller: every route sits
 * behind the shared internal token, and the app entry mounts the group behind
 * the Tom tenant gate, so Sophie never serves it.
 */
const bookmarksRoutes = new Elysia({ name: "bookmarks" })
  .use(listPublicBookmarksRoute)
  .use(listManagedBookmarksRoute)
  .use(createBookmarkRoute)
  .use(updateBookmarkRoute)
  .use(deleteBookmarkRoute)
  .use(previewBookmarkRoute)
  .use(resolveBookmarkRoute);

export const internalBookmarksRoutes = new Elysia({ name: "internal-bookmarks" }).guard(
  { beforeHandle: requireInternalTokenBeforeHandle },
  (app) =>
    app.guard({ beforeHandle: ({ request }) => requireBookmarksTenant(request) }, (tom) =>
      tom.use(bookmarksRoutes),
    ),
);
