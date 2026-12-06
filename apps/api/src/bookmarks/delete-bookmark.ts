import { Elysia } from "elysia";
import { Effect } from "effect";
import { HttpStatus } from "@tom/constants/http";
import {
  decodeBookmarkIdParam,
  deleteBookmarkRecord,
  failBookmarks,
  readBookmarkRecord,
  requireBookmarksAdmin,
  runBookmarks,
} from "./shared";

export const deleteBookmarkRoute = new Elysia().delete(
  "/internal/links/:id",
  ({ params, request }) =>
    runBookmarks(
      request,
      Effect.gen(function* () {
        const { kv } = yield* requireBookmarksAdmin(request);
        const id = yield* decodeBookmarkIdParam(
          params.id,
          HttpStatus.BadRequest,
          "delete_bookmark",
        );
        const existing = yield* readBookmarkRecord(kv, id);
        if (existing === undefined) {
          return yield* failBookmarks("Bookmark not found", HttpStatus.NotFound, "delete_bookmark");
        }
        yield* deleteBookmarkRecord(kv, id);
        return { id };
      }),
    ),
  { detail: { description: "Delete a bookmark and its open counter", tags: ["bookmarks"] } },
);
