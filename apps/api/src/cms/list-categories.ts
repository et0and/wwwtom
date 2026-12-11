import { Elysia } from "elysia";
import { listCategories } from "./operations";
import { cmsCategoryListSchema, withCms } from "./shared";

export const listCategoriesRoute = new Elysia().get(
  "/categories",
  ({ request }) => withCms(request, (db) => listCategories(db)),
  {
    response: { 200: cmsCategoryListSchema },
    detail: { description: "List categories", tags: ["cms"] },
  },
);
