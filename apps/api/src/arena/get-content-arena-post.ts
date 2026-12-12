import { Elysia } from "elysia";
import { ARENA_POSTS_CHANNEL_SLUG } from "@tom/constants/arena";
import { setPublicContentCache } from "@tom/utils/cache";
import { arenaSlugParamsSchema, getArenaContent } from "./shared";

export const contentPostRoute = new Elysia().get(
  "/internal/content/arena/posts/:slug",
  async ({ params, request, set }) => {
    const entry = await getArenaContent(request, ARENA_POSTS_CHANNEL_SLUG, params.slug, "Post");
    setPublicContentCache(request, set);
    return entry;
  },
  {
    params: arenaSlugParamsSchema,
    detail: { description: "Get a post from are.na", tags: ["arena-content"] },
  },
);
