import { createRouter, intentPreload } from "@solidjs/router";
import { getQueryClient } from "~/data/query-client";
import { parsePageNumber } from "@tom/utils/page";
import {
  POSTS_PAGE_SIZE,
  fetchBookmarks,
  fetchPostBySlug,
  fetchPosts,
  fetchWorkBySlug,
  fetchWorks,
} from "~/server/adapter";
import NotFound from "~/routes/[...404]";
import About from "~/routes/about";
import Accessibility from "~/routes/accessibility";
import BookmarksHome from "~/routes/bookmarks";
import FrameControl from "~/routes/frame";
import Guestbook, { fetchEntries } from "~/routes/guestbook";
import Home from "~/routes/index";
import LinkPage from "~/routes/link";
import PostPage from "~/routes/posts/[slug]";
import PostsHome from "~/routes/posts/index";
import WorkPage from "~/routes/work/[slug]";
import WorkHome from "~/routes/work/index";
import Garden from "~/routes/work/wwwork/garden";
import Kawara from "~/routes/work/wwwork/kawara";
import Hold from "~/routes/work/wwwork/hold";
import Worktable from "~/routes/worktable";

const ignoredPrefetchError = (): void => {
  // A failed prefetch surfaces through the query's error state — don't let
  // the rejection fail the SSR request.
};
/** The app's route table (replaces SolidStart FileRoutes). Static paths are
 * declared before sibling dynamic paths so the matcher prefers them. */
export const Router = createRouter({
  routes: [
    { path: "/", component: Home },
    { path: "/about", component: About },
    { path: "/accessibility", component: Accessibility },
    { path: "/frame", component: FrameControl },
    { path: "/link", component: LinkPage },
    {
      path: "/guestbook",
      component: Guestbook,
      preload: () =>
        getQueryClient()
          .prefetchQuery({ queryKey: ["guestbook-entries"], queryFn: fetchEntries })
          .catch(ignoredPrefetchError),
    },
    {
      path: "/bookmarks",
      component: BookmarksHome,
      preload: () =>
        getQueryClient()
          .prefetchQuery({ queryKey: ["bookmarks"], queryFn: fetchBookmarks })
          .catch(ignoredPrefetchError),
    },
    {
      path: "/posts",
      component: PostsHome,
      preload: ({ location }) => {
        const page = parsePageNumber(location.query.page);
        return getQueryClient()
          .prefetchQuery({
            queryKey: ["posts", page],
            queryFn: () => fetchPosts(page, POSTS_PAGE_SIZE),
          })
          .catch(ignoredPrefetchError);
      },
    },
    {
      path: "/posts/:slug",
      component: PostPage,
      preload: ({ params }) => {
        const slug = params.slug;
        if (!slug) return undefined;
        return getQueryClient()
          .prefetchQuery({
            queryKey: ["post", slug],
            queryFn: () => fetchPostBySlug(slug),
          })
          .catch(ignoredPrefetchError);
      },
    },
    {
      path: "/work",
      component: WorkHome,
      preload: () =>
        getQueryClient()
          .prefetchQuery({ queryKey: ["works"], queryFn: () => fetchWorks() })
          .catch(ignoredPrefetchError),
    },
    {
      path: "/work/:slug",
      component: WorkPage,
      preload: ({ params }) => {
        const slug = params.slug;
        if (!slug) return undefined;
        return getQueryClient()
          .prefetchQuery({
            queryKey: ["work", slug],
            queryFn: () => fetchWorkBySlug(slug),
          })
          .catch(ignoredPrefetchError);
      },
    },
    { path: "/work/wwwork/garden", component: Garden },
    { path: "/work/wwwork/hold", component: Hold },
    { path: "/work/wwwork/kawara", component: Kawara },
    { path: "/worktable", component: Worktable },
    { path: "*404", component: NotFound },
  ],
  // Router 2 only preloads a link's route `preload` through a strategy;
  // without one, `preload={true}` anchors do nothing.
  preloadLinks: intentPreload(),
});
