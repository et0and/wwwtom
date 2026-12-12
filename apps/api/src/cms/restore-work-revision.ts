import { Elysia } from "elysia";
import { restoreRevision } from "./commands";
import { cmsRestoreBodySchema, cmsSlugParamsSchema, runWrite, withWorksAuthor } from "./shared";

export const restoreWorkRevisionRoute = new Elysia().post(
  "/works/:slug/restore",
  ({ body, params, request }) =>
    runWrite(
      request,
      withWorksAuthor(request, ({ db, actor, adapterUrl }) =>
        restoreRevision(db, "work", params.slug, body.revisionId, actor, adapterUrl),
      ),
    ),
  {
    params: cmsSlugParamsSchema,
    body: cmsRestoreBodySchema,
    detail: { description: "Restore a work revision", tags: ["cms"] },
  },
);
