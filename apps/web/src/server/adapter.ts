import {
  callAdapter,
  runAdapterRequest,
  runAdapterRequestOrElse,
  runAdapterRequestOrNull,
} from "~/data/adapter";
import type { ArenaEntry, ArenaEntryList } from "@tom/schemas/arena-content";

export const POSTS_PAGE_SIZE = 5;

export function fetchPosts(page: number, pageSize: number): Promise<ArenaEntryList> {
  return runAdapterRequest(() =>
    callAdapter().content.arena.posts.get({ query: { page, pageSize } }),
  );
}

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

export function fetchChannelOrNull(slug: string) {
  return runAdapterRequestOrElse(() => callAdapter().arena.channels({ slug }).get(), null);
}

export function fetchChannelContentsOrNull(slug: string, per: number) {
  return runAdapterRequestOrElse(
    () => callAdapter().arena.channels({ slug }).contents.get({ query: { per } }),
    null,
  );
}
