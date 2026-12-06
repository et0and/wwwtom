import { httpHeader } from "@solidjs/web";
import { Errored, Loading, Show } from "solid-js";
import { useQuery } from "@tanstack/solid-query";
import { PUBLIC_PAGE_CACHE_CONTROL, PUBLIC_PAGE_CDN_CACHE_CONTROL } from "@tom/constants/cache";
import { PageLayout } from "@tom/ui/PageLayout";
import { Loader } from "@tom/ui/loader";
import { Text } from "@tom/ui/text";
import { errorMessage } from "@tom/utils/http";
import { fetchBookmarks } from "~/server/adapter";
import { BookmarksPage } from "../bookmarks/BookmarksPage";
import { bannerTitleStyles } from "../chrome/layout.stylex";

const DESCRIPTION = "A collection of links I have saved, with notes and tags.";

export default function BookmarksHome() {
  httpHeader("Cache-Control", PUBLIC_PAGE_CACHE_CONTROL);
  httpHeader("CDN-Cache-Control", PUBLIC_PAGE_CDN_CACHE_CONTROL);

  const bookmarksQuery = useQuery(() => ({
    queryKey: ["bookmarks"],
    queryFn: fetchBookmarks,
    // Hold the SSR stream until the library resolves, so a direct load paints
    // with rows instead of a blank spinner.
    deferStream: true,
  }));

  return (
    <PageLayout
      title="Bookmarks"
      description={DESCRIPTION}
      canonical="https://tom.so/bookmarks"
      jsonLd={{
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Bookmarks",
        description: DESCRIPTION,
        url: "https://tom.so/bookmarks",
      }}
    >
      <Text variant="heading" size="lg" as="h1">
        Bookmarks
      </Text>
      <div>
        <Text>{DESCRIPTION}</Text>
      </div>
      <div>
        <Loading fallback={<Loader />}>
          <Errored
            fallback={(error) => (
              <div class="banner" role="alert">
                <Text style={bannerTitleStyles.bannerTitle}>Error loading bookmarks</Text>
                <Text>{errorMessage(error(), "Load failed")}</Text>
              </div>
            )}
          >
            {/* keyed: a preloaded page swap replaces the data object without
                toggling truthiness, which a non-keyed Show would not re-render. */}
            <Show when={bookmarksQuery.data} keyed>
              {(bookmarksPage) => (
                <BookmarksPage
                  bookmarks={bookmarksPage.bookmarks}
                  truncated={bookmarksPage.truncated}
                />
              )}
            </Show>
          </Errored>
        </Loading>
      </div>
    </PageLayout>
  );
}
