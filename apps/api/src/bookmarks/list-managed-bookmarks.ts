import { Elysia } from "elysia";
import { Effect } from "effect";
import {
  listBookmarkRecords,
  readOpenCount,
  requireBookmarksAdmin,
  runBookmarks,
  sortBookmarks,
} from "./shared";

export const listManagedBookmarksRoute = new Elysia().get(
  "/internal/links",
  ({ request }) =>
    runBookmarks(
      request,
      Effect.gen(function* () {
        const { kv } = yield* requireBookmarksAdmin(request);
        const { records, truncated } = yield* listBookmarkRecords(kv);
        const bookmarks = yield* Effect.forEach(
          sortBookmarks(records),
          (record) =>
            readOpenCount(kv, record.id).pipe(Effect.map((opens) => ({ ...record, opens }))),
          { concurrency: 16 },
        );
        return { bookmarks, truncated };
      }),
    ),
  { detail: { description: "List every bookmark with open counts", tags: ["bookmarks"] } },
);
