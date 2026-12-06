import { For, Show } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import type { PublicBookmark } from "@tom/schemas/bookmarks";
import { Badge } from "@tom/ui/badge";
import { Button } from "@tom/ui/button";
import { Link } from "@tom/ui/link";
import { Text } from "@tom/ui/text";
import { formatDate } from "@tom/utils/date";
import { bookmarkHost } from "./filter";
import { styles } from "./bookmarks.stylex";

type BookmarkRowProps = {
  bookmark: PublicBookmark;
  onTag: (tag: string) => void;
};

/** One bookmark: title link, host, description, tags, date, pinned badge. */
export function BookmarkRow(props: BookmarkRowProps) {
  return (
    <article {...stylex.attrs(styles.row)}>
      <div {...stylex.attrs(styles.rowBody)}>
        <div {...stylex.attrs(styles.rowHeader)}>
          <Text variant="heading" as="h2">
            <Link variant="current" class="page" href={`/b/${props.bookmark.id}`}>
              {props.bookmark.title}
            </Link>
          </Text>
          <Show when={props.bookmark.isPinned}>
            <Badge variant="secondary">Pinned</Badge>
          </Show>
          <Text variant="secondary" size="sm" as="span">
            {bookmarkHost(props.bookmark.url)}
          </Text>
        </div>
        <Show when={props.bookmark.description}>
          {(description) => <Text>{description()}</Text>}
        </Show>
        <Show when={props.bookmark.tags.length > 0}>
          <div {...stylex.attrs(styles.rowTags)}>
            <For each={props.bookmark.tags}>
              {(tag) => (
                <Button size="sm" variant="secondary" onClick={() => props.onTag(tag)}>
                  {tag}
                </Button>
              )}
            </For>
          </div>
        </Show>
      </div>
      <Text variant="secondary" size="xs" as="time" style={styles.rowDate}>
        {formatDate(props.bookmark.createdAt)}
      </Text>
    </article>
  );
}
