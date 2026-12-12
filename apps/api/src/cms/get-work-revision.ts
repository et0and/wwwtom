import { Elysia } from "elysia";
import { getRevision } from "./operations";
import { cmsRevisionParamsSchema, runWrite, withAuthor } from "./shared";

export const getWorkRevisionRoute = new Elysia().get(
  "/works/:slug/revisions/:revId",
  ({ params, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db }) => getRevision(db, "work", params.slug, params.revId)),
    ),
  {
    params: cmsRevisionParamsSchema,
    detail: { description: "Get one work revision snapshot", tags: ["cms"] },
  },
);
