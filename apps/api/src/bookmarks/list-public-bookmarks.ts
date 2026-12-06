import { Elysia } from "elysia";
import { Effect } from "effect";
import { Env } from "@tom/utils/env";
import { listBookmarkRecords, requireBookmarksKv, runBookmarks, sortBookmarks } from "./shared";

export const listPublicBookmarksRoute = new Elysia().get(
  "/internal/bookmarks/public",
  ({ request }) =>
    runBookmarks(
      request,
      Effect.gen(function* () {
        const env = yield* Env;
        const kv = yield* requireBookmarksKv(env.BOOKMARKS_KV);
        const { records, truncated } = yield* listBookmarkRecords(kv);
        return {
          bookmarks: sortBookmarks(
            records.filter((record) => record.isPublic && record.archivedAt === null),
          ),
          truncated,
        };
      }),
    ),
  { detail: { description: "List public bookmarks", tags: ["bookmarks"] } },
);
