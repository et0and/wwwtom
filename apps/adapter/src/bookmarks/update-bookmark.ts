import { Elysia } from "elysia";
import { Schema } from "effect";
import { UpdateBookmarkInput } from "@tom/schemas/bookmarks";
import { requireBookmarksTenant, writeBookmarks } from "./shared";

export const updateBookmarkRoute = new Elysia().put(
  "/links/:id",
  async ({ body, params, request }) => {
    requireBookmarksTenant(request);
    return writeBookmarks(request, "bookmark", (api) =>
      api.internal.links({ id: params.id }).put(body),
    );
  },
  {
    body: Schema.toStandardSchemaV1(UpdateBookmarkInput),
    detail: { description: "Update a bookmark (admin session)", tags: ["bookmarks"] },
  },
);
