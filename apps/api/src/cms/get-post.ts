import { Elysia } from "elysia";
import { Effect } from "effect";
import { getPostBySlug } from "./operations";
import { cmsPostResponseSchema, cmsSlugParamsSchema, draftsVisible, withCms } from "./shared";

export const getPostRoute = new Elysia().get(
  "/posts/:slug",
  ({ params, request }) =>
    withCms(request, (db) =>
      Effect.gen(function* () {
        const isAdmin = yield* draftsVisible(request);

        return yield* getPostBySlug(db, params.slug, isAdmin ? "all" : "published");
      }),
    ),
  {
    params: cmsSlugParamsSchema,
    response: { 200: cmsPostResponseSchema },
    detail: { description: "Get a post by slug (drafts need a session)", tags: ["cms"] },
  },
);
