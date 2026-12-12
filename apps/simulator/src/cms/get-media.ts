import { Elysia } from "elysia";
import { toProblemResponse } from "@tom/utils/worker";
import { idParams } from "./data";

export const getMediaRoute = new Elysia().get(
  "/media/:id",
  () => toProblemResponse(404, "Not found"),
  {
    params: idParams,
    detail: { description: "Simulated CMS media by id", tags: ["cms"] },
  },
);
