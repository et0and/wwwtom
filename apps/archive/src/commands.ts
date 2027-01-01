import { DateTime, Effect } from "effect";
import type { ArchiveDocument, ArchiveDocumentPatch } from "@tom/schemas/archive";
import { HttpStatus } from "@tom/constants/http";
import type {
  CmsD1Binding,
  CmsD1Statement,
  CmsR2Binding,
  WorkersAiBinding,
} from "@tom/utils/config";
import {
  archiveFailure,
  documentById,
  normaliseTags,
  statement,
  withTags,
  writeBatch,
} from "./records";
import { getDocument } from "./operations";
import { extractDocumentText, sha256Hex, type DocumentUpload } from "./shared";

/**
 * Archive writes. Bytes land in R2 before the D1 row (a failed insert
 * purges the object); deletes remove the row before the bytes (orphaned
 * bytes are recoverable, a dangling row is a broken download). Same
 * compensation order as CMS media.
 */

const tagStatements = (
  db: CmsD1Binding,
  documentId: string,
  tags: ReadonlyArray<string>,
  now: string,
): ReadonlyArray<CmsD1Statement> =>
  tags.flatMap((tag) => [
    statement(db, "INSERT OR IGNORE INTO tags (name, created_at) VALUES (?, ?)", [tag, now]),
    statement(db, "INSERT OR IGNORE INTO document_tags (document_id, tag_name) VALUES (?, ?)", [
      documentId,
      tag,
    ]),
  ]);

/** Tags exist only while a document uses them; prune orphans in-batch. */
const pruneTagsStatement = (db: CmsD1Binding) =>
  statement(db, "DELETE FROM tags WHERE name NOT IN (SELECT tag_name FROM document_tags)", []);

export const createDocument = Effect.fn("Archive.createDocument")(function* (
  db: CmsD1Binding,
  r2: CmsR2Binding,
  upload: DocumentUpload,
  ai?: WorkersAiBinding,
) {
  const id = crypto.randomUUID();
  const key = `documents/${id}/${upload.filename}`;
  const now = DateTime.formatIso(yield* DateTime.now);
  const sha256 = yield* sha256Hex(upload.bytes);
  // Best-effort: extraction/OCR never fails the upload (see shared.ts).
  const extractedText = yield* extractDocumentText(upload.bytes, upload.mime, ai);

  yield* Effect.tryPromise({
    try: () => r2.put(key, upload.bytes, { httpMetadata: { contentType: upload.mime } }),
    catch: (cause) =>
      archiveFailure(
        "Could not store document file",
        HttpStatus.InternalServerError,
        "create_document",
        cause,
      ),
  });

  const insert = writeBatch(
    db,
    [
      statement(
        db,
        "INSERT INTO documents (id, key, filename, title, mime, size, sha256, correspondent, document_date, notes, extracted_text, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
          id,
          key,
          upload.filename,
          upload.title,
          upload.mime,
          upload.bytes.byteLength,
          sha256,
          upload.correspondent,
          upload.documentDate,
          upload.notes,
          extractedText,
          now,
          now,
        ],
      ),
      ...tagStatements(db, id, upload.tags, now),
    ],
    "create_document",
  );

  yield* insert.pipe(
    Effect.catch((error) =>
      Effect.tryPromise({
        try: () => r2.delete(key),
        catch: () => undefined,
      }).pipe(
        Effect.ignore,
        Effect.andThen(Effect.logWarning("archive:orphan-purged", { key })),
        Effect.andThen(Effect.fail(error)),
      ),
    ),
  );

  return yield* getDocument(db, id);
});

export const updateDocument = Effect.fn("Archive.updateDocument")(function* (
  db: CmsD1Binding,
  id: string,
  patch: ArchiveDocumentPatch,
) {
  const existing = yield* documentById(db, id, "update_document");
  const now = DateTime.formatIso(yield* DateTime.now);
  const tags = patch.tags === undefined ? undefined : yield* normaliseTags(patch.tags);

  const statements: Array<CmsD1Statement> = [
    statement(
      db,
      "UPDATE documents SET title = ?, correspondent = ?, document_date = ?, notes = ?, updated_at = ? WHERE id = ?",
      [
        patch.title?.trim() || existing.title,
        patch.correspondent === undefined
          ? existing.correspondent
          : patch.correspondent?.trim() || null,
        patch.documentDate === undefined ? existing.documentDate : patch.documentDate,
        patch.notes === undefined ? existing.notes : patch.notes?.trim() || null,
        now,
        id,
      ],
    ),
  ];
  if (tags !== undefined) {
    statements.push(
      statement(db, "DELETE FROM document_tags WHERE document_id = ?", [id]),
      ...tagStatements(db, id, tags, now),
      pruneTagsStatement(db),
    );
  }
  yield* writeBatch(db, statements, "update_document");
  return yield* getDocument(db, id);
});

export const deleteDocument = Effect.fn("Archive.deleteDocument")(function* (
  db: CmsD1Binding,
  r2: CmsR2Binding,
  id: string,
) {
  const existing = yield* documentById(db, id, "delete_document");
  yield* writeBatch(
    db,
    [
      statement(db, "DELETE FROM document_tags WHERE document_id = ?", [id]),
      statement(db, "DELETE FROM documents WHERE id = ?", [id]),
      pruneTagsStatement(db),
    ],
    "delete_document",
  );
  // Best-effort: the row is gone, so a failed byte delete only orphans
  // storage. Log it; never turn a successful delete into an error.
  yield* Effect.tryPromise({
    try: () => r2.delete(existing.key),
    catch: (cause) => cause,
  }).pipe(
    Effect.catch((cause) =>
      Effect.logWarning("archive:orphaned-bytes", { key: existing.key, cause }),
    ),
  );
});

/** Download lookup: metadata row plus the R2 object, or a 404. */
export const documentFile = Effect.fn("Archive.documentFile")(function* (
  db: CmsD1Binding,
  r2: CmsR2Binding,
  id: string,
) {
  const row = yield* documentById(db, id, "document_file");
  const object = yield* Effect.tryPromise({
    try: () => r2.get(row.key),
    catch: (cause) =>
      archiveFailure(
        "Could not read document file",
        HttpStatus.InternalServerError,
        "document_file",
        cause,
      ),
  });
  if (object === null) {
    return yield* archiveFailure("Document file is missing", HttpStatus.NotFound, "document_file");
  }
  const [document] = yield* withTags(db, [row], "document_file");
  return { document: document as ArchiveDocument, object };
});
