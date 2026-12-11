import { Elysia } from "elysia";
import { updateWork } from "./commands";
import {
  cmsSlugParamsSchema,
  cmsWorkBodySchema,
  cmsWorkResponseSchema,
  runWrite,
  withWorksAuthor,
} from "./shared";

export const updateWorkRoute = new Elysia().put(
  "/works/:slug",
  ({ body, params, request }) =>
    runWrite(
      request,
      withWorksAuthor(request, ({ db, actor, adapterUrl }) =>
        updateWork(db, params.slug, body, actor, adapterUrl),
      ),
    ),
  {
    params: cmsSlugParamsSchema,
    body: cmsWorkBodySchema,
    response: { 200: cmsWorkResponseSchema },
    detail: { description: "Replace a work by slug", tags: ["cms"] },
  },
);
