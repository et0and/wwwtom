import {
  callAdapter,
  runAdapterRequest,
  runAdapterRequestOrElse,
  runAdapterRequestOrNull,
} from "~/data/adapter";
import type { ArenaEntry, ArenaEntryList } from "@tom/schemas/arena-content";
import type { PublicBookmark } from "@tom/schemas/bookmarks";

/** Posts index page size, shared by the route and its router preload. */
export const POSTS_PAGE_SIZE = 5;

/** The public bookmark library, already sorted pinned-first then newest. */
export type BookmarkList = {
  bookmarks: ReadonlyArray<PublicBookmark>;
  truncated: boolean;
};

export function fetchBookmarks(): Promise<BookmarkList> {
  return runAdapterRequest(() => callAdapter().bookmarks.get());
}

/** One page of the are.na master channel: title, summary, and order. */
export function fetchPosts(page: number, pageSize: number): Promise<ArenaEntryList> {
  return runAdapterRequest(() =>
    callAdapter().content.arena.posts.get({ query: { page, pageSize } }),
  );
}

/** A published post with its blocks, or null when it is not in the index. */
export function fetchPostBySlug(slug: string): Promise<ArenaEntry | null> {
  return runAdapterRequestOrNull(() => callAdapter().content.arena.posts({ slug }).get());
}

export function fetchWorks(): Promise<ArenaEntryList> {
  return runAdapterRequest(() => callAdapter().content.arena.works.get());
}

export function fetchWorkBySlug(slug: string): Promise<ArenaEntry | null> {
  return runAdapterRequestOrNull(() => callAdapter().content.arena.works({ slug }).get());
}

export function fetchChannelContents(slug: string, per: number) {
  return runAdapterRequest(() =>
    callAdapter().arena.channels({ slug }).contents.get({ query: { per } }),
  );
}

/** Channel metadata, or null when the adapter read fails (an embed degrades). */
export function fetchChannelOrNull(slug: string) {
  return runAdapterRequestOrElse(() => callAdapter().arena.channels({ slug }).get(), null);
}

/** Channel contents, or null when the adapter read fails (an embed degrades). */
export function fetchChannelContentsOrNull(slug: string, per: number) {
  return runAdapterRequestOrElse(
    () => callAdapter().arena.channels({ slug }).contents.get({ query: { per } }),
    null,
  );
}
