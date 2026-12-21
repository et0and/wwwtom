import { Elysia } from "elysia";
import { Effect } from "effect";
import { CmsError } from "@tom/types/errors";
import { HttpStatus } from "@tom/constants/http";

import { getMediaFile } from "./operations";
import {
  cmsMediaParamsSchema,
  matchFileCache,
  putFileCache,
  requireCmsD1,
  requireCmsR2,
  runCms,
} from "./shared";

export const mediaFileRoute = new Elysia().get(
  "/media/:id/file",
  ({ params, request }) => {
    return runCms(
      matchFileCache(request.url).pipe(
        Effect.filterOrElse(
          (cached): cached is Response => cached !== undefined,
          () =>
            Effect.gen(function* () {
              const db = yield* requireCmsD1;
              const r2 = yield* requireCmsR2;
              const { mime, object } = yield* getMediaFile(db, r2, params.id);
              const bytes = yield* Effect.tryPromise({
                try: () => object.arrayBuffer(),
                catch: (cause) =>
                  new CmsError({
                    message: "Media read failed",
                    status: HttpStatus.InternalServerError,
                    operation: "get_media_file",
                    cause,
                  }),
              });
              const response = new Response(bytes, {
                headers: {
                  "Content-Type": mime,
                  "Cache-Control": "public, max-age=31536000, immutable",
                  "X-Content-Type-Options": "nosniff",
                  "Content-Security-Policy": "sandbox",
                },
              });
              yield* putFileCache(request.url, response);
              return response;
            }),
        ),
      ),
      request,
    );
  },
  {
    params: cmsMediaParamsSchema,
    detail: { description: "Serve media file bytes by id", tags: ["cms"] },
  },
);
