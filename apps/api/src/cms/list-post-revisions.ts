import { Elysia } from "elysia";
import { listRevisions } from "./operations";
import { cmsRevisionListSchema, cmsSlugParamsSchema, runWrite, withAuthor } from "./shared";

export const listPostRevisionsRoute = new Elysia().get(
  "/posts/:slug/revisions",
  ({ params, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db }) => listRevisions(db, "post", params.slug)),
    ),
  {
    params: cmsSlugParamsSchema,
    response: { 200: cmsRevisionListSchema },
    detail: { description: "List post revisions", tags: ["cms"] },
  },
);
