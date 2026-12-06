import { Elysia } from "elysia";
import { Schema } from "effect";
import { CreateBookmarkInput } from "@tom/schemas/bookmarks";
import { requireBookmarksTenant, writeBookmarks } from "./shared";

export const createBookmarkRoute = new Elysia().post(
  "/links",
  async ({ body, request }) => {
    requireBookmarksTenant(request);
    return writeBookmarks(request, "bookmark", (api) => api.internal.links.post(body));
  },
  {
    body: Schema.toStandardSchemaV1(CreateBookmarkInput),
    detail: { description: "Create a bookmark (admin session)", tags: ["bookmarks"] },
  },
);
