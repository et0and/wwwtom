import { Effect, Option, Schema } from "effect";
import type { ArchiveError } from "@tom/types/errors";
import { HttpStatus } from "@tom/constants/http";
import type { CmsD1Binding, CmsR2Binding } from "@tom/utils/config";
import { ArchiveD1BindingPort } from "@tom/utils/archive-d1-binding-port";
import { ArchiveR2BindingPort } from "@tom/utils/archive-r2-binding-port";
import { archiveFailure, normaliseTags } from "./records";
import type { ArchiveTagName } from "@tom/schemas/archive";

/** Fail closed when a storage binding is missing. */
const requireBinding = <B>(
  binding: B | undefined,
  message: string,
  operation: string,
): Effect.Effect<NonNullable<B>, ArchiveError> =>
  Effect.fromOption(Option.fromNullishOr(binding), () =>
    archiveFailure(message, HttpStatus.InternalServerError, operation),
  );

export const requireArchiveD1: Effect.Effect<CmsD1Binding, ArchiveError> = Effect.serviceOption(
  ArchiveD1BindingPort,
).pipe(
  Effect.flatMap((option) =>
    requireBinding(Option.getOrUndefined(option), "Archive storage not configured", "require_d1"),
  ),
);

export const requireArchiveR2: Effect.Effect<CmsR2Binding, ArchiveError> = Effect.serviceOption(
  ArchiveR2BindingPort,
).pipe(
  Effect.flatMap((option) =>
    requireBinding(
      Option.getOrUndefined(option),
      "Archive file storage not configured",
      "require_r2",
    ),
  ),
);

/** Whole uploads buffer in the Worker, so the cap is a memory bound. */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

/** Searchable text kept per document; enough for letters and statements. */
const MAX_EXTRACTED_CHARS = 200_000;

export type DocumentUpload = {
  readonly filename: string;
  readonly title: string;
  readonly mime: string;
  readonly bytes: Uint8Array<ArrayBuffer>;
  readonly correspondent: string | null;
  readonly documentDate: string | null;
  readonly notes: string | null;
  readonly tags: ReadonlyArray<ArchiveTagName>;
  readonly extractedText: string | null;
};

const UploadFieldsSchema = Schema.Struct({
  file: Schema.instanceOf(File),
  title: Schema.optional(Schema.String),
  correspondent: Schema.optional(Schema.String),
  documentDate: Schema.optional(Schema.String),
  notes: Schema.optional(Schema.String),
  tags: Schema.optional(Schema.String),
});

const startsWith = (bytes: Uint8Array, prefix: ReadonlyArray<number>): boolean =>
  prefix.every((byte, index) => bytes[index] === byte);

const ascii = (text: string): ReadonlyArray<number> => [...text].map((char) => char.charCodeAt(0));

/**
 * Stored MIME is detected, never claimed: magic bytes first, then a small
 * extension map for text/office formats with no magic. Anything else is
 * `application/octet-stream` and downloads as an attachment.
 */
export const detectMime = (filename: string, bytes: Uint8Array): string => {
  if (startsWith(bytes, ascii("%PDF-"))) return "application/pdf";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47])) return "image/png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, ascii("GIF8"))) return "image/gif";
  if (startsWith(bytes, ascii("RIFF")) && startsWith(bytes.subarray(8), ascii("WEBP")))
    return "image/webp";
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    const lower = filename.toLowerCase();
    if (lower.endsWith(".docx"))
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (lower.endsWith(".xlsx"))
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    if (lower.endsWith(".pptx"))
      return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
    if (lower.endsWith(".epub")) return "application/epub+zip";
    return "application/zip";
  }
  const extension = filename.toLowerCase().split(".").at(-1) ?? "";
  const byExtension = new Map<string, string>(
    Object.entries({
      txt: "text/plain",
      md: "text/markdown",
      csv: "text/csv",
      json: "application/json",
      html: "text/html",
      htm: "text/html",
      doc: "application/msword",
      xls: "application/vnd.ms-excel",
      ppt: "application/vnd.ms-powerpoint",
      odt: "application/vnd.oasis.opendocument.text",
      ods: "application/vnd.oasis.opendocument.spreadsheet",
      rtf: "application/rtf",
    }),
  );
  return byExtension.get(extension) ?? "application/octet-stream";
};

/** Plain-text formats are searchable as-is; binary formats wait for OCR. */
export const extractText = (mime: string, bytes: Uint8Array): string | null => {
  const searchable =
    mime.startsWith("text/") || mime === "application/json" || mime === "application/rtf";
  if (!searchable) return null;
  const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  const cleaned = mime === "text/html" ? text.replaceAll(/<[^>]+>/g, " ") : text;
  const trimmed = cleaned.trim();
  return trimmed === "" ? null : trimmed.slice(0, MAX_EXTRACTED_CHARS);
};

export const sanitiseFilename = (name: string): string => {
  const base = name.split(/[\\/]/).at(-1) ?? "document";
  const cleaned = base.replaceAll(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  return cleaned === "" || cleaned === "." || cleaned === ".." ? "document" : cleaned;
};

const blankToNull = (value: string | undefined): string | null => {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
};

const titleFromFilename = (filename: string): string =>
  filename
    .replace(/\.[^.]+$/, "")
    .replaceAll(/[-_]+/g, " ")
    .trim() || filename;

/** Parse and validate a multipart upload at the boundary. */
export const decodeUpload = (request: Request): Effect.Effect<DocumentUpload, ArchiveError> =>
  Effect.gen(function* () {
    const form = yield* Effect.tryPromise({
      try: () => request.formData(),
      catch: () =>
        archiveFailure("Upload must be multipart form data", HttpStatus.BadRequest, "upload"),
    });
    const fields = yield* Schema.decodeUnknownEffect(UploadFieldsSchema)(
      Object.fromEntries(form.entries()),
    ).pipe(
      Effect.mapError(() =>
        archiveFailure("Upload needs a file field", HttpStatus.BadRequest, "upload"),
      ),
    );
    const file = fields.file;
    if (file.size === 0) {
      return yield* archiveFailure("Uploaded file is empty", HttpStatus.BadRequest, "upload");
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return yield* archiveFailure(
        `Uploaded file exceeds ${MAX_UPLOAD_BYTES / (1024 * 1024)} MiB`,
        HttpStatus.PayloadTooLarge,
        "upload",
      );
    }
    const documentDate = blankToNull(fields.documentDate);
    if (documentDate !== null && !/^\d{4}-\d{2}-\d{2}$/.test(documentDate)) {
      return yield* archiveFailure(
        "documentDate must be YYYY-MM-DD",
        HttpStatus.BadRequest,
        "upload",
      );
    }
    const bytes = new Uint8Array(
      yield* Effect.tryPromise({
        try: () => file.arrayBuffer(),
        catch: (cause) =>
          archiveFailure("Could not read uploaded file", HttpStatus.BadRequest, "upload", cause),
      }),
    );
    const filename = sanitiseFilename(file.name);
    const mime = detectMime(filename, bytes);
    const tags = yield* normaliseTags(fields.tags === undefined ? [] : [fields.tags]);
    return {
      filename,
      title: blankToNull(fields.title) ?? titleFromFilename(filename),
      mime,
      bytes,
      correspondent: blankToNull(fields.correspondent),
      documentDate,
      notes: blankToNull(fields.notes),
      tags,
      extractedText: extractText(mime, bytes),
    };
  });

export const sha256Hex = (bytes: Uint8Array<ArrayBuffer>): Effect.Effect<string, ArchiveError> =>
  Effect.tryPromise({
    try: () => crypto.subtle.digest("SHA-256", bytes),
    catch: (cause) =>
      archiveFailure("Could not hash document", HttpStatus.InternalServerError, "hash", cause),
  }).pipe(
    Effect.map((digest) =>
      [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join(""),
    ),
  );

export const jsonResponse = <A, I>(schema: Schema.Codec<A, I>, value: A, status = 200): Response =>
  new Response(JSON.stringify(Schema.encodeSync(schema)(value)), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
  });
