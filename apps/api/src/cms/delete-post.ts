import { Elysia } from "elysia";
import { deletePost } from "./commands";
import { cmsDeleteResponseSchema, cmsSlugParamsSchema, runWrite, withAuthor } from "./shared";

export const deletePostRoute = new Elysia().delete(
  "/posts/:slug",
  ({ params, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db }) => deletePost(db, params.slug)),
    ),
  {
    params: cmsSlugParamsSchema,
    response: { 200: cmsDeleteResponseSchema },
    detail: { description: "Delete a post by slug", tags: ["cms"] },
  },
);
