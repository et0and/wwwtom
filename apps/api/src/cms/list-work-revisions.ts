import { Elysia } from "elysia";
import { listRevisions } from "./operations";
import { cmsRevisionListSchema, cmsSlugParamsSchema, runWrite, withAuthor } from "./shared";

export const listWorkRevisionsRoute = new Elysia().get(
  "/works/:slug/revisions",
  ({ params, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db }) => listRevisions(db, "work", params.slug)),
    ),
  {
    params: cmsSlugParamsSchema,
    response: { 200: cmsRevisionListSchema },
    detail: { description: "List work revisions", tags: ["cms"] },
  },
);
