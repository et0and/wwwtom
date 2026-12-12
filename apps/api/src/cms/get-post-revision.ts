import { Elysia } from "elysia";
import { getRevision } from "./operations";
import { cmsRevisionParamsSchema, runWrite, withAuthor } from "./shared";

export const getPostRevisionRoute = new Elysia().get(
  "/posts/:slug/revisions/:revId",
  ({ params, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db }) => getRevision(db, "post", params.slug, params.revId)),
    ),
  {
    params: cmsRevisionParamsSchema,
    detail: { description: "Get one post revision snapshot", tags: ["cms"] },
  },
);
