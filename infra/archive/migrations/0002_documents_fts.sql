-- Full-text search over document metadata and extracted text.
-- External-content FTS5: documents stays the source of truth (its TEXT id
-- still has a rowid), triggers keep the index in sync, and 'rebuild'
-- backfills rows that predate the index. Idempotent: safe to re-run.
CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
  title,
  filename,
  correspondent,
  notes,
  extracted_text,
  content = 'documents',
  content_rowid = 'rowid'
);

DROP TRIGGER IF EXISTS documents_fts_ai;
CREATE TRIGGER documents_fts_ai AFTER INSERT ON documents BEGIN
  INSERT INTO documents_fts (rowid, title, filename, correspondent, notes, extracted_text)
  VALUES (new.rowid, new.title, new.filename, new.correspondent, new.notes, new.extracted_text);
END;

DROP TRIGGER IF EXISTS documents_fts_ad;
CREATE TRIGGER documents_fts_ad AFTER DELETE ON documents BEGIN
  INSERT INTO documents_fts (documents_fts, rowid, title, filename, correspondent, notes, extracted_text)
  VALUES ('delete', old.rowid, old.title, old.filename, old.correspondent, old.notes, old.extracted_text);
END;

DROP TRIGGER IF EXISTS documents_fts_au;
CREATE TRIGGER documents_fts_au AFTER UPDATE ON documents BEGIN
  INSERT INTO documents_fts (documents_fts, rowid, title, filename, correspondent, notes, extracted_text)
  VALUES ('delete', old.rowid, old.title, old.filename, old.correspondent, old.notes, old.extracted_text);
  INSERT INTO documents_fts (rowid, title, filename, correspondent, notes, extracted_text)
  VALUES (new.rowid, new.title, new.filename, new.correspondent, new.notes, new.extracted_text);
END;

INSERT INTO documents_fts (documents_fts) VALUES ('rebuild');
