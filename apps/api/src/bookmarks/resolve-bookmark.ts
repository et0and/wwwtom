import { Elysia } from "elysia";
import { Effect, Option, Schema } from "effect";
import { BookmarkId } from "@tom/schemas/bookmarks";
import { HttpStatus } from "@tom/constants/http";
import { ProblemType } from "@tom/constants/problem";
import { Env } from "@tom/utils/env";
import { TomQueueService } from "@tom/utils/queue";
import { toErrorMessage, toProblemResponse } from "@tom/utils/worker";
import { readBookmarkRecord, requireBookmarksKv, runBookmarks } from "./shared";

const notFound = (request: Request): Response =>
  toProblemResponse(HttpStatus.NotFound, "Not found", {
    type: ProblemType.NotFound,
    instance: request.url,
  });

/**
 * Public open counter and redirect. A private or archived bookmark answers
 * 404, so sharing a link cannot expose a bookmark that was made private. The
 * queue send is best-effort: a missing queue never blocks the redirect.
 */
export const resolveBookmarkRoute = new Elysia().get(
  "/internal/b/:id",
  ({ params, request }) =>
    runBookmarks(
      request,
      Effect.gen(function* () {
        const env = yield* Env;
        const kv = yield* requireBookmarksKv(env.BOOKMARKS_KV);
        const decoded = Schema.decodeOption(BookmarkId)(params.id);
        if (Option.isNone(decoded)) return notFound(request);
        const record = yield* readBookmarkRecord(kv, decoded.value);
        if (record === undefined || !record.isPublic || record.archivedAt !== null) {
          return notFound(request);
        }
        yield* Effect.gen(function* () {
          const queue = yield* TomQueueService;
          yield* queue.send({ kind: "bookmark-open", id: record.id });
        }).pipe(
          Effect.provide(TomQueueService.layer(env)),
          Effect.catch((cause) =>
            Effect.logWarning("bookmark open not queued", {
              id: record.id,
              cause: toErrorMessage(cause),
            }),
          ),
        );
        return new Response(null, {
          status: HttpStatus.Found,
          headers: {
            Location: record.url,
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
            "X-Robots-Tag": "noindex",
          },
        });
      }),
    ),
  { detail: { description: "Count the open and redirect to the bookmark", tags: ["bookmarks"] } },
);
