import { Schema } from "effect";

/** Shared path and query schemas, so api, adapter and simulator agree. */

export const SlugParamsSchema = Schema.toStandardSchemaV1(Schema.Struct({ slug: Schema.String }));

/** are.na calls the slug-bearing resource a channel. */
export const ChannelSlugParamsSchema = SlugParamsSchema;

export const IdParamsSchema = Schema.toStandardSchemaV1(Schema.Struct({ id: Schema.String }));

export const IdOrSlugParamsSchema = Schema.toStandardSchemaV1(
  Schema.Struct({
    id: Schema.Union([Schema.FiniteFromString, Schema.String]),
  }),
);

export const BlockIdParamsSchema = Schema.toStandardSchemaV1(Schema.Struct({ id: Schema.Finite }));

export const RevisionParamsSchema = Schema.toStandardSchemaV1(
  Schema.Struct({ slug: Schema.String, revId: Schema.String }),
);

export const PaginationQuerySchema = Schema.Struct({
  page: Schema.optional(Schema.FiniteFromString),
  per: Schema.optional(Schema.FiniteFromString),
  sort: Schema.optional(Schema.String),
  direction: Schema.optional(Schema.Union([Schema.Literal("asc"), Schema.Literal("desc")])),
});

export type PaginationQuery = Schema.Schema.Type<typeof PaginationQuerySchema>;

export const paginationQuerySchema = Schema.toStandardSchemaV1(PaginationQuerySchema);

export const SearchQuerySchema = Schema.Struct({
  query: Schema.String,
  type: Schema.optional(
    Schema.Union([
      Schema.Literal("everything"),
      Schema.Literal("channels"),
      Schema.Literal("blocks"),
      Schema.Literal("users"),
    ]),
  ),
  page: Schema.optional(Schema.FiniteFromString),
  per: Schema.optional(Schema.FiniteFromString),
  sort: Schema.optional(Schema.String),
  direction: Schema.optional(Schema.Union([Schema.Literal("asc"), Schema.Literal("desc")])),
});

export const searchQuerySchema = Schema.toStandardSchemaV1(SearchQuerySchema);

/** Content index lists use `pageSize`, unlike the are.na proxy's `per`. */
export const ArenaListQuerySchema = Schema.Struct({
  page: Schema.optional(Schema.FiniteFromString),
  pageSize: Schema.optional(Schema.FiniteFromString),
});

export const arenaListQuerySchema = Schema.toStandardSchemaV1(ArenaListQuerySchema);

export const FeedQuerySchema = Schema.Struct({
  limit: Schema.optional(Schema.FiniteFromString),
});

export const feedQuerySchema = Schema.toStandardSchemaV1(FeedQuerySchema);
