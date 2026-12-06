import { For, Show, createMemo, createSignal } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import type { ManagedBookmark } from "@tom/schemas/bookmarks";
import { Button } from "@tom/ui/button";
import { Input } from "@tom/ui/input";
import { Select } from "@tom/ui/select";
import { Switch } from "@tom/ui/switch";
import { Text } from "@tom/ui/text";
import { BookmarkRow } from "./BookmarkRow";
import { CreateBookmarkDialog } from "./CreateBookmarkDialog";
import { DeleteBookmarkDialog } from "./DeleteBookmarkDialog";
import { EditBookmarkDialog } from "./EditBookmarkDialog";
import {
  applyManagerView,
  managerTags,
  type ManagerSort,
  type ManagerView,
  type ManagerVisibility,
} from "./filter";
import { styles } from "./links.stylex";

type BookmarkTableProps = {
  bookmarks: ReadonlyArray<ManagedBookmark>;
  truncated: boolean;
};

const VISIBILITY_OPTIONS = [
  { label: "All visibility", value: "all" },
  { label: "Public", value: "public" },
  { label: "Private", value: "private" },
];

const SORT_OPTIONS = [
  { label: "Pinned first", value: "pinned" },
  { label: "Newest", value: "newest" },
  { label: "Most opens", value: "opens" },
];

const toVisibility = (value: string): ManagerVisibility =>
  value === "public" ? "public" : value === "private" ? "private" : "all";

const toSort = (value: string): ManagerSort =>
  value === "newest" ? "newest" : value === "opens" ? "opens" : "pinned";

const countLabel = (count: number): string => (count === 1 ? "1 bookmark" : `${count} bookmarks`);

/** The manager's controls, rows, empty states and write dialogs. */
export function BookmarkTable(props: BookmarkTableProps) {
  const [search, setSearch] = createSignal("");
  const [tag, setTag] = createSignal<string | null>(null);
  const [visibility, setVisibility] = createSignal<ManagerVisibility>("all");
  const [showArchived, setShowArchived] = createSignal(false);
  const [sort, setSort] = createSignal<ManagerSort>("pinned");
  const [isCreating, setIsCreating] = createSignal(false);
  const [editing, setEditing] = createSignal<ManagedBookmark | null>(null);
  const [deleting, setDeleting] = createSignal<ManagedBookmark | null>(null);

  const view = (): ManagerView => ({
    search: search(),
    tag: tag(),
    visibility: visibility(),
    showArchived: showArchived(),
    sort: sort(),
  });

  const rows = createMemo(() => applyManagerView(props.bookmarks, view()));
  const tags = createMemo(() => managerTags(props.bookmarks));
  const tagOptions = createMemo(() => [
    { label: "All tags", value: "" },
    ...tags().map((value) => ({ label: value, value })),
  ]);

  const clearFilters = (): void => {
    setSearch("");
    setTag(null);
    setVisibility("all");
    setShowArchived(false);
    setSort("pinned");
  };

  return (
    <div {...stylex.attrs(styles.stack)}>
      <div {...stylex.attrs(styles.header)}>
        <div {...stylex.attrs(styles.headerCount)}>
          <Text variant="heading" size="lg" as="h1">
            Bookmarks
          </Text>
          <Text variant="secondary" size="sm" as="span">
            {countLabel(props.bookmarks.length)}
          </Text>
        </div>
        <Button variant="primary" onClick={() => setIsCreating(true)}>
          New bookmark
        </Button>
      </div>

      <div {...stylex.attrs(styles.controls)}>
        <div {...stylex.attrs(styles.control)}>
          <Input
            type="search"
            label="Search bookmarks"
            placeholder="Title, description, link or tag"
            value={search()}
            onInput={(event) => setSearch(event.currentTarget.value)}
          />
        </div>
        <div {...stylex.attrs(styles.control)}>
          <Select
            aria-label="Filter by tag"
            options={tagOptions()}
            value={tag() ?? ""}
            onChange={(value) => setTag(value === "" ? null : value)}
          />
        </div>
        <div {...stylex.attrs(styles.control)}>
          <Select
            aria-label="Filter by visibility"
            options={VISIBILITY_OPTIONS}
            value={visibility()}
            onChange={(value) => setVisibility(toVisibility(value))}
          />
        </div>
        <div {...stylex.attrs(styles.control)}>
          <Select
            aria-label="Sort bookmarks"
            options={SORT_OPTIONS}
            value={sort()}
            onChange={(value) => setSort(toSort(value))}
          />
        </div>
        <div {...stylex.attrs(styles.archivedControl)}>
          <Switch
            label="Show archived"
            checked={showArchived()}
            onCheckedChange={setShowArchived}
          />
        </div>
      </div>

      <Show
        when={rows().length > 0}
        fallback={
          <div {...stylex.attrs(styles.empty)}>
            <Show
              when={props.bookmarks.length === 0}
              fallback={
                <>
                  <Text>No bookmarks match these filters.</Text>
                  <Button size="sm" variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                </>
              }
            >
              <Text variant="secondary">No bookmarks yet. Add the first one.</Text>
            </Show>
          </div>
        }
      >
        <div {...stylex.attrs(styles.list)}>
          <For each={rows()}>
            {(bookmark) => (
              <BookmarkRow bookmark={bookmark} onEdit={setEditing} onDelete={setDeleting} />
            )}
          </For>
        </div>
      </Show>

      <Show when={props.truncated}>
        <Text variant="secondary" size="sm" style={styles.truncated}>
          This list is capped at the first 1,000 bookmarks.
        </Text>
      </Show>

      <Show when={isCreating()} keyed>
        <CreateBookmarkDialog onClose={() => setIsCreating(false)} />
      </Show>
      <Show when={editing()} keyed>
        {(bookmark) => <EditBookmarkDialog bookmark={bookmark} onClose={() => setEditing(null)} />}
      </Show>
      <Show when={deleting()} keyed>
        {(bookmark) => (
          <DeleteBookmarkDialog bookmark={bookmark} onClose={() => setDeleting(null)} />
        )}
      </Show>
    </div>
  );
}
