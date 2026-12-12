import { Elysia } from "elysia";
import { createPost } from "./commands";
import { cmsPostBodySchema, cmsPostResponseSchema, runWrite, withAuthor } from "./shared";

export const createPostRoute = new Elysia().post(
  "/posts",
  ({ body, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db, actor, adapterUrl }) => createPost(db, body, actor, adapterUrl)),
    ),
  {
    body: cmsPostBodySchema,
    response: { 200: cmsPostResponseSchema },
    detail: { description: "Create a post", tags: ["cms"] },
  },
);
