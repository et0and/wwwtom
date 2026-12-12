import { Elysia } from "elysia";
import { updatePost } from "./commands";
import {
  cmsPostBodySchema,
  cmsPostResponseSchema,
  cmsSlugParamsSchema,
  runWrite,
  withAuthor,
} from "./shared";

export const updatePostRoute = new Elysia().put(
  "/posts/:slug",
  ({ body, params, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db, actor, adapterUrl }) =>
        updatePost(db, params.slug, body, actor, adapterUrl),
      ),
    ),
  {
    params: cmsSlugParamsSchema,
    body: cmsPostBodySchema,
    response: { 200: cmsPostResponseSchema },
    detail: { description: "Replace a post by slug", tags: ["cms"] },
  },
);
