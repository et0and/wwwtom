import { Elysia } from "elysia";
import { proxyBookmarkRedirect, requireBookmarksTenant } from "./shared";

export const resolveBookmarkRoute = new Elysia().get(
  "/b/:id",
  async ({ params, request }) => {
    requireBookmarksTenant(request);
    return proxyBookmarkRedirect(request, params.id);
  },
  { detail: { description: "Count the open and redirect to a bookmark", tags: ["bookmarks"] } },
);
