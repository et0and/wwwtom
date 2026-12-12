import { Elysia } from "elysia";
import { setPublicContentCache } from "@tom/utils/cache";
import { arenaFeed, feedQuerySchema } from "./shared";

export const contentFeedRoute = new Elysia().get(
  "/internal/content/arena/feed",
  async ({ query, request, set }) => {
    const feed = await arenaFeed(request, query.limit ?? 20);
    setPublicContentCache(request, set);
    return feed;
  },
  {
    query: feedQuerySchema,
    detail: { description: "Recent are.na posts for feeds", tags: ["arena-content"] },
  },
);
