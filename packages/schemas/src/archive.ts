import { Schema } from "effect";
import { ListResponseSchema } from "./list";

/**
 * Wire contract for the document archive (`apps/archive`), shared by the
 * archive Worker, the adapter proxy's callers, and the tom.so `/archive`
 * route. Metadata lives in D1, file bytes in R2; this schema is the only
 * shape that crosses the wire.
 */

export const ArchiveDocumentId = Schema.String.pipe(Schema.brand("ArchiveDocumentId"));
export type ArchiveDocumentId = typeof ArchiveDocumentId.Type;

/** Tag names are stored lower-case; the Worker normalises on write. */
export const ArchiveTagName = Schema.NonEmptyString.pipe(
  Schema.check(Schema.isPattern(/^[a-z0-9][a-z0-9 _-]*$/), Schema.isMaxLength(64)),
  Schema.brand("ArchiveTagName"),
);
export type ArchiveTagName = typeof ArchiveTagName.Type;

const documentDate = Schema.String.pipe(Schema.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/)));

export const ArchiveDocumentSchema = Schema.Struct({
  id: ArchiveDocumentId,
  title: Schema.String,
  filename: Schema.String,
  mime: Schema.String,
  size: Schema.Finite,
  sha256: Schema.String,
  correspondent: Schema.NullOr(Schema.String),
  documentDate: Schema.NullOr(documentDate),
  notes: Schema.NullOr(Schema.String),
  tags: Schema.Array(ArchiveTagName),
  createdAt: Schema.String,
  updatedAt: Schema.String,
});
export type ArchiveDocument = typeof ArchiveDocumentSchema.Type;

export const ArchiveDocumentListSchema = ListResponseSchema(ArchiveDocumentSchema);
export type ArchiveDocumentList = typeof ArchiveDocumentListSchema.Type;

export const ArchiveTagSummarySchema = Schema.Struct({
  name: ArchiveTagName,
  count: Schema.Finite,
});
export type ArchiveTagSummary = typeof ArchiveTagSummarySchema.Type;

export const ArchiveStatsSchema = Schema.Struct({
  documents: Schema.Finite,
  tags: Schema.Finite,
  totalBytes: Schema.Finite,
});
export type ArchiveStats = typeof ArchiveStatsSchema.Type;

/**
 * Metadata edit (`PUT /documents/:id`). Absent fields stay as they are;
 * `null` clears a nullable field; `tags`, when present, replaces the whole
 * tag set.
 */
export const ArchiveDocumentPatchSchema = Schema.Struct({
  title: Schema.optional(Schema.NonEmptyString.pipe(Schema.check(Schema.isMaxLength(300)))),
  correspondent: Schema.optional(
    Schema.NullOr(Schema.String.pipe(Schema.check(Schema.isMaxLength(200)))),
  ),
  documentDate: Schema.optional(Schema.NullOr(documentDate)),
  notes: Schema.optional(Schema.NullOr(Schema.String.pipe(Schema.check(Schema.isMaxLength(5000))))),
  tags: Schema.optional(Schema.Array(Schema.String.pipe(Schema.check(Schema.isMaxLength(64))))),
});
export type ArchiveDocumentPatch = typeof ArchiveDocumentPatchSchema.Type;

export const ArchiveSortSchema = Schema.Literals(["created", "documentDate", "title", "relevance"]);
export type ArchiveSort = typeof ArchiveSortSchema.Type;
