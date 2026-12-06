import type { ManagedBookmark } from "@tom/schemas/bookmarks";

export type ManagerVisibility = "all" | "public" | "private";
export type ManagerSort = "pinned" | "newest" | "opens";

export type ManagerView = {
  search: string;
  tag: string | null;
  visibility: ManagerVisibility;
  showArchived: boolean;
  sort: ManagerSort;
};

/** Every tag in the library, in first-seen order. */
export const managerTags = (rows: ReadonlyArray<ManagedBookmark>): string[] => [
  ...new Set(rows.flatMap((row) => row.tags)),
];

/** Split a comma-separated tag field, dropping blank entries. */
export const parseTagInput = (value: string): string[] =>
  value
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);

const matchesSearch = (row: ManagedBookmark, needle: string): boolean =>
  row.title.toLowerCase().includes(needle) ||
  (row.description ?? "").toLowerCase().includes(needle) ||
  row.url.toLowerCase().includes(needle) ||
  row.tags.some((tag) => tag.includes(needle));

const matchesVisibility = (row: ManagedBookmark, visibility: ManagerVisibility): boolean =>
  visibility === "all" || (visibility === "public" ? row.isPublic : !row.isPublic);

const compare = {
  pinned: (a: ManagedBookmark, b: ManagedBookmark): number =>
    Number(b.isPinned) - Number(a.isPinned) || b.createdAt.localeCompare(a.createdAt),
  newest: (a: ManagedBookmark, b: ManagedBookmark): number =>
    b.createdAt.localeCompare(a.createdAt),
  opens: (a: ManagedBookmark, b: ManagedBookmark): number => b.opens - a.opens,
} as const;

/**
 * Filter and order the managed rows for the table. Archived rows stay hidden
 * unless asked for, and every sort is stable so ties keep the API's order.
 */
export const applyManagerView = (
  rows: ReadonlyArray<ManagedBookmark>,
  view: ManagerView,
): ManagedBookmark[] => {
  const needle = view.search.trim().toLowerCase();
  return rows
    .filter(
      (row) =>
        (view.showArchived || row.archivedAt === null) &&
        matchesVisibility(row, view.visibility) &&
        (view.tag === null || row.tags.includes(view.tag)) &&
        (needle === "" || matchesSearch(row, needle)),
    )
    .sort(compare[view.sort]);
};
