import { Elysia } from "elysia";
import { Effect } from "effect";
import {
  UpdateBookmarkInput,
  prepareBookmarkTags,
  type BookmarkRecord,
} from "@tom/schemas/bookmarks";
import { HttpStatus } from "@tom/constants/http";
import {
  decodeBookmarkBody,
  decodeBookmarkIdParam,
  failBookmarks,
  putBookmarkRecord,
  readBookmarkRecord,
  readOpenCount,
  requireBookmarksAdmin,
  runBookmarks,
} from "./shared";

export const updateBookmarkRoute = new Elysia().put(
  "/internal/links/:id",
  ({ body, params, request }) =>
    runBookmarks(
      request,
      Effect.gen(function* () {
        const { kv } = yield* requireBookmarksAdmin(request);
        const id = yield* decodeBookmarkIdParam(
          params.id,
          HttpStatus.BadRequest,
          "update_bookmark",
        );
        const existing = yield* readBookmarkRecord(kv, id);
        if (existing === undefined) {
          return yield* failBookmarks("Bookmark not found", HttpStatus.NotFound, "update_bookmark");
        }
        const input = yield* decodeBookmarkBody(
          UpdateBookmarkInput,
          body,
          "Invalid bookmark body",
          "update_bookmark",
        );
        const tags = prepareBookmarkTags(input.tags);
        if (tags === undefined) {
          return yield* failBookmarks(
            "Invalid bookmark tags",
            HttpStatus.BadRequest,
            "update_bookmark",
          );
        }
        const now = new Date().toISOString();
        const bookmark: BookmarkRecord = {
          ...existing,
          url: input.url,
          title: input.title,
          description: input.description,
          tags,
          isPublic: input.isPublic,
          isPinned: input.isPinned,
          updatedAt: now,
          archivedAt: input.archived ? (existing.archivedAt ?? now) : null,
        };
        yield* putBookmarkRecord(kv, bookmark);
        const opens = yield* readOpenCount(kv, id);
        return { ...bookmark, opens };
      }),
    ),
  { detail: { description: "Update a bookmark", tags: ["bookmarks"] } },
);
