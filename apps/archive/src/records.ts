import { Effect, Schema } from "effect";
import { ArchiveTagName } from "@tom/schemas/archive";
import type { ArchiveDocument } from "@tom/schemas/archive";
import { ArchiveError } from "@tom/types/errors";
import { HttpStatus } from "@tom/constants/http";
import type { CmsD1Binding, CmsD1Statement } from "@tom/utils/config";

/**
 * Storage substrate for the archive: row codec, query helpers, and tag
 * normalisation, shared by reads (`operations.ts`) and writes
 * (`commands.ts`) so the two can never disagree about a column or a shape.
 * Hand-written SQL against D1, like the CMS; `db.batch` is the transaction.
 */

export const DOCUMENT_COLUMNS =
  "id, key, filename, title, mime, size, sha256, correspondent, document_date, notes, created_at, updated_at";

export const DocumentRowSchema = Schema.Struct({
  id: Schema.String,
  key: Schema.String,
  filename: Schema.String,
  title: Schema.String,
  mime: Schema.String,
  size: Schema.Finite,
  sha256: Schema.String,
  correspondent: Schema.NullOr(Schema.String),
  documentDate: Schema.NullOr(Schema.String),
  notes: Schema.NullOr(Schema.String),
  createdAt: Schema.String,
  updatedAt: Schema.String,
}).pipe(
  Schema.encodeKeys({
    documentDate: "document_date",
    createdAt: "created_at",
    updatedAt: "updated_at",
  }),
);

export type DocumentRow = typeof DocumentRowSchema.Type;

const TagLinkRowSchema = Schema.Struct({
  documentId: Schema.String,
  tagName: Schema.String,
}).pipe(Schema.encodeKeys({ documentId: "document_id", tagName: "tag_name" }));

export const archiveFailure = (
  message: string,
  status: number,
  operation: string,
  cause?: unknown,
): ArchiveError => new ArchiveError({ message, status, operation, cause });

const queryFailure = (operation: string) => (cause: unknown) =>
  archiveFailure("Archive query failed", HttpStatus.InternalServerError, operation, cause);

export const queryAll = <T>(
  db: CmsD1Binding,
  sql: string,
  params: ReadonlyArray<string | number | null>,
  operation: string,
): Effect.Effect<ReadonlyArray<T>, ArchiveError> =>
  Effect.tryPromise({
    try: () =>
      db
        .prepare(sql)
        .bind(...params)
        .all<T>(),
    catch: queryFailure(operation),
  }).pipe(Effect.map((result) => result.results));

export const queryFirst = <T>(
  db: CmsD1Binding,
  sql: string,
  params: ReadonlyArray<string | number | null>,
  operation: string,
): Effect.Effect<T | null, ArchiveError> =>
  Effect.tryPromise({
    try: () =>
      db
        .prepare(sql)
        .bind(...params)
        .first<T>(),
    catch: queryFailure(operation),
  });

export const statement = (
  db: CmsD1Binding,
  sql: string,
  params: ReadonlyArray<string | number | null>,
): CmsD1Statement => db.prepare(sql).bind(...params);

/** `db.batch` is D1's transaction: every statement lands or none does. */
export const writeBatch = (
  db: CmsD1Binding,
  statements: ReadonlyArray<CmsD1Statement>,
  operation: string,
): Effect.Effect<void, ArchiveError> =>
  Effect.tryPromise({
    try: () => db.batch(statements),
    catch: queryFailure(operation),
  }).pipe(Effect.asVoid);

/** Decode a stored row; a corrupt row is a 500, never a silent skip. */
export const decodeRow = <A, I>(
  schema: Schema.Codec<A, I>,
  row: I,
  operation: string,
): Effect.Effect<A, ArchiveError> =>
  Schema.decodeUnknownEffect(schema)(row).pipe(
    Effect.mapError((cause) =>
      archiveFailure("Archive record is corrupt", HttpStatus.InternalServerError, operation, cause),
    ),
  );

/**
 * Normalise raw tag input (comma-separated form field, patch array) to the
 * stored form: trimmed, lower-case, single-spaced, de-duplicated, sorted.
 * Anything that cannot be a tag name is a 400, not a silent drop.
 */
export const normaliseTags = (
  raw: ReadonlyArray<string>,
): Effect.Effect<ReadonlyArray<ArchiveTagName>, ArchiveError> =>
  Effect.gen(function* () {
    const names = [
      ...new Set(
        raw
          .flatMap((value) => value.split(","))
          .map((value) => value.trim().toLowerCase().replace(/\s+/g, " "))
          .filter((value) => value !== ""),
      ),
    ].sort();
    const tags: Array<ArchiveTagName> = [];
    for (const name of names) {
      const tag = yield* Schema.decodeUnknownEffect(ArchiveTagName)(name).pipe(
        Effect.mapError(() =>
          archiveFailure(`Invalid tag: ${name}`, HttpStatus.BadRequest, "normalise_tags"),
        ),
      );
      tags.push(tag);
    }
    return tags;
  });

/** Attach each document's tags (one query for the whole page). */
export const withTags = (
  db: CmsD1Binding,
  rows: ReadonlyArray<DocumentRow>,
  operation: string,
): Effect.Effect<ReadonlyArray<ArchiveDocument>, ArchiveError> =>
  Effect.gen(function* () {
    if (rows.length === 0) return [];
    const placeholders = rows.map(() => "?").join(", ");
    const links = yield* queryAll<unknown>(
      db,
      `SELECT document_id, tag_name FROM document_tags WHERE document_id IN (${placeholders}) ORDER BY tag_name`,
      rows.map((row) => row.id),
      operation,
    );
    const decoded = yield* Effect.all(
      links.map((link) => decodeRow(TagLinkRowSchema, link, operation)),
    );
    const tagsByDocument = new Map<string, Array<ArchiveTagName>>();
    for (const link of decoded) {
      const tag = yield* Schema.decodeUnknownEffect(ArchiveTagName)(link.tagName).pipe(
        Effect.mapError((cause) =>
          archiveFailure(
            "Archive record is corrupt",
            HttpStatus.InternalServerError,
            operation,
            cause,
          ),
        ),
      );
      const existing = tagsByDocument.get(link.documentId);
      if (existing === undefined) tagsByDocument.set(link.documentId, [tag]);
      else existing.push(tag);
    }
    return rows.map((row) => {
      const { key: _key, ...document } = row;
      return {
        ...document,
        id: row.id as ArchiveDocument["id"],
        documentDate: row.documentDate as ArchiveDocument["documentDate"],
        tags: tagsByDocument.get(row.id) ?? [],
      };
    });
  });

export const documentById = (
  db: CmsD1Binding,
  id: string,
  operation: string,
): Effect.Effect<DocumentRow, ArchiveError> =>
  Effect.gen(function* () {
    const row = yield* queryFirst<unknown>(
      db,
      `SELECT ${DOCUMENT_COLUMNS} FROM documents WHERE id = ?`,
      [id],
      operation,
    );
    if (row === null) {
      return yield* archiveFailure("Document not found", HttpStatus.NotFound, operation);
    }
    return yield* decodeRow(DocumentRowSchema, row, operation);
  });
