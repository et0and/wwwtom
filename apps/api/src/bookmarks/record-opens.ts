import { Effect } from "effect";
import type { BookmarkId } from "@tom/schemas/bookmarks";
import type { CloudflareEnv } from "@tom/utils/config";
import type { CmsError } from "@tom/types/errors";
import { readOpenCount, requireBookmarksKv, writeOpenCount } from "./shared";

/**
 * Add a batch of opens to their counters. Grouped by id, so three messages
 * for one bookmark read and write that key once each.
 */
export const recordBookmarkOpens = (
  env: CloudflareEnv,
  ids: ReadonlyArray<BookmarkId>,
): Effect.Effect<void, CmsError> =>
  Effect.gen(function* () {
    const kv = yield* requireBookmarksKv(env.BOOKMARKS_KV);
    const counts = ids.reduce<Map<BookmarkId, number>>((grouped, id) => {
      grouped.set(id, (grouped.get(id) ?? 0) + 1);
      return grouped;
    }, new Map());
    yield* Effect.forEach(
      Array.from(counts),
      ([id, count]) =>
        readOpenCount(kv, id).pipe(
          Effect.flatMap((current) => writeOpenCount(kv, id, current + count)),
        ),
      { concurrency: 1 },
    );
  });
