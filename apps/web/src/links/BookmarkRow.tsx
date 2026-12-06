import { For, Show } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { useMutation } from "@tanstack/solid-query";
import type { ManagedBookmark } from "@tom/schemas/bookmarks";
import { Badge } from "@tom/ui/badge";
import { Banner } from "@tom/ui/banner";
import { Button } from "@tom/ui/button";
import { Link } from "@tom/ui/link";
import { Text } from "@tom/ui/text";
import { formatDate } from "@tom/utils/date";
import { errorMessage } from "@tom/utils/http";
import { bookmarkHost } from "~/bookmarks/filter";
import { invalidateBookmarkViews, updateBookmark } from "./api";
import { styles } from "./links.stylex";

type BookmarkRowProps = {
  bookmark: ManagedBookmark;
  onEdit: (bookmark: ManagedBookmark) => void;
  onDelete: (bookmark: ManagedBookmark) => void;
};

const opensLabel = (opens: number): string => `${opens} ${opens === 1 ? "open" : "opens"}`;

/** One managed bookmark: target, badges, tags, counts and its actions. */
export function BookmarkRow(props: BookmarkRowProps) {
  const isArchived = (): boolean => props.bookmark.archivedAt !== null;

  const archiveMutation = useMutation(() => ({
    mutationFn: () =>
      updateBookmark(props.bookmark.id, {
        url: props.bookmark.url,
        title: props.bookmark.title,
        description: props.bookmark.description,
        tags: [...props.bookmark.tags],
        isPublic: props.bookmark.isPublic,
        isPinned: props.bookmark.isPinned,
        archived: !isArchived(),
      }),
    onSuccess: () => invalidateBookmarkViews(),
  }));

  return (
    <article {...stylex.attrs(styles.row)}>
      <div {...stylex.attrs(styles.rowBody)}>
        <div {...stylex.attrs(styles.rowHeader)}>
          <Text variant="heading" as="h2">
            <Link variant="plain" href={props.bookmark.url} target="_blank">
              {props.bookmark.title}
            </Link>
          </Text>
          <Badge variant={props.bookmark.isPublic ? "success" : "secondary"}>
            {props.bookmark.isPublic ? "Public" : "Private"}
          </Badge>
          <Show when={props.bookmark.isPinned}>
            <Badge variant="secondary">Pinned</Badge>
          </Show>
          <Show when={isArchived()}>
            <Badge variant="warning">Archived</Badge>
          </Show>
        </div>
        <Text variant="secondary" size="sm" as="span">
          {bookmarkHost(props.bookmark.url)}
        </Text>
        <Show when={props.bookmark.description}>
          {(description) => <Text>{description()}</Text>}
        </Show>
        <div {...stylex.attrs(styles.rowMeta)}>
          <Text variant="secondary" size="sm" as="span">
            {opensLabel(props.bookmark.opens)}
          </Text>
          <Text variant="secondary" size="sm" as="span">
            Updated {formatDate(props.bookmark.updatedAt)}
          </Text>
        </div>
        <Show when={props.bookmark.tags.length > 0}>
          <div {...stylex.attrs(styles.rowTags)}>
            <For each={props.bookmark.tags}>
              {(tag) => <Badge variant="secondary">{tag}</Badge>}
            </For>
          </div>
        </Show>
        <Show when={archiveMutation.error}>
          {(error) => (
            <Banner
              variant="error"
              size="sm"
              title={
                isArchived() ? "Could not restore the bookmark" : "Could not archive the bookmark"
              }
              description={errorMessage(error())}
            />
          )}
        </Show>
      </div>
      <div {...stylex.attrs(styles.rowActions)}>
        <Button size="sm" variant="secondary" onClick={() => props.onEdit(props.bookmark)}>
          Edit
        </Button>
        <Button
          size="sm"
          variant="secondary"
          loading={archiveMutation.isPending}
          disabled={archiveMutation.isPending}
          onClick={() => archiveMutation.mutate()}
        >
          {isArchived() ? "Restore" : "Archive"}
        </Button>
        <Button size="sm" variant="destructive" onClick={() => props.onDelete(props.bookmark)}>
          Delete
        </Button>
      </div>
    </article>
  );
}
