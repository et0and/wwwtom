import { Effect, Option, Schema } from "effect";
import { extractImages, extractText as extractPdfText, getDocumentProxy } from "unpdf";
import type { ArchiveError } from "@tom/types/errors";
import { HttpStatus } from "@tom/constants/http";
import type { CmsD1Binding, CmsR2Binding, WorkersAiBinding } from "@tom/utils/config";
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

/** Plain-text formats are searchable as-is. */
const extractPlainText = (mime: string, bytes: Uint8Array): string | null => {
  const searchable =
    mime.startsWith("text/") || mime === "application/json" || mime === "application/rtf";
  if (!searchable) return null;
  const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  const cleaned = mime === "text/html" ? text.replaceAll(/<[^>]+>/g, " ") : text;
  return capExtracted(cleaned);
};

const capExtracted = (text: string): string | null => {
  const trimmed = text.trim();
  return trimmed === "" ? null : trimmed.slice(0, MAX_EXTRACTED_CHARS);
};

/** Workers AI vision model used for OCR; see README for the licence note. */
const OCR_MODEL = "@cf/meta/llama-3.2-11b-vision-instruct";
const OCR_PROMPT =
  "Perform OCR on this document image. Return only the raw text you can read, " +
  "preserving line breaks. Do not summarise, explain, or add anything.";
/** The vision model rejects very large images; skip OCR past this size. */
const MAX_OCR_IMAGE_BYTES = 8 * 1024 * 1024;
const OCR_TIMEOUT_MS = 60_000;
const PDF_TIMEOUT_MS = 20_000;
/** Below this many non-space chars a PDF counts as scanned, not born-digital. */
const SCANNED_PDF_MAX_CHARS = 20;
const MAX_OCR_PDF_PAGES = 5;

const OcrResponseSchema = Schema.Struct({ response: Schema.String });

/**
 * OCR one image through Workers AI. Best-effort: any failure (no binding,
 * oversize, model error, licence not yet agreed, timeout) logs and yields
 * null, so an upload never fails because OCR did.
 */
const ocrImage = (
  ai: WorkersAiBinding | undefined,
  bytes: Uint8Array,
): Effect.Effect<string | null> => {
  if (ai === undefined || bytes.byteLength > MAX_OCR_IMAGE_BYTES) {
    return Effect.succeed(null);
  }
  return Effect.tryPromise({
    try: () =>
      ai.run(OCR_MODEL, {
        messages: [{ role: "user", content: OCR_PROMPT }],
        image: [...bytes],
      }),
    catch: (cause) => cause,
  }).pipe(
    Effect.timeoutOrElse({
      duration: OCR_TIMEOUT_MS,
      orElse: () => Effect.fail(new Error(`OCR timed out after ${OCR_TIMEOUT_MS}ms`)),
    }),
    Effect.flatMap((result) =>
      Schema.decodeUnknownEffect(OcrResponseSchema)(result).pipe(
        Effect.map((decoded) => capExtracted(decoded.response)),
      ),
    ),
    Effect.catch((cause) =>
      Effect.logWarning("archive:ocr-failed", { cause }).pipe(Effect.as(null)),
    ),
  );
};

type PdfProxy = Awaited<ReturnType<typeof getDocumentProxy>>;

/** OCR the largest embedded image on one scanned page, if it has one. */
const ocrScannedPage = (
  pdf: PdfProxy,
  page: number,
  ai: WorkersAiBinding,
): Effect.Effect<string | null> =>
  Effect.tryPromise({
    try: () => extractImages(pdf, page, { format: "png" }),
    catch: (cause) => cause,
  }).pipe(
    Effect.catch((cause) =>
      Effect.logWarning("archive:pdf-image-extract-failed", { page, cause }).pipe(Effect.as([])),
    ),
    Effect.flatMap((images) => {
      const largest = [...images].sort((a, b) => b.data.byteLength - a.data.byteLength)[0];
      return largest === undefined ? Effect.succeed(null) : ocrImage(ai, largest.data);
    }),
  );

/** OCR the largest embedded image on each of the first few scanned pages. */
const ocrScannedPdf = (
  pdf: PdfProxy,
  totalPages: number,
  ai: WorkersAiBinding,
): Effect.Effect<string | null> =>
  Effect.forEach(
    Array.from({ length: Math.min(totalPages, MAX_OCR_PDF_PAGES) }, (_, index) => index + 1),
    (page) => ocrScannedPage(pdf, page, ai),
    { concurrency: 1 },
  ).pipe(
    Effect.map((texts) =>
      capExtracted(texts.filter((text): text is string => text !== null).join("\n\n")),
    ),
  );

/**
 * PDF text: the embedded text layer via unpdf; a near-empty layer means a
 * scanned PDF, so fall back to OCR of its page images when AI is bound.
 * Best-effort throughout — failures log and yield whatever text exists.
 */
const extractPdf = (
  bytes: Uint8Array,
  ai: WorkersAiBinding | undefined,
): Effect.Effect<string | null> =>
  Effect.gen(function* () {
    const pdf = yield* Effect.tryPromise({
      // unpdf/pdf.js may detach the buffer; hand it a copy so the upload
      // bytes stay intact for hashing and the R2 put.
      try: () => getDocumentProxy(new Uint8Array(bytes)),
      catch: (cause) => cause,
    });
    const { totalPages, text } = yield* Effect.tryPromise({
      try: () => extractPdfText(pdf, { mergePages: true }),
      catch: (cause) => cause,
    });
    const embedded = capExtracted(text);
    const nonSpaceChars = text.replaceAll(/\s/g, "").length;
    if (nonSpaceChars >= SCANNED_PDF_MAX_CHARS || ai === undefined) return embedded;
    const ocr = yield* ocrScannedPdf(pdf, totalPages, ai);
    return ocr ?? embedded;
  }).pipe(
    Effect.timeoutOrElse({
      duration: PDF_TIMEOUT_MS + MAX_OCR_PDF_PAGES * OCR_TIMEOUT_MS,
      orElse: () => Effect.fail(new Error("PDF extraction timed out")),
    }),
    Effect.catch((cause) =>
      Effect.logWarning("archive:pdf-extract-failed", { cause }).pipe(Effect.as(null)),
    ),
  );

const IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

/**
 * Searchable text for an upload: plain-text formats as-is, PDF text layer
 * (OCR for scans), OCR for images. Never fails — extraction problems log
 * and the document simply searches by metadata only.
 */
export const extractDocumentText = (
  bytes: Uint8Array,
  mime: string,
  ai: WorkersAiBinding | undefined,
): Effect.Effect<string | null> => {
  if (mime === "application/pdf") return extractPdf(bytes, ai);
  if (IMAGE_MIMES.has(mime)) return ocrImage(ai, bytes);
  return Effect.succeed(extractPlainText(mime, bytes));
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
