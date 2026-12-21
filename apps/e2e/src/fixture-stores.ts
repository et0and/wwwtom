import { Schema } from "effect";
import { CmsPostSchema, CmsWorkSchema } from "@tom/schemas/cms";
import { GuestbookEntrySchema } from "@tom/schemas/guestbook";
import { ArenaChannelResourceSchema, ArenaContentBlockSchema } from "@tom/schemas/arena-content";
import type { GuestbookEntryJson } from "@tom/types/db";
import cmsPosts from "../../simulator/fixtures/cms-posts.json" with { type: "json" };
import cmsWorks from "../../simulator/fixtures/cms-works.json" with { type: "json" };
import guestbookEntries from "../../simulator/fixtures/guestbook-entries.json" with { type: "json" };
import arena from "../../simulator/fixtures/arena.json" with { type: "json" };
import arenaContent from "../../simulator/fixtures/arena-content.json" with { type: "json" };

export const fixtureCmsPosts = Schema.decodeUnknownSync(Schema.Array(CmsPostSchema))(cmsPosts);
export const fixtureCmsWorks = Schema.decodeUnknownSync(Schema.Array(CmsWorkSchema))(cmsWorks);

export const fixtureGuestbookEntries: ReadonlyArray<GuestbookEntryJson> = Schema.decodeSync(
  Schema.Array(GuestbookEntrySchema),
)(guestbookEntries);

const decodeEntries = (
  entries: ReadonlyArray<{ channel: unknown; blocks: ReadonlyArray<unknown> }>,
) =>
  entries.map((entry) => ({
    channel: Schema.decodeUnknownSync(ArenaChannelResourceSchema)(entry.channel),
    blocks: Schema.decodeUnknownSync(Schema.Array(ArenaContentBlockSchema))(entry.blocks),
  }));

const arenaPosts = decodeEntries(arenaContent.posts);
const arenaWorks = decodeEntries(arenaContent.works);
const arenaChannels = decodeEntries(arenaContent.channels);

export const fixturePosts = arenaPosts.map((entry) => entry.channel);
export const fixtureWorks = arenaWorks.map((entry) => entry.channel);

export const nestedChannel = arenaChannels[0].channel;
export const nestedChannelBlocks = arenaChannels[0].blocks;

export const newestPost = arenaPosts[0].channel;
export const newestPostBlocks = arenaPosts[0].blocks;

export const oldestPost = arenaPosts[arenaPosts.length - 1].channel;

export const POSTS_PAGE_SIZE = 5;

export const worktableChannel = arena.worktable.channel;
export const worktableTextBlock = arena.worktable.textBlock;
export const worktableImageBlock = arena.worktable.imageBlock;

export const GUESTBOOK_HANDLE_PLACEHOLDER = "user@mastodon.social";
