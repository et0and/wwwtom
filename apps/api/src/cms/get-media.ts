import { Elysia } from "elysia";
import { getMediaById } from "./operations";
import { cmsMediaParamsSchema, cmsMediaResponseSchema, withCms } from "./shared";

export const getMediaRoute = new Elysia().get(
  "/media/:id",
  ({ params, request }) => withCms(request, (db) => getMediaById(db, params.id)),
  {
    params: cmsMediaParamsSchema,
    response: { 200: cmsMediaResponseSchema },
    detail: { description: "Get media metadata by id", tags: ["cms"] },
  },
);
