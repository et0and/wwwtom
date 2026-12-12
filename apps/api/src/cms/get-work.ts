import { Elysia } from "elysia";
import { Effect } from "effect";
import { getWorkBySlug } from "./operations";
import { cmsSlugParamsSchema, cmsWorkResponseSchema, draftsVisible, withCms } from "./shared";

export const getWorkRoute = new Elysia().get(
  "/works/:slug",
  ({ params, request }) =>
    withCms(request, (db) =>
      Effect.gen(function* () {
        const isAdmin = yield* draftsVisible(request);

        return yield* getWorkBySlug(db, params.slug, isAdmin ? "all" : "published");
      }),
    ),
  {
    params: cmsSlugParamsSchema,
    response: { 200: cmsWorkResponseSchema },
    detail: { description: "Get a work by slug (drafts need a session)", tags: ["cms"] },
  },
);
