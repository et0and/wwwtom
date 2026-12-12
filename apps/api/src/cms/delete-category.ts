import { Elysia } from "elysia";
import { deleteCategory } from "./commands";
import { cmsDeleteResponseSchema, cmsSlugParamsSchema, runWrite, withAuthor } from "./shared";

export const deleteCategoryRoute = new Elysia().delete(
  "/categories/:slug",
  ({ params, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db }) => deleteCategory(db, params.slug)),
    ),
  {
    params: cmsSlugParamsSchema,
    response: { 200: cmsDeleteResponseSchema },
    detail: { description: "Delete a category by slug", tags: ["cms"] },
  },
);
