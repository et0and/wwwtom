import { Effect, Layer, Schema } from "effect";
import {
  ArchiveDocumentListSchema,
  ArchiveDocumentPatchSchema,
  ArchiveDocumentSchema,
  ArchiveSortSchema,
  ArchiveStatsSchema,
  ArchiveTagSummarySchema,
} from "@tom/schemas/archive";
import { healthResponseSchema } from "@tom/schemas/health";
import { ArchiveError, SecretsError } from "@tom/types/errors";
import { HttpStatus } from "@tom/constants/http";
import { ProblemType } from "@tom/constants/problem";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";
import { timingSafeEqual } from "@tom/utils/auth";
import type { CloudflareEnv, WorkersAiBinding } from "@tom/utils/config";
import { Env } from "@tom/utils/env";
import { ArchiveD1BindingPort } from "@tom/utils/archive-d1-binding-port";
import { ArchiveR2BindingPort } from "@tom/utils/archive-r2-binding-port";
import {
  attachRequestContext,
  attachRequestEnv,
  logContextFromRequest,
  problemTypeForStatus,
  runEffect,
  sendErrorAlert,
  toProblemResponse,
} from "@tom/utils/worker";
import { beginRequest } from "@tom/utils/request-context";
import { logLevelFromEnv } from "@tom/utils/logging";
import { archiveFailure } from "./records";
import { archiveStats, getDocument, listDocuments, listTags } from "./operations";
import { createDocument, deleteDocument, documentFile, updateDocument } from "./commands";
import { decodeUpload, jsonResponse, requireArchiveD1, requireArchiveR2 } from "./shared";

/**
 * Document archive Worker: Effect only, no Elysia. Internal-only — the
 * adapter authorises Tom's admin session and presents the internal token;
 * every route except `/health` fails closed without it. Metadata in D1
 * (`ARCHIVE_D1`), bytes in R2 (`ARCHIVE_FILES`).
 */

const INLINE_MIMES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "text/plain",
  "text/markdown",
  "text/csv",
]);

const requireInternalToken = (request: Request) =>
  Effect.gen(function* () {
    const env = yield* Env;
    const expected = env.INTERNAL_API_TOKEN;
    const provided = request.headers.get(INTERNAL_TOKEN_HEADER);
    if (!expected || !provided || !timingSafeEqual(provided, expected)) {
      yield* Effect.logWarning("archive:internal-auth-failed", {
        path: new URL(request.url).pathname,
        hasToken: provided !== null,
      });
      return yield* archiveFailure("Unauthorized", HttpStatus.Unauthorized, "internal_auth");
    }
  });

const pageParam = (url: URL, name: string, fallback: number, max: number): number => {
  const raw = Number(url.searchParams.get(name));
  if (!Number.isInteger(raw) || raw < 1) return fallback;
  return Math.min(raw, max);
};

type ArchiveDb = NonNullable<CloudflareEnv["ARCHIVE_D1"]>;

const collectionRoute = (
  request: Request,
  url: URL,
  db: ArchiveDb,
  ai: WorkersAiBinding | undefined,
) =>
  Effect.gen(function* () {
    if (request.method === "GET") {
      const sort = yield* Schema.decodeUnknownEffect(ArchiveSortSchema)(
        url.searchParams.get("sort") ?? "created",
      ).pipe(
        Effect.mapError(() =>
          archiveFailure("Invalid sort", HttpStatus.BadRequest, "list_documents"),
        ),
      );
      const result = yield* listDocuments(db, {
        query: url.searchParams.get("q")?.trim() ?? "",
        tag: url.searchParams.get("tag")?.trim() ?? "",
        page: pageParam(url, "page", 1, 10_000),
        limit: pageParam(url, "limit", 50, 200),
        sort,
      });
      return jsonResponse(ArchiveDocumentListSchema, result);
    }
    if (request.method === "POST") {
      const r2 = yield* requireArchiveR2;
      const upload = yield* decodeUpload(request);
      const document = yield* createDocument(db, r2, upload, ai);
      return jsonResponse(ArchiveDocumentSchema, document, HttpStatus.Created);
    }
    return yield* archiveFailure("Not found", HttpStatus.NotFound, "route");
  });

const itemRoute = (request: Request, db: ArchiveDb, id: string) =>
  Effect.gen(function* () {
    if (request.method === "GET") {
      return jsonResponse(ArchiveDocumentSchema, yield* getDocument(db, id));
    }
    if (request.method === "PUT") {
      const body = yield* Effect.tryPromise({
        try: () => request.json(),
        catch: () =>
          archiveFailure("Malformed request body", HttpStatus.BadRequest, "update_document"),
      });
      const patch = yield* Schema.decodeUnknownEffect(ArchiveDocumentPatchSchema)(body).pipe(
        Effect.mapError(() =>
          archiveFailure("Invalid document patch", HttpStatus.BadRequest, "update_document"),
        ),
      );
      return jsonResponse(ArchiveDocumentSchema, yield* updateDocument(db, id, patch));
    }
    if (request.method === "DELETE") {
      const r2 = yield* requireArchiveR2;
      yield* deleteDocument(db, r2, id);
      return new Response(null, {
        status: HttpStatus.NoContent,
        headers: { "Cache-Control": "private, no-store" },
      });
    }
    return yield* archiveFailure("Not found", HttpStatus.NotFound, "route");
  });

const fileRoute = (url: URL, db: ArchiveDb, id: string) =>
  Effect.gen(function* () {
    const r2 = yield* requireArchiveR2;
    const { document, object } = yield* documentFile(db, r2, id);
    const inline = url.searchParams.get("inline") === "1" && INLINE_MIMES.has(document.mime);
    const body =
      object.body ??
      (yield* Effect.tryPromise({
        try: () => object.arrayBuffer(),
        catch: (cause) =>
          archiveFailure(
            "Could not read document file",
            HttpStatus.InternalServerError,
            "document_file",
            cause,
          ),
      }));
    return new Response(body, {
      headers: {
        "Content-Type": document.mime,
        "Content-Length": String(document.size),
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${document.filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox",
      },
    });
  });

const route = (request: Request, ai: WorkersAiBinding | undefined) =>
  Effect.gen(function* () {
    const url = new URL(request.url);
    const segments = url.pathname.split("/").filter((segment) => segment !== "");

    if (request.method === "GET" && segments.length === 1 && segments[0] === "health") {
      return jsonResponse(healthResponseSchema, {
        status: "healthy" as const,
        timestamp: Date.now(),
      });
    }

    yield* requireInternalToken(request);
    const db = yield* requireArchiveD1;

    if (segments[0] === "documents" && segments.length === 1) {
      return yield* collectionRoute(request, url, db, ai);
    }
    if (segments[0] === "documents" && segments.length === 2) {
      return yield* itemRoute(request, db, decodeURIComponent(segments[1] ?? ""));
    }
    if (
      request.method === "GET" &&
      segments[0] === "documents" &&
      segments.length === 3 &&
      segments[2] === "file"
    ) {
      return yield* fileRoute(url, db, decodeURIComponent(segments[1] ?? ""));
    }
    if (request.method === "GET" && segments.length === 1 && segments[0] === "tags") {
      return jsonResponse(Schema.Array(ArchiveTagSummarySchema), yield* listTags(db));
    }
    if (request.method === "GET" && segments.length === 1 && segments[0] === "stats") {
      return jsonResponse(ArchiveStatsSchema, yield* archiveStats(db));
    }
    return yield* archiveFailure("Not found", HttpStatus.NotFound, "route");
  });

const problemFor = (error: ArchiveError, env: CloudflareEnv): Response => {
  if (error.status < HttpStatus.InternalServerError) {
    return toProblemResponse(error.status, error.message, {
      type: problemTypeForStatus(error.status) ?? ProblemType.AboutBlank,
    });
  }
  sendErrorAlert(env, "Archive request failed", error, { status: error.status });
  return toProblemResponse(HttpStatus.InternalServerError, "Internal server error");
};

/** The fetch handler, factored out so tests and tear drive the real thing. */
export const makeArchiveHandler =
  (env: CloudflareEnv) =>
  async (request: Request): Promise<Response> => {
    const set = { headers: {} as Record<string, string | number> };
    const { requestId, otel } = await beginRequest(attachRequestEnv(request, env), set);
    attachRequestContext(request, {
      requestId,
      logLevel: logLevelFromEnv(env),
      ...(otel && { otel }),
    });
    const response = await runEffect(
      route(request, env.AI).pipe(
        Effect.provide(
          Layer.mergeAll(
            ArchiveD1BindingPort.layer(env),
            ArchiveR2BindingPort.layer(env),
            Env.layer(env),
          ),
        ),
        Effect.catch((error: ArchiveError | SecretsError) => {
          const failure = Schema.is(ArchiveError)(error)
            ? error
            : archiveFailure("Internal server error", 500, "env", error);
          return Effect.logWarning("archive:request-failed", {
            operation: failure.operation,
            status: failure.status,
          }).pipe(Effect.as(problemFor(failure, env)));
        }),
        Effect.catchCause((cause) =>
          Effect.logError("archive:unhandled", cause).pipe(
            Effect.as(
              problemFor(archiveFailure("Internal server error", 500, "unhandled", cause), env),
            ),
          ),
        ),
      ),
      logContextFromRequest(request, "tom-archive"),
    );
    const headers = new Headers(response.headers);
    headers.set("x-request-id", requestId);
    return new Response(response.body, { status: response.status, headers });
  };

const worker = {
  fetch: (request: Request, env: CloudflareEnv) => makeArchiveHandler(env)(request),
};

export default worker;
