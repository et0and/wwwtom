import { Elysia } from "elysia";
import { deleteWork } from "./commands";
import { cmsDeleteResponseSchema, cmsSlugParamsSchema, runWrite, withWorksAuthor } from "./shared";

export const deleteWorkRoute = new Elysia().delete(
  "/works/:slug",
  ({ params, request }) =>
    runWrite(
      request,
      withWorksAuthor(request, ({ db }) => deleteWork(db, params.slug)),
    ),
  {
    params: cmsSlugParamsSchema,
    response: { 200: cmsDeleteResponseSchema },
    detail: { description: "Delete a work by slug", tags: ["cms"] },
  },
);
