import { Elysia } from "elysia";
import { listMedia } from "./operations";
import { cmsListQuerySchema, cmsMediaListSchema, runWrite, withAuthor } from "./shared";

export const listMediaRoute = new Elysia().get(
  "/media",
  ({ query, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db }) => listMedia(db, query)),
    ),
  {
    query: cmsListQuerySchema,
    response: { 200: cmsMediaListSchema },
    detail: { description: "List media newest first", tags: ["cms"] },
  },
);
