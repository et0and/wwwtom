import { Elysia } from "elysia";
import { createCategory } from "./commands";
import {
  cmsCategoryBodySchema,
  cmsCategoryCreateResponseSchema,
  runWrite,
  withAuthor,
} from "./shared";

export const createCategoryRoute = new Elysia().post(
  "/categories",
  ({ body, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db }) => createCategory(db, body)),
    ),
  {
    body: cmsCategoryBodySchema,
    response: { 200: cmsCategoryCreateResponseSchema },
    detail: { description: "Create a category", tags: ["cms"] },
  },
);
