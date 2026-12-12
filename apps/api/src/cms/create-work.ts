import { Elysia } from "elysia";
import { createWork } from "./commands";
import { cmsWorkBodySchema, cmsWorkResponseSchema, runWrite, withWorksAuthor } from "./shared";

export const createWorkRoute = new Elysia().post(
  "/works",
  ({ body, request }) =>
    runWrite(
      request,
      withWorksAuthor(request, ({ db, actor, adapterUrl }) =>
        createWork(db, body, actor, adapterUrl),
      ),
    ),
  {
    body: cmsWorkBodySchema,
    response: { 200: cmsWorkResponseSchema },
    detail: { description: "Create a work", tags: ["cms"] },
  },
);
