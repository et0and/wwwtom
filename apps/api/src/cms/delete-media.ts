import { Elysia } from "elysia";
import { deleteMedia } from "./commands";
import { cmsDeleteResponseSchema, cmsMediaParamsSchema, runWrite, withAuthor } from "./shared";

export const deleteMediaRoute = new Elysia().delete(
  "/media/:id",
  ({ params, request }) =>
    runWrite(
      request,
      withAuthor(request, ({ db, r2 }) => deleteMedia(db, r2, params.id)),
    ),
  {
    params: cmsMediaParamsSchema,
    response: { 200: cmsDeleteResponseSchema },
    detail: { description: "Delete a media file by id", tags: ["cms"] },
  },
);
