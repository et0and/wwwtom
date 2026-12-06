import type { PublicBookmark } from "@tom/schemas/bookmarks";

export type BookmarkFilter = {
  search: string;
  tag: string | null;
};

/** Every tag in the library, in first-seen order. */
export const bookmarkTags = (rows: ReadonlyArray<PublicBookmark>): string[] => [
  ...new Set(rows.flatMap((row) => row.tags)),
];

const matchesSearch = (row: PublicBookmark, needle: string): boolean =>
  row.title.toLowerCase().includes(needle) ||
  (row.description ?? "").toLowerCase().includes(needle) ||
  row.url.toLowerCase().includes(needle) ||
  row.tags.some((tag) => tag.includes(needle));

/**
 * Filter in the API's order: pinned first, then newest. An empty search and a
 * null tag pass every row through.
 */
export const filterBookmarks = (
  rows: ReadonlyArray<PublicBookmark>,
  { search, tag }: BookmarkFilter,
): PublicBookmark[] => {
  const needle = search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (tag === null || row.tags.includes(tag)) && (needle === "" || matchesSearch(row, needle)),
  );
};

/** A URL's hostname without the `www.` prefix. Non-URLs return as given. */
export const bookmarkHost = (url: string): string => {
  if (!URL.canParse(url)) return url;
  return new URL(url).hostname.replace(/^www\./, "");
};
