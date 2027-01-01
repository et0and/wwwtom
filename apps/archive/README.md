# @tom/archive

Document archive, in the spirit of paperless-ngx: upload a file, tag it,
search it, download it again. Effect-only Worker (no Elysia), deployed by
Alchemy (`infra/apps/archive.run.ts`).

- Metadata (title, correspondent, document date, notes, tags, sha256) in
  D1 (`ARCHIVE_D1`, migrations in `infra/archive/migrations`).
- File bytes in R2 (`ARCHIVE_FILES`, key `documents/<id>/<filename>`).
- Internal-only: every route except `GET /health` needs the
  `x-internal-token` header. The adapter authorises Tom's admin session
  and proxies `/archive/*` here; the frontend is the protected
  `tom.so/archive` route in `apps/web`.
- Search covers title, filename, correspondent, notes, tags, and extracted
  text. Extraction runs at upload and is best-effort: it never fails the
  upload, it just leaves the document searching by metadata only.
  - Plain-text formats (txt/md/csv/json/html/rtf) extract as-is.
  - PDFs extract their embedded text layer with unpdf. A near-empty layer
    means a scan, so the largest embedded image on each of the first 5
    pages is OCR'd instead.
  - Images (png/jpeg/gif/webp up to 8 MiB) are OCR'd directly.
  - OCR uses the Workers AI binding (`AI`) with
    `@cf/meta/llama-3.2-11b-vision-instruct`. First use of this Meta model
    on the Cloudflare account requires agreeing to Meta's licence once
    (dashboard or cf CLI); until then OCR calls fail soft and uploads
    still succeed. Extracted text is capped at 200k characters.

Routes: `GET/POST /documents`, `GET/PUT/DELETE /documents/:id`,
`GET /documents/:id/file` (`?inline=1` for pdf/image/text), `GET /tags`,
`GET /stats`, `GET /health`. Errors are RFC 9457 problem responses.

Behaviour is proved two ways: unit tests against real SQLite running the
migration (`src/__tests__/archive.test.ts`), and a tear model test that
drives random upload/search/tag/delete sequences against the real handler
and checks list/search/metadata/blob invariants after every step
(`pnpm test:tear:archive` from the repo root).
