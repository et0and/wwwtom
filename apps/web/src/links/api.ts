import type {
  BookmarkPreview,
  CreateBookmarkInput,
  ManagedBookmark,
  UpdateBookmarkInput,
} from "@tom/schemas/bookmarks";
import { callAdapter, runAdapterCall } from "~/data/adapter";
import { queryClient } from "~/data/query-client";

export const MANAGED_BOOKMARKS_QUERY_KEY = ["bookmarks-managed"] as const;

/** The public library's query key; a write changes both lists. */
const PUBLIC_BOOKMARKS_QUERY_KEY = ["bookmarks"] as const;

export type ManagedBookmarkList = {
  bookmarks: ReadonlyArray<ManagedBookmark>;
  truncated: boolean;
};

export const loadManagedBookmarks = (): Promise<ManagedBookmarkList> =>
  runAdapterCall(() => callAdapter().links.get());

export const createBookmark = (input: CreateBookmarkInput): Promise<ManagedBookmark> =>
  runAdapterCall(() => callAdapter().links.post(input));

export const updateBookmark = (id: string, input: UpdateBookmarkInput): Promise<ManagedBookmark> =>
  runAdapterCall(() => callAdapter().links({ id }).put(input));

export const deleteBookmark = (id: string): Promise<{ id: string }> =>
  runAdapterCall(() => callAdapter().links({ id }).delete());

export const previewBookmark = (url: string): Promise<BookmarkPreview> =>
  runAdapterCall(() => callAdapter().links.preview.post({ url }));

/** Refetch both views after a write, so the public page drops a change too. */
export const invalidateBookmarkViews = (): Promise<void> =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: MANAGED_BOOKMARKS_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: PUBLIC_BOOKMARKS_QUERY_KEY }),
  ]).then(() => undefined);
