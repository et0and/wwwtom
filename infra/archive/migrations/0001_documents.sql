-- Document archive: metadata in D1, file bytes in R2 (documents.key).
-- Forward-only and idempotent, like the CMS migrations.
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  title TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  correspondent TEXT,
  document_date TEXT,
  notes TEXT,
  extracted_text TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS documents_created_at ON documents (created_at DESC);
CREATE INDEX IF NOT EXISTS documents_document_date ON documents (document_date DESC);
CREATE INDEX IF NOT EXISTS documents_sha256 ON documents (sha256);

CREATE TABLE IF NOT EXISTS tags (
  name TEXT PRIMARY KEY,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS document_tags (
  document_id TEXT NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
  tag_name TEXT NOT NULL REFERENCES tags (name) ON DELETE CASCADE,
  PRIMARY KEY (document_id, tag_name)
);

CREATE INDEX IF NOT EXISTS document_tags_tag_name ON document_tags (tag_name);
