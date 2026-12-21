import * as stylex from "@stylexjs/stylex";
import { httpHeader } from "@solidjs/web";
import { useLocation } from "@solidjs/router";
import { useQuery } from "@tanstack/solid-query";
import { POSTS_PAGE_SIZE, fetchPosts } from "~/server/adapter";
import { PUBLIC_PAGE_CACHE_CONTROL, PUBLIC_PAGE_CDN_CACHE_CONTROL } from "@tom/constants/cache";
import { PageLayout } from "@tom/ui/PageLayout";
import { layout } from "@tom/ui/primitives.stylex";
import { Text } from "@tom/ui/text";
import { Errored, Loading, Show, For } from "solid-js";
import { Link } from "@tom/ui/link";
import { Loader } from "@tom/ui/loader";
import { formatDate } from "@tom/utils/date";
import { parsePageNumber } from "@tom/utils/page";
import { errorMessage } from "@tom/utils/http";
import { bannerTitleStyles } from "../../chrome/layout.stylex";

const styles = stylex.create({
  pagination: { display: "flex", justifyContent: "space-between" },
});

export default function PostsHome() {
  httpHeader("Cache-Control", PUBLIC_PAGE_CACHE_CONTROL);
  httpHeader("CDN-Cache-Control", PUBLIC_PAGE_CDN_CACHE_CONTROL);

  const location = useLocation();
  const currentPage = () => parsePageNumber(location.query.page);

  const postsQuery = useQuery(() => ({
    queryKey: ["posts", currentPage()],
    queryFn: () => fetchPosts(currentPage(), POSTS_PAGE_SIZE),
    deferStream: true,
  }));

  return (
    <PageLayout
      title="Writing"
      description="Some of my writing"
      canonical="https://tom.so/posts"
      jsonLd={{
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Writing",
        description: "Some of my writing",
        url: "https://tom.so/posts",
      }}
    >
      <Text variant="heading" size="lg" as="h1">
        Writing
      </Text>
      <div>
        <Text>Some of my writing.</Text>
      </div>
      <div>
        <Loading fallback={<Loader />}>
          <Errored
            fallback={(error) => (
              <div class="banner" role="alert">
                <Text style={bannerTitleStyles.bannerTitle}>Error loading posts</Text>
                <Text>{errorMessage(error(), "Load failed")}</Text>
              </div>
            )}
          >
            <Show when={postsQuery.data} keyed>
              {(postsPage) => (
                <>
                  <Show
                    when={postsPage.docs.length > 0}
                    fallback={<Text variant="secondary">No posts found.</Text>}
                  >
                    <For each={postsPage.docs}>
                      {(post) => (
                        <Link
                          variant="current"
                          class="page"
                          style={layout.block}
                          preload={true}
                          href={`/posts/${post.slug}`}
                        >
                          <div>
                            <Text variant="heading" as="h2">
                              {post.title}
                            </Text>
                            <Text variant="secondary" size="sm" as="time">
                              {formatDate(post.publishedAt)}
                            </Text>
                            <Text>{post.summary ?? ""}</Text>
                          </div>
                        </Link>
                      )}
                    </For>
                  </Show>
                  <div {...stylex.attrs(styles.pagination)}>
                    <Show when={postsPage.page > 1}>
                      <Link
                        variant="current"
                        preload={true}
                        href={`/posts?page=${postsPage.page - 1}`}
                      >
                        Previous
                      </Link>
                    </Show>
                    <Show when={postsPage.page < postsPage.totalPages}>
                      <Link variant="current" href={`/posts?page=${postsPage.page + 1}`}>
                        Next
                      </Link>
                    </Show>
                  </div>
                </>
              )}
            </Show>
          </Errored>
        </Loading>
      </div>
    </PageLayout>
  );
}
