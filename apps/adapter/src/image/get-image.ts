import { Elysia } from "elysia";
import { Effect, Schema } from "effect";
import { HttpStatus } from "@tom/constants/http";
import { ImageError } from "@tom/types/errors";
import {
  logApiFailure,
  logContextFromRequest,
  runEffect,
  toProblemResponse,
} from "@tom/utils/worker";
import { ProblemType } from "@tom/constants/problem";

const ALLOWED_DOMAINS = ["cdn.tom.so"];

/**
 * Photon allocates width x height x 4 bytes, so both dimensions are bounded:
 * a tall source image would otherwise multiply an otherwise reasonable width.
 * The source byte cap keeps a compressed image from decoding without limit.
 */
const MAX_DIMENSION = 2048;
const MIN_DIMENSION = 1;
const MAX_SOURCE_BYTES = 10 * 1024 * 1024;

/** Query numbers arrive as strings; the bounds reject out-of-range input at the boundary. */
const ImageNumber = Schema.Union([Schema.Finite, Schema.FiniteFromString]);

const Width = Schema.decodeTo(
  Schema.Int.check(Schema.isBetween({ minimum: MIN_DIMENSION, maximum: MAX_DIMENSION })),
)(ImageNumber);

const Quality = Schema.decodeTo(Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 100 })))(
  ImageNumber,
);

const ImageQuerySchema = Schema.Struct({
  url: Schema.String,
  width: Schema.optional(Width),
  quality: Schema.optional(Quality),
  format: Schema.optional(
    Schema.Union([Schema.Literal("jpeg"), Schema.Literal("png"), Schema.Literal("webp")]),
  ),
});

const imageQuerySchema = Schema.toStandardSchemaV1(ImageQuerySchema);

const toImageError = (status: number, message: string, cause?: unknown): ImageError => {
  const fields = cause === undefined ? {} : { cause };
  return new ImageError({ status, message, ...fields });
};

/** `Content-Length` in bytes, or null when the upstream omits or mangles it. */
const responseBytes = (response: Response): number | null => {
  const raw = response.headers.get("content-length");
  if (raw === null) return null;
  const bytes = Number(raw);
  return Number.isFinite(bytes) ? bytes : null;
};

export const resizeImageRoute = new Elysia().get(
  "/image",
  ({ query, request }) => {
    const width = query.width ?? 800;
    const quality = query.quality ?? 85;
    const requestedFormat = query.format;

    const validateUrl = (urlStr: string): Effect.Effect<URL, ImageError> =>
      Effect.gen(function* () {
        const parsed = yield* Effect.fromOption(
          Schema.decodeOption(Schema.URLFromString)(urlStr),
          () => toImageError(HttpStatus.BadRequest, "Invalid URL"),
        );

        if (
          !ALLOWED_DOMAINS.includes(parsed.hostname) ||
          parsed.protocol !== "https:" ||
          parsed.port !== ""
        ) {
          return yield* toImageError(HttpStatus.Forbidden, "Domain not allowed");
        }

        return parsed;
      });

    const fetchImage = (validUrl: URL) =>
      Effect.tryPromise({
        try: () => fetch(validUrl, { redirect: "manual" }),
        catch: (cause) =>
          toImageError(HttpStatus.InternalServerError, "Failed to fetch image", cause),
      }).pipe(
        Effect.filterOrFail(
          (res) => res.ok,
          () => toImageError(HttpStatus.InternalServerError, "Failed to fetch image"),
        ),
        Effect.filterOrFail(
          (res) => {
            const declared = responseBytes(res);
            return declared === null || declared <= MAX_SOURCE_BYTES;
          },
          () => toImageError(HttpStatus.PayloadTooLarge, "Image is too large"),
        ),
      );

    const processImage = (response: Response) =>
      Effect.gen(function* () {
        const buffer = yield* Effect.tryPromise({
          try: () => response.arrayBuffer(),
          catch: (cause) =>
            toImageError(HttpStatus.InternalServerError, "Failed to read image data", cause),
        });

        if (buffer.byteLength > MAX_SOURCE_BYTES) {
          return yield* toImageError(HttpStatus.PayloadTooLarge, "Image is too large");
        }

        // Load the Photon WASM image processor lazily so it stays out of the
        // adapter's cold-start module graph (the /image route is its only user).
        const { PhotonImage, resize, SamplingFilter } = yield* Effect.tryPromise({
          try: () => import("@cf-wasm/photon"),
          catch: (cause) =>
            toImageError(HttpStatus.InternalServerError, "Failed to load image processor", cause),
        });

        return yield* Effect.try({
          try: () => {
            const originalFormat = response.headers.get("content-type");
            const photonImage = PhotonImage.new_from_byteslice(new Uint8Array(buffer));

            // Preserve the aspect ratio while keeping both output dimensions
            // inside the allocation bound.
            const sourceWidth = photonImage.get_width();
            const sourceHeight = photonImage.get_height();
            const scale = Math.min(width / sourceWidth, MAX_DIMENSION / sourceHeight);
            const targetWidth = Math.max(MIN_DIMENSION, Math.round(sourceWidth * scale));
            const targetHeight = Math.max(MIN_DIMENSION, Math.round(sourceHeight * scale));
            const resizedImage = resize(
              photonImage,
              targetWidth,
              targetHeight,
              SamplingFilter.Lanczos3,
            );

            const format = requestedFormat || originalFormat?.split("/")[1] || "jpeg";
            const encoded =
              format === "png"
                ? { buffer: resizedImage.get_bytes(), contentType: "image/png" }
                : format === "webp"
                  ? { buffer: resizedImage.get_bytes_webp(), contentType: "image/webp" }
                  : { buffer: resizedImage.get_bytes_jpeg(quality), contentType: "image/jpeg" };

            return new Response(new Uint8Array(encoded.buffer), {
              headers: {
                "Content-Type": encoded.contentType,
                "Cache-Control": "public, max-age=31536000, immutable",
              },
            });
          },
          catch: (cause) =>
            toImageError(HttpStatus.InternalServerError, "Failed to process image", cause),
        });
      });

    const program = validateUrl(query.url).pipe(
      Effect.tap(() =>
        Effect.logInfo(
          `image:request url=${query.url} width=${width} quality=${quality} format=${requestedFormat ?? ""}`,
        ),
      ),
      Effect.flatMap(fetchImage),
      Effect.flatMap(processImage),
      Effect.tap((response) =>
        Effect.logDebug(
          `image:success contentType=${response.headers.get("content-type")} width=${width}`,
        ),
      ),
      Effect.catch(
        Effect.fn("imageErrorHandler")(function* (error: ImageError) {
          yield* logApiFailure("image:error", error.status, error.cause);
          if (error.status === HttpStatus.BadRequest) {
            return toProblemResponse(error.status, error.message, {
              type: ProblemType.Validation,
            });
          }
          if (error.status === HttpStatus.Forbidden) {
            return toProblemResponse(error.status, error.message, {
              type: ProblemType.Forbidden,
            });
          }
          return toProblemResponse(error.status, error.message);
        }),
      ),
    );

    return runEffect(program, logContextFromRequest(request, "tom-adapter"));
  },
  {
    query: imageQuerySchema,
    detail: { description: "Resize and re-encode images from cdn.tom.so", tags: ["images"] },
  },
);
