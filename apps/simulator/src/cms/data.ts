import { Schema } from "effect";
import {
  CmsPagingSchema,
  CmsPostSchema,
  CmsPostSummarySchema,
  CmsWorkSchema,
  CmsWorkSummarySchema,
} from "@tom/schemas/cms";
import type { CmsPost, CmsWork } from "@tom/schemas/cms";
import { IdParamsSchema, SlugParamsSchema } from "@tom/schemas/params";
import { toProblemResponse } from "@tom/utils/worker";
import postFixtures from "../../fixtures/cms-posts.json" with { type: "json" };
import workFixtures from "../../fixtures/cms-works.json" with { type: "json" };

export const posts = Schema.decodeUnknownSync(Schema.Array(CmsPostSchema))(postFixtures);
export const works = Schema.decodeUnknownSync(Schema.Array(CmsWorkSchema))(workFixtures);

export const postSummaries = Schema.decodeSync(Schema.Array(CmsPostSummarySchema))(posts);
export const workSummaries = Schema.decodeSync(Schema.Array(CmsWorkSummarySchema))(works);

export type CmsDoc = CmsPost | CmsWork;

type ListableDoc = {
  readonly status: string;
  readonly title: string;
  readonly publishedAt: string | null;
};

export const byPublishedDesc = (a: ListableDoc, b: ListableDoc): number =>
  (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "");

export const byTitleAsc = (a: ListableDoc, b: ListableDoc): number =>
  a.title.localeCompare(b.title, undefined, { sensitivity: "base" });

export const listResponse = (
  docs: ReadonlyArray<ListableDoc>,
  page: number,
  limit: number,
  sort: (a: ListableDoc, b: ListableDoc) => number,
) => {
  const published = docs.filter((doc) => doc.status === "published").sort(sort);
  const totalDocs = published.length;
  const totalPages = limit > 0 ? Math.ceil(totalDocs / limit) : 1;
  return {
    docs: published.slice((page - 1) * limit, page * limit),
    totalDocs,
    limit,
    page,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

export const findPublished = (docs: ReadonlyArray<CmsDoc>, slug: string): CmsDoc | undefined =>
  [...docs].sort(byPublishedDesc).find((doc) => doc.slug === slug && doc.status === "published");

export const listQuery = Schema.toStandardSchemaV1(
  Schema.Struct({
    ...CmsPagingSchema.fields,
    limit: Schema.optional(Schema.FiniteFromString),
  }),
);

export const slugParams = SlugParamsSchema;

export const idParams = IdParamsSchema;

export const single = (doc: CmsDoc | undefined) => doc ?? toProblemResponse(404, "Not found");

export const RedPixelPngBase64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
