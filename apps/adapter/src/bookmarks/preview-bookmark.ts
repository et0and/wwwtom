import { Elysia } from "elysia";
import { Schema } from "effect";
import { requireBookmarksTenant, writeBookmarks } from "./shared";

const PreviewInputSchema = Schema.Struct({ url: Schema.String });

export const previewBookmarkRoute = new Elysia().post(
  "/links/preview",
  async ({ body, request }) => {
    requireBookmarksTenant(request);
    return writeBookmarks(request, "preview", (api) => api.internal.links.preview.post(body));
  },
  {
    body: Schema.toStandardSchemaV1(PreviewInputSchema),
    detail: {
      description: "Fetch a page title and description (admin session)",
      tags: ["bookmarks"],
    },
  },
);
