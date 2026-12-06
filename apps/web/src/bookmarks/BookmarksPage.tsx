import { createMemo, createSignal, For, Show } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import type { PublicBookmark } from "@tom/schemas/bookmarks";
import { Button } from "@tom/ui/button";
import { Input } from "@tom/ui/input";
import { Text } from "@tom/ui/text";
import { BookmarkRow } from "./BookmarkRow";
import { TagFilter } from "./TagFilter";
import { bookmarkTags, filterBookmarks } from "./filter";
import { styles } from "./bookmarks.stylex";

type BookmarksPageProps = {
  bookmarks: ReadonlyArray<PublicBookmark>;
  truncated: boolean;
};

/** The library, with a search box and tag chips over the fetched rows. */
export function BookmarksPage(props: BookmarksPageProps) {
  const [search, setSearch] = createSignal("");
  const [tag, setTag] = createSignal<string | null>(null);

  const filtered = createMemo(() =>
    filterBookmarks(props.bookmarks, { search: search(), tag: tag() }),
  );

  const clearFilters = () => {
    setSearch("");
    setTag(null);
  };

  return (
    <div {...stylex.attrs(styles.library)}>
      <div {...stylex.attrs(styles.controls)}>
        <Input
          type="search"
          label="Search bookmarks"
          placeholder="Title, description, link or tag"
          value={search()}
          onInput={(event) => setSearch(event.currentTarget.value)}
          style={styles.search}
        />
        <TagFilter tags={bookmarkTags(props.bookmarks)} selected={tag()} onSelect={setTag} />
      </div>
      <Show
        when={filtered().length > 0}
        fallback={
          <div {...stylex.attrs(styles.empty)}>
            <Show
              when={props.bookmarks.length === 0}
              fallback={
                <>
                  <Text>No bookmarks match your search.</Text>
                  <Button size="sm" variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                </>
              }
            >
              <Text variant="secondary">No bookmarks yet. Check back soon.</Text>
            </Show>
          </div>
        }
      >
        <div {...stylex.attrs(styles.list)}>
          <For each={filtered()}>
            {(bookmark) => <BookmarkRow bookmark={bookmark} onTag={setTag} />}
          </For>
        </div>
      </Show>
      <Show when={props.truncated}>
        <Text variant="secondary" size="sm" style={styles.truncated}>
          This list is capped at the first 1,000 bookmarks.
        </Text>
      </Show>
    </div>
  );
}
