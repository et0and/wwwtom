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
  text. Plain-text formats (txt/md/csv/json/html) extract at upload; PDF
  and image OCR is not wired up yet, so those search by metadata only.

Routes: `GET/POST /documents`, `GET/PUT/DELETE /documents/:id`,
`GET /documents/:id/file` (`?inline=1` for pdf/image/text), `GET /tags`,
`GET /stats`, `GET /health`. Errors are RFC 9457 problem responses.

Behaviour is proved two ways: unit tests against real SQLite running the
migration (`src/__tests__/archive.test.ts`), and a tear model test that
drives random upload/search/tag/delete sequences against the real handler
and checks list/search/metadata/blob invariants after every step
(`pnpm test:tear:archive` from the repo root).
