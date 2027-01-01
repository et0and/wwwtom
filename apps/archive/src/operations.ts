import { Effect, Schema } from "effect";
import type {
  ArchiveDocument,
  ArchiveDocumentList,
  ArchiveSort,
  ArchiveStats,
  ArchiveTagSummary,
} from "@tom/schemas/archive";
import { ArchiveTagName } from "@tom/schemas/archive";
import type { CmsD1Binding } from "@tom/utils/config";
import {
  DOCUMENT_COLUMNS,
  DocumentRowSchema,
  archiveFailure,
  decodeRow,
  documentById,
  queryAll,
  queryFirst,
  withTags,
} from "./records";

/** Archive reads. Every operation takes the D1 binding explicitly. */

export type ListDocumentsInput = {
  readonly query: string;
  readonly tag: string;
  readonly page: number;
  readonly limit: number;
  readonly sort: ArchiveSort;
};

const ORDER_BY = {
  created: "created_at DESC, id DESC",
  documentDate: "document_date IS NULL, document_date DESC, created_at DESC",
  title: "title COLLATE NOCASE ASC, created_at DESC",
  // Relevance needs a MATCH to rank against; without search terms it
  // falls back to newest-first (see listDocuments).
  relevance: "created_at DESC, id DESC",
} satisfies Record<ArchiveSort, string>;

/** Escape LIKE wildcards so a search for `100%` means the literal text. */
const likePattern = (query: string): string =>
  `%${query.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;

/**
 * Searchable terms from raw user text: unicode letter/number runs only.
 * Nothing else ever reaches the FTS5 MATCH expression, so FTS5 syntax
 * in the query (`"`, `*`, `NEAR`, column filters) cannot break out.
 */
const searchTerms = (query: string): ReadonlyArray<string> => query.match(/[\p{L}\p{N}]+/gu) ?? [];

/** `"tax"* AND "2026"*` — every term must prefix-match somewhere. */
const matchExpression = (terms: ReadonlyArray<string>): string =>
  terms.map((term) => `"${term}"*`).join(" AND ");

export const listDocuments = Effect.fn("Archive.listDocuments")(function* (
  db: CmsD1Binding,
  input: ListDocumentsInput,
) {
  const clauses: Array<string> = [];
  const params: Array<string | number> = [];
  const terms = searchTerms(input.query);
  if (terms.length > 0) {
    // FTS5 over title/filename/correspondent/notes/extracted_text, ORed
    // with tag names (tags are not in the FTS index).
    clauses.push(
      "(documents.rowid IN (SELECT rowid FROM documents_fts WHERE documents_fts MATCH ?) OR id IN (SELECT document_id FROM document_tags WHERE tag_name LIKE ? ESCAPE '\\'))",
    );
    params.push(matchExpression(terms), likePattern(input.query));
  } else if (input.query !== "") {
    // Punctuation-only query: no FTS terms, keep the literal LIKE search.
    clauses.push(
      "(title LIKE ? ESCAPE '\\' OR filename LIKE ? ESCAPE '\\' OR correspondent LIKE ? ESCAPE '\\' OR notes LIKE ? ESCAPE '\\' OR extracted_text LIKE ? ESCAPE '\\' OR id IN (SELECT document_id FROM document_tags WHERE tag_name LIKE ? ESCAPE '\\'))",
    );
    const pattern = likePattern(input.query);
    params.push(pattern, pattern, pattern, pattern, pattern, pattern);
  }
  if (input.tag !== "") {
    clauses.push("id IN (SELECT document_id FROM document_tags WHERE tag_name = ?)");
    params.push(input.tag.toLowerCase());
  }
  const where = clauses.length === 0 ? "" : ` WHERE ${clauses.join(" AND ")}`;
  const operation = "list_documents";

  const countRow = yield* queryFirst<{ total: number }>(
    db,
    `SELECT COUNT(*) AS total FROM documents${where}`,
    params,
    operation,
  );
  const totalDocs = countRow?.total ?? 0;
  const offset = (input.page - 1) * input.limit;
  // bm25 rank only exists alongside a MATCH, so relevance ordering joins
  // the ranked FTS rows back on rowid. Tag-only matches have no rank and
  // sort after every FTS match.
  const ranked = input.sort === "relevance" && terms.length > 0;
  const join = ranked
    ? " LEFT JOIN (SELECT rowid AS fts_rowid, rank AS fts_rank FROM documents_fts WHERE documents_fts MATCH ?) ON fts_rowid = documents.rowid"
    : "";
  const orderBy = ranked
    ? "fts_rank IS NULL, fts_rank ASC, created_at DESC, id DESC"
    : ORDER_BY[input.sort];
  const rows = yield* queryAll<unknown>(
    db,
    `SELECT ${DOCUMENT_COLUMNS} FROM documents${join}${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...(ranked ? [matchExpression(terms)] : []), ...params, input.limit, offset],
    operation,
  );
  const decoded = yield* Effect.all(
    rows.map((row) => decodeRow(DocumentRowSchema, row, operation)),
  );
  const docs = yield* withTags(db, decoded, operation);
  const totalPages = Math.max(1, Math.ceil(totalDocs / input.limit));
  const result: ArchiveDocumentList = {
    docs,
    totalDocs,
    limit: input.limit,
    page: input.page,
    totalPages,
    hasNextPage: input.page < totalPages,
    hasPrevPage: input.page > 1,
  };
  return result;
});

export const getDocument = Effect.fn("Archive.getDocument")(function* (
  db: CmsD1Binding,
  id: string,
) {
  const row = yield* documentById(db, id, "get_document");
  const [document] = yield* withTags(db, [row], "get_document");
  if (document === undefined) {
    return yield* archiveFailure("Document not found", 404, "get_document");
  }
  return document satisfies ArchiveDocument;
});

const TagSummaryRowSchema = Schema.Struct({
  name: Schema.String,
  count: Schema.Finite,
});

export const listTags = Effect.fn("Archive.listTags")(function* (db: CmsD1Binding) {
  const rows = yield* queryAll<unknown>(
    db,
    "SELECT t.name AS name, COUNT(dt.document_id) AS count FROM tags t JOIN document_tags dt ON dt.tag_name = t.name GROUP BY t.name ORDER BY t.name",
    [],
    "list_tags",
  );
  const decoded = yield* Effect.all(
    rows.map((row) => decodeRow(TagSummaryRowSchema, row, "list_tags")),
  );
  const summaries: Array<ArchiveTagSummary> = [];
  for (const row of decoded) {
    const name = yield* Schema.decodeUnknownEffect(ArchiveTagName)(row.name).pipe(
      Effect.mapError((cause) =>
        archiveFailure("Archive record is corrupt", 500, "list_tags", cause),
      ),
    );
    summaries.push({ name, count: row.count });
  }
  return summaries;
});

const StatsRowSchema = Schema.Struct({
  documents: Schema.Finite,
  tags: Schema.Finite,
  totalBytes: Schema.Finite,
});

export const archiveStats = Effect.fn("Archive.stats")(function* (db: CmsD1Binding) {
  const row = yield* queryFirst<unknown>(
    db,
    "SELECT (SELECT COUNT(*) FROM documents) AS documents, (SELECT COUNT(DISTINCT tag_name) FROM document_tags) AS tags, (SELECT COALESCE(SUM(size), 0) FROM documents) AS totalBytes",
    [],
    "archive_stats",
  );
  if (row === null) return { documents: 0, tags: 0, totalBytes: 0 } satisfies ArchiveStats;
  return yield* decodeRow(StatsRowSchema, row, "archive_stats");
});
