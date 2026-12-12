import { Elysia } from "elysia";
import { getMediaUsage } from "./operations";
import { cmsMediaParamsSchema, cmsMediaUsageResponseSchema, runWrite, withAuthor } from "./shared";

export const getMediaUsageRoute = new Elysia().get(
  "/media/:id/usage",
  ({ params, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db }) => getMediaUsage(db, params.id)),
    ),
  {
    params: cmsMediaParamsSchema,
    response: { 200: cmsMediaUsageResponseSchema },
    detail: { description: "List posts and works that use a media id", tags: ["cms"] },
  },
);
