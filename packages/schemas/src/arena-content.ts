import { Schema } from "effect";
import { ListResponseSchema } from "./list";

export const ArenaChannelId = Schema.Finite.pipe(Schema.brand("ArenaChannelId"));
export type ArenaChannelId = typeof ArenaChannelId.Type;

export const ArenaBlockId = Schema.Finite.pipe(Schema.brand("ArenaBlockId"));
export type ArenaBlockId = typeof ArenaBlockId.Type;

export const ArenaSlug = Schema.NonEmptyString.pipe(Schema.brand("ArenaSlug"));
export type ArenaSlug = typeof ArenaSlug.Type;

export const ArenaMarkdownSchema = Schema.Struct({
  markdown: Schema.String,
  html: Schema.String,
  plain: Schema.String,
});
export type ArenaMarkdown = typeof ArenaMarkdownSchema.Type;

export const ArenaImageVersionSchema = Schema.Struct({
  src: Schema.String,
  src_2x: Schema.optional(Schema.String),
  width: Schema.optional(Schema.NullOr(Schema.Finite)),
  height: Schema.optional(Schema.NullOr(Schema.Finite)),
});
export type ArenaImageVersion = typeof ArenaImageVersionSchema.Type;

export const ArenaImageSchema = Schema.Struct({
  src: Schema.optional(Schema.String),
  alt_text: Schema.optional(Schema.NullOr(Schema.String)),
  medium: Schema.optional(ArenaImageVersionSchema),
  large: Schema.optional(ArenaImageVersionSchema),
});
export type ArenaImage = typeof ArenaImageSchema.Type;

export const ArenaSourceSchema = Schema.Struct({
  url: Schema.String,
  title: Schema.optional(Schema.NullOr(Schema.String)),
});
export type ArenaSource = typeof ArenaSourceSchema.Type;

export const ArenaAttachmentSchema = Schema.Struct({
  url: Schema.String,
  filename: Schema.optional(Schema.NullOr(Schema.String)),
  content_type: Schema.optional(Schema.NullOr(Schema.String)),
});
export type ArenaAttachment = typeof ArenaAttachmentSchema.Type;

export const ArenaEmbedSchema = Schema.Struct({
  url: Schema.optional(Schema.NullOr(Schema.String)),
  source_url: Schema.optional(Schema.NullOr(Schema.String)),
  width: Schema.optional(Schema.NullOr(Schema.Finite)),
  height: Schema.optional(Schema.NullOr(Schema.Finite)),
  html: Schema.optional(Schema.NullOr(Schema.String)),
});
export type ArenaEmbed = typeof ArenaEmbedSchema.Type;

const arenaBlockBase = {
  id: ArenaBlockId,
  title: Schema.optional(Schema.NullOr(Schema.String)),
  description: Schema.optional(Schema.NullOr(ArenaMarkdownSchema)),
};

export const ArenaConnectionSchema = Schema.Struct({
  connected_at: Schema.String,
});
export type ArenaConnection = typeof ArenaConnectionSchema.Type;

export const ArenaChannelMetadataSchema = Schema.Struct({
  published_at: Schema.optional(Schema.String),
});
export type ArenaChannelMetadata = typeof ArenaChannelMetadataSchema.Type;

export const ArenaChannelResourceSchema = Schema.Struct({
  id: ArenaChannelId,
  type: Schema.Literal("Channel"),
  slug: ArenaSlug,
  title: Schema.String,
  description: Schema.optional(Schema.NullOr(ArenaMarkdownSchema)),
  created_at: Schema.String,
  updated_at: Schema.String,
  metadata: Schema.optional(Schema.NullOr(ArenaChannelMetadataSchema)),
  connection: Schema.optional(Schema.NullOr(ArenaConnectionSchema)),
});
export type ArenaChannelResource = typeof ArenaChannelResourceSchema.Type;

export const ArenaPaginationSchema = Schema.Struct({
  current_page: Schema.Finite,
  per_page: Schema.Finite,
  total_pages: Schema.Finite,
  total_count: Schema.Finite,
  has_more_pages: Schema.Boolean,
});
export type ArenaPagination = typeof ArenaPaginationSchema.Type;

export const ArenaContentsResponseSchema = Schema.Struct({
  meta: ArenaPaginationSchema,
  data: Schema.Array(Schema.Unknown),
});
export type ArenaContentsResponse = typeof ArenaContentsResponseSchema.Type;

export const ArenaContentBlockSchema = Schema.Union([
  Schema.Struct({
    ...arenaBlockBase,
    type: Schema.Literal("Text"),
    content: ArenaMarkdownSchema,
  }),
  Schema.Struct({
    ...arenaBlockBase,
    type: Schema.Literal("Image"),
    image: ArenaImageSchema,
  }),
  Schema.Struct({
    ...arenaBlockBase,
    type: Schema.Literal("Link"),
    source: Schema.optional(Schema.NullOr(ArenaSourceSchema)),
    image: Schema.optional(Schema.NullOr(ArenaImageSchema)),
    content: Schema.optional(Schema.NullOr(ArenaMarkdownSchema)),
  }),
  Schema.Struct({
    ...arenaBlockBase,
    type: Schema.Literal("Attachment"),
    attachment: ArenaAttachmentSchema,
    image: Schema.optional(Schema.NullOr(ArenaImageSchema)),
  }),
  Schema.Struct({
    ...arenaBlockBase,
    type: Schema.Literal("Embed"),
    embed: ArenaEmbedSchema,
    image: Schema.optional(Schema.NullOr(ArenaImageSchema)),
  }),
  Schema.Struct({
    id: ArenaBlockId,
    type: Schema.Literal("PendingBlock"),
  }),
  Schema.Struct({
    id: ArenaChannelId,
    type: Schema.Literal("Channel"),
    slug: ArenaSlug,
    title: Schema.String,
  }),
]);
export type ArenaContentBlock = typeof ArenaContentBlockSchema.Type;

export const ArenaEntrySummarySchema = Schema.Struct({
  id: ArenaChannelId,
  slug: ArenaSlug,
  arenaSlug: ArenaSlug,
  title: Schema.String,
  summary: Schema.NullOr(Schema.String),
  publishedAt: Schema.String,
  updatedAt: Schema.String,
});
export type ArenaEntrySummary = typeof ArenaEntrySummarySchema.Type;

export const ArenaEntrySchema = Schema.Struct({
  ...ArenaEntrySummarySchema.fields,
  blocks: Schema.Array(ArenaContentBlockSchema),
});
export type ArenaEntry = typeof ArenaEntrySchema.Type;

export const ArenaEntryListSchema = ListResponseSchema(ArenaEntrySummarySchema);
export type ArenaEntryList = typeof ArenaEntryListSchema.Type;
