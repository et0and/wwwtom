import * as stylex from "@stylexjs/stylex";
import { Errored, Loading, Match, Show, Switch, createSignal } from "solid-js";
import { createRouter, intentPreload, useParams } from "@solidjs/router";
import { QueryClientProvider, useQuery } from "@tanstack/solid-query";
import { httpStatus, isServer } from "@solidjs/web";
import { Effect } from "effect";
import type { CmsPostSummary } from "@tom/schemas/cms";
import { HttpStatus } from "@tom/constants/http";
import { Metadata } from "@tom/ui/Meta";
import { ViewTransitions } from "@tom/ui/ViewTransitions";
import { Banner } from "@tom/ui/banner";
import { Breadcrumbs } from "@tom/ui/breadcrumbs";
import { Loader } from "@tom/ui/loader";
import { Pagination } from "@tom/ui/pagination";
import { layout } from "@tom/ui/primitives.stylex";
import { formatDate } from "@tom/utils/date";
import { errorMessage } from "@tom/utils/http";
import { getAdapterBaseUrl } from "./posts/api";
import { getQueryClient } from "./data/query-client";
import { PAGES_CATEGORY, fetchAbout, fetchCategories, fetchPost, fetchPosts } from "./posts/posts";
import { Nav } from "./chrome/Nav";
import { CategoryFilter } from "./posts/CategoryFilter";
import { PostList } from "./posts/PostList";
import "./app.css";

const styles = stylex.create({ paginationSpacing: { marginTop: "1rem" } });

const SOPHIE_DESCRIPTION = "Sophie — writing";

const SOPHIE_BRAND = {
  suffix: "Sophie",
  ogBase: getAdapterBaseUrl(),
  template: "sophie",
};

const About = () => {
  const aboutQuery = useQuery(() => ({
    queryKey: ["sophie-about"],
    queryFn: fetchAbout,
  }));

  return (
    <main>
      <Metadata
        title="About"
        metaType="description"
        metaContent={SOPHIE_DESCRIPTION}
        brand={SOPHIE_BRAND}
      />
      <div class="sophie-crumbs">
        <Breadcrumbs size="sm" items={[{ label: "Home", href: "/" }, { label: "About" }]} />
      </div>
      <h1 class="sophie-title">About</h1>
      <Loading
        fallback={
          <p {...stylex.attrs(layout.flexRowCentered, layout.gap2)}>
            <Loader size="sm" /> Loading…
          </p>
        }
      >
        <Errored
          fallback={(error) => (
            <Banner variant="error" description={errorMessage(error(), "Load failed")} />
          )}
        >
          <Show when={aboutQuery.data} fallback={<p>Nothing here yet.</p>} keyed>
            {(post) => <div class="sophie-body" innerHTML={post.html} />}
          </Show>
        </Errored>
      </Loading>
    </main>
  );
};

const Posts = () => {
  const [activeCategory, setActiveCategory] = createSignal<string | null>(null);
  const [page, setPage] = createSignal(1);

  const postsQuery = useQuery(() => ({
    queryKey: ["sophie-posts", page(), activeCategory()],
    queryFn: () => fetchPosts(page(), activeCategory()),
  }));
  const catsQuery = useQuery(() => ({
    queryKey: ["sophie-categories"],
    queryFn: fetchCategories,
  }));

  const visible = (): ReadonlyArray<CmsPostSummary> => postsQuery.data?.docs ?? [];
  const totalPages = (): number => postsQuery.data?.totalPages ?? 1;

  return (
    <main>
      <Metadata
        title="Writing"
        metaType="description"
        metaContent={SOPHIE_DESCRIPTION}
        brand={SOPHIE_BRAND}
      />
      <Loading
        fallback={
          <p {...stylex.attrs(layout.flexRowCentered, layout.gap2)}>
            <Loader size="sm" /> Loading…
          </p>
        }
      >
        <Errored
          fallback={(error) => (
            <Banner variant="error" description={errorMessage(error(), "Load failed")} />
          )}
        >
          <CategoryFilter
            categories={(catsQuery.data ?? []).filter(
              (category) => category.slug !== PAGES_CATEGORY,
            )}
            active={activeCategory()}
            onSelect={(slug) => {
              setActiveCategory(slug);
              setPage(1);
            }}
          />
          <PostList posts={visible()} />
          <Show when={totalPages() > 1}>
            <Pagination
              style={styles.paginationSpacing}
              page={page()}
              pageCount={totalPages()}
              onChange={(next) => setPage(next)}
            />
          </Show>
        </Errored>
      </Loading>
    </main>
  );
};

const PostDetail = () => {
  const params = useParams();

  const postQuery = useQuery(() => ({
    queryKey: ["sophie-post", params.slug],
    queryFn: () => {
      const slug = params.slug;
      if (!slug) return Promise.resolve(null);
      return fetchPost(slug);
    },
    deferStream: true,
    gcTime: 1000 * 60,
  }));

  return (
    <main>
      <Errored
        fallback={(error) => (
          <Banner variant="error" description={errorMessage(error(), "Load failed")} />
        )}
      >
        <Switch
          fallback={
            <article>
              <h1 class="sophie-title">Missing</h1>
              <p>No post lives here.</p>
              <p>
                <a href="/">Posts</a>
              </p>
            </article>
          }
        >
          <Match when={postQuery.isPending}>
            <p {...stylex.attrs(layout.flexRowCentered, layout.gap2)}>
              <Loader size="sm" /> Loading…
            </p>
          </Match>
          <Match when={postQuery.data} keyed>
            {(found) => (
              <article>
                <Metadata
                  title={found.title}
                  metaType="description"
                  metaContent={found.summary ?? SOPHIE_DESCRIPTION}
                  brand={SOPHIE_BRAND}
                  date={formatDate(found.publishedAt)}
                />
                <div class="sophie-crumbs">
                  <Breadcrumbs
                    size="sm"
                    items={[{ label: "Posts", href: "/" }, { label: found.title }]}
                  />
                </div>
                <div class="sophie-body" innerHTML={found.html} />
              </article>
            )}
          </Match>
        </Switch>
      </Errored>
    </main>
  );
};

const NotFound = () => {
  if (isServer) void Effect.runFork(Effect.logInfo("Page not found", HttpStatus.NotFound));
  httpStatus(HttpStatus.NotFound);
  return (
    <main>
      <Metadata
        title="Missing"
        metaType="description"
        metaContent={SOPHIE_DESCRIPTION}
        brand={SOPHIE_BRAND}
      />
      <h1 class="sophie-title">Missing</h1>
      <p>No page lives here.</p>
      <p>
        <a href="/about">About</a>
      </p>
    </main>
  );
};

const ignoredPrefetchError = (): void => {};
export const Router = createRouter({
  routes: [
    {
      path: "/",
      component: Posts,
      preload: () => {
        void getQueryClient()
          .prefetchQuery({
            queryKey: ["sophie-posts", 1, null],
            queryFn: () => fetchPosts(1, null),
          })
          .catch(ignoredPrefetchError);
        void getQueryClient()
          .prefetchQuery({ queryKey: ["sophie-categories"], queryFn: fetchCategories })
          .catch(ignoredPrefetchError);
      },
    },
    {
      path: "/about",
      component: About,
      preload: () => {
        void getQueryClient()
          .prefetchQuery({ queryKey: ["sophie-about"], queryFn: fetchAbout })
          .catch(ignoredPrefetchError);
      },
    },
    { path: "/posts", component: Posts },
    {
      path: "/posts/:slug",
      component: PostDetail,
      preload: ({ params }) => {
        const slug = params.slug;
        if (slug) {
          void getQueryClient()
            .prefetchQuery({
              queryKey: ["sophie-post", slug],
              queryFn: () => fetchPost(slug),
            })
            .catch(ignoredPrefetchError);
        }
      },
    },
    { path: "*404", component: NotFound },
  ],
  preloadLinks: intentPreload(),
});

export const App = () => {
  const client = getQueryClient();

  return (
    <QueryClientProvider client={client}>
      <div class="sophie-shell">
        <Nav />
        <Router>
          {(props) => (
            <ViewTransitions>
              <div class="sophie-main">{props.children}</div>
            </ViewTransitions>
          )}
        </Router>
        <footer class="sophie-footer">
          <p>All rights reserved</p>
        </footer>
      </div>
    </QueryClientProvider>
  );
};
