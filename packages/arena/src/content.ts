import { Effect, Option, Schema } from "effect";
import { toSlug } from "@tom/utils/slug";
import { HttpError } from "@tom/types/errors";
import { HttpStatus } from "@tom/constants/http";
import type { PaginationAttributes } from "@tom/schemas/arena";
import {
  ArenaChannelResourceSchema,
  ArenaContentBlockSchema,
  ArenaContentsResponseSchema,
  ArenaSlug,
  type ArenaChannelResource,
  type ArenaContentBlock,
  type ArenaContentsResponse,
  type ArenaEntry,
  type ArenaEntryList,
  type ArenaEntrySummary,
  type ArenaBlockId,
} from "@tom/schemas/arena-content";

export interface ArenaContentClient {
  readonly channel: (slug: string) => {
    readonly contents: (options?: PaginationAttributes) => Effect.Effect<unknown, HttpError>;
  };
}

const DEFAULT_PER_PAGE = 10;
const MAX_PER_PAGE = 100;

const CONTENT_SORT: PaginationAttributes = { sort: "position", direction: "desc" };

const slugify = (title: string, fallback: string): ArenaSlug =>
  Schema.decodeSync(ArenaSlug)(toSlug(title) || fallback);

const normalizePage = (page: number | undefined): number => {
  const parsed = Math.trunc(page ?? 1);
  return Number.isFinite(parsed) ? Math.max(parsed, 1) : 1;
};

const normalizePer = (per: number | undefined): number => {
  const parsed = Math.trunc(per ?? DEFAULT_PER_PAGE);
  if (!Number.isFinite(parsed)) return DEFAULT_PER_PAGE;
  return Math.min(Math.max(parsed, 1), MAX_PER_PAGE);
};

const decodeContents = <J>(input: J): Effect.Effect<ArenaContentsResponse, HttpError> =>
  Schema.decodeUnknownEffect(ArenaContentsResponseSchema)(input).pipe(
    Effect.mapError(
      (cause) =>
        new HttpError({
          message: "Unexpected are.na contents response",
          status: HttpStatus.BadGateway,
          cause,
        }),
    ),
  );

const decodeEach = <A>(
  schema: Schema.Decoder<A>,
  items: ReadonlyArray<unknown>,
  warning: string,
): Effect.Effect<Array<A>, never> =>
  Effect.gen(function* () {
    const valid: Array<A> = [];
    for (const item of items) {
      const decoded = Schema.decodeUnknownOption(schema)(item);
      if (Option.isNone(decoded)) {
        yield* Effect.logWarning(warning);
        continue;
      }
      valid.push(decoded.value);
    }
    return valid;
  });

export const entryPublishedAt = (channel: ArenaChannelResource): string =>
  channel.metadata?.published_at ?? channel.connection?.connected_at ?? channel.created_at;

const readIndexEntries = (
  contents: ArenaContentsResponse,
): Effect.Effect<ArenaEntrySummary[], never> =>
  Effect.gen(function* () {
    const channels = yield* decodeEach(
      ArenaChannelResourceSchema,
      contents.data,
      "Skipping an are.na item that is not a valid channel; a master channel should hold only channels",
    );
    return channels.map((channel) => ({
      id: channel.id,
      slug: slugify(channel.title, `channel-${channel.id}`),
      arenaSlug: channel.slug,
      title: channel.title,
      summary: channel.description?.plain ?? null,
      publishedAt: entryPublishedAt(channel),
      updatedAt: channel.updated_at,
    }));
  });

const indexPage = (
  client: ArenaContentClient,
  indexSlug: string,
  page: number,
  per: number,
): Effect.Effect<{ entries: ArenaEntrySummary[]; contents: ArenaContentsResponse }, HttpError> =>
  Effect.gen(function* () {
    const response = yield* client.channel(indexSlug).contents({ ...CONTENT_SORT, page, per });
    const contents = yield* decodeContents(response);
    const entries = yield* readIndexEntries(contents);
    return { entries, contents };
  });

export interface ArenaContentPaging {
  readonly page?: number | undefined;
  readonly per?: number | undefined;
}

export const listEntries = (
  client: ArenaContentClient,
  indexSlug: string,
  paging?: ArenaContentPaging,
): Effect.Effect<ArenaEntryList, HttpError> =>
  Effect.gen(function* () {
    const page = normalizePage(paging?.page);
    const per = normalizePer(paging?.per);
    const result = yield* indexPage(client, indexSlug, page, per);
    if (result.contents.meta.total_count > 0 && result.entries.length === 0) {
      yield* Effect.logWarning(
        "Master channel reports contents but returned no channels; check channel visibility — private channels need ARENA_TOKEN",
      );
    }
    return {
      docs: result.entries,
      totalDocs: result.contents.meta.total_count,
      limit: result.contents.meta.per_page,
      page: result.contents.meta.current_page,
      totalPages: result.contents.meta.total_pages,
      hasNextPage: result.contents.meta.has_more_pages,
      hasPrevPage: result.contents.meta.current_page > 1,
    };
  });

const blockPage = (
  client: ArenaContentClient,
  channelSlug: string,
  page: number,
): Effect.Effect<
  {
    blocks: ArenaContentBlock[];
    hasMore: boolean;
    currentPage: number;
    totalPages: number;
  },
  HttpError
> =>
  Effect.gen(function* () {
    const response = yield* client
      .channel(channelSlug)
      .contents({ ...CONTENT_SORT, page, per: MAX_PER_PAGE });
    const contents = yield* decodeContents(response);
    const blocks = yield* decodeEach(
      ArenaContentBlockSchema,
      contents.data,
      "Skipping are.na block that does not match the content contract",
    );
    return {
      blocks,
      hasMore: contents.meta.has_more_pages,
      currentPage: contents.meta.current_page,
      totalPages: contents.meta.total_pages,
    };
  });

const ARENA_PAGE_CONCURRENCY = 4;

const allBlocks = (
  client: ArenaContentClient,
  channelSlug: string,
  page: number,
): Effect.Effect<ArenaContentBlock[], HttpError> =>
  Effect.gen(function* () {
    const first = yield* blockPage(client, channelSlug, page);
    if (!first.hasMore || first.totalPages <= first.currentPage) return first.blocks;
    const remainingPages = Array.from(
      { length: first.totalPages - first.currentPage },
      (_, index) => first.currentPage + index + 1,
    );
    const rest = yield* Effect.forEach(
      remainingPages,
      (nextPage) => blockPage(client, channelSlug, nextPage),
      { concurrency: ARENA_PAGE_CONCURRENCY },
    );
    return [...first.blocks, ...rest.flatMap((result) => result.blocks)];
  });

export interface ArenaFrameImage {
  readonly id: ArenaBlockId;
  readonly title: string | null;
  readonly source: string;
}

export interface ArenaFramePage {
  readonly images: ReadonlyArray<ArenaFrameImage>;
  readonly page: number;
  readonly hasMore: boolean;
}

export const listFrameImages = (
  client: ArenaContentClient,
  channelSlug: string,
  limit: number,
  page: number = 1,
  cacheBust?: string,
): Effect.Effect<ArenaFramePage, HttpError> =>
  Effect.gen(function* () {
    const response = yield* client.channel(channelSlug).contents({
      ...CONTENT_SORT,
      page: normalizePage(page),
      per: Math.min(Math.max(limit, 1), MAX_PER_PAGE),
      ...(cacheBust !== undefined && { cacheBust }),
    });
    const contents = yield* decodeContents(response);
    const blocks = yield* decodeEach(
      ArenaContentBlockSchema,
      contents.data,
      "Skipping are.na block that does not match the content contract",
    );
    const images = blocks.flatMap((block) => {
      if (!("image" in block)) return [];
      const image = block.image;
      const source = image?.medium?.src ?? image?.large?.src ?? image?.src;
      if (source === undefined) return [];
      return [{ id: block.id, title: block.title ?? null, source }];
    });
    return {
      images,
      page: contents.meta.current_page,
      hasMore: contents.meta.has_more_pages,
    };
  });

const findIndexBatches = (
  client: ArenaContentClient,
  indexSlug: string,
  entrySlug: string,
  pages: ReadonlyArray<number>,
): Effect.Effect<ArenaEntrySummary | null, HttpError> =>
  Effect.gen(function* () {
    if (pages.length === 0) return null;
    const batch = pages.slice(0, ARENA_PAGE_CONCURRENCY);
    const results = yield* Effect.forEach(
      batch,
      (nextPage) => indexPage(client, indexSlug, nextPage, MAX_PER_PAGE),
      { concurrency: ARENA_PAGE_CONCURRENCY },
    );
    const found = results
      .flatMap((result) => result.entries)
      .find((entry) => entry.slug === entrySlug);
    if (found !== undefined) return found;
    return yield* findIndexBatches(
      client,
      indexSlug,
      entrySlug,
      pages.slice(ARENA_PAGE_CONCURRENCY),
    );
  });

const findIndexEntry = (
  client: ArenaContentClient,
  indexSlug: string,
  entrySlug: string,
  page: number,
): Effect.Effect<ArenaEntrySummary | null, HttpError> =>
  Effect.gen(function* () {
    const first = yield* indexPage(client, indexSlug, page, MAX_PER_PAGE);
    const found = first.entries.find((entry) => entry.slug === entrySlug);
    if (found !== undefined) return found;
    if (!first.contents.meta.has_more_pages) return null;
    const remainingPages = Array.from(
      { length: first.contents.meta.total_pages - first.contents.meta.current_page },
      (_, index) => first.contents.meta.current_page + index + 1,
    );
    return yield* findIndexBatches(client, indexSlug, entrySlug, remainingPages);
  });

export const getEntry = (
  client: ArenaContentClient,
  indexSlug: string,
  entrySlug: string,
): Effect.Effect<ArenaEntry | null, HttpError> =>
  Effect.gen(function* () {
    const indexEntry = yield* findIndexEntry(client, indexSlug, entrySlug, 1);
    if (indexEntry === null) return null;
    const blocks = yield* allBlocks(client, indexEntry.arenaSlug, 1);
    return { ...indexEntry, blocks };
  });
