import { Elysia } from "elysia";
import { restoreRevision } from "./commands";
import { cmsRestoreBodySchema, cmsSlugParamsSchema, runWrite, withAuthor } from "./shared";

export const restorePostRevisionRoute = new Elysia().post(
  "/posts/:slug/restore",
  ({ body, params, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db, actor, adapterUrl }) =>
        restoreRevision(db, "post", params.slug, body.revisionId, actor, adapterUrl),
      ),
    ),
  {
    params: cmsSlugParamsSchema,
    body: cmsRestoreBodySchema,
    detail: { description: "Restore a post revision", tags: ["cms"] },
  },
);
