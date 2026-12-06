import { Elysia } from "elysia";
import { Effect } from "effect";
import {
  CreateBookmarkInput,
  prepareBookmarkTags,
  type BookmarkRecord,
} from "@tom/schemas/bookmarks";
import { HttpStatus } from "@tom/constants/http";
import {
  decodeBookmarkBody,
  failBookmarks,
  newBookmarkId,
  putBookmarkRecord,
  requireBookmarksAdmin,
  runBookmarks,
  writeOpenCount,
} from "./shared";

export const createBookmarkRoute = new Elysia().post(
  "/internal/links",
  async ({ body, request, set }) => {
    const record = await runBookmarks(
      request,
      Effect.gen(function* () {
        const { kv } = yield* requireBookmarksAdmin(request);
        const input = yield* decodeBookmarkBody(
          CreateBookmarkInput,
          body,
          "Invalid bookmark body",
          "create_bookmark",
        );
        const tags = prepareBookmarkTags(input.tags);
        if (tags === undefined) {
          return yield* failBookmarks(
            "Invalid bookmark tags",
            HttpStatus.BadRequest,
            "create_bookmark",
          );
        }
        const now = new Date().toISOString();
        const bookmark: BookmarkRecord = {
          id: newBookmarkId(),
          url: input.url,
          title: input.title,
          description: input.description,
          tags,
          isPublic: input.isPublic,
          isPinned: input.isPinned,
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
        };
        yield* putBookmarkRecord(kv, bookmark);
        yield* writeOpenCount(kv, bookmark.id, 0);
        return { ...bookmark, opens: 0 };
      }),
    );
    set.status = HttpStatus.Created;
    return record;
  },
  { detail: { description: "Create a bookmark", tags: ["bookmarks"] } },
);
