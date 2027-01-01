import { HttpStatus } from "@tom/constants/http";
import {
  ArchiveDocumentListSchema,
  ArchiveDocumentSchema,
  ArchiveStatsSchema,
  ArchiveTagSummarySchema,
  type ArchiveDocument,
  type ArchiveDocumentList,
  type ArchiveDocumentPatch,
  type ArchiveStats,
  type ArchiveTagSummary,
} from "@tom/schemas/archive";
import { HttpError } from "@tom/types/errors";
import { Option, Schema } from "effect";
import { getAdapterBaseUrl } from "~/data/adapter";
import { loadFrameSession } from "~/frame/api";

/**
 * The archive shares the frame's Better Auth session (same adapter, same
 * admin allowlist), so session loading is the frame's, not a copy.
 */
export const loadArchiveSession = loadFrameSession;

export const ARCHIVE_DOCUMENTS_QUERY_KEY = ["archive-documents"] as const;
export const ARCHIVE_TAGS_QUERY_KEY = ["archive-tags"] as const;
export const ARCHIVE_STATS_QUERY_KEY = ["archive-stats"] as const;

const ProblemSchema = Schema.Struct({
  title: Schema.optional(Schema.String),
  detail: Schema.optional(Schema.String),
});

const request = (path: string, init?: RequestInit): Promise<Response> =>
  fetch(`${getAdapterBaseUrl()}${path}`, {
    credentials: "include",
    ...init,
  });

const problemFor = async (response: Response): Promise<HttpError> => {
  const body = await response.text();
  const json = Option.getOrNull(
    Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Json))(body),
  );
  const problem = Option.getOrNull(Schema.decodeUnknownOption(ProblemSchema)(json));
  return new HttpError({
    message: problem?.title ?? problem?.detail ?? `Request failed (${response.status})`,
    status: response.status,
  });
};

const decodeOrThrow = <A, I, J>(schema: Schema.Codec<A, I>, json: J, message: string): A => {
  const decoded = Schema.decodeUnknownOption(schema)(json);
  if (Option.isNone(decoded)) {
    throw new HttpError({ message, status: HttpStatus.BadGateway });
  }
  return decoded.value;
};

const fetchJson = async <A, I>(
  path: string,
  init: RequestInit | undefined,
  schema: Schema.Codec<A, I>,
  message: string,
): Promise<A> => {
  const response = await request(path, init);
  if (!response.ok) throw await problemFor(response);
  const json: unknown = await response.json();
  return decodeOrThrow(schema, json, message);
};

export interface ListDocumentsOptions {
  readonly q?: string | undefined;
  readonly tag?: string | undefined;
  readonly page?: number | undefined;
}

export const listDocuments = (options: ListDocumentsOptions = {}): Promise<ArchiveDocumentList> => {
  const params = new URLSearchParams();
  if (options.q !== undefined && options.q !== "") {
    params.set("q", options.q);
    // Search results rank by relevance; browsing stays newest-first.
    params.set("sort", "relevance");
  }
  if (options.tag !== undefined && options.tag !== "") params.set("tag", options.tag);
  if (options.page !== undefined) params.set("page", String(options.page));
  const query = params.toString();
  return fetchJson(
    `/archive/documents${query === "" ? "" : `?${query}`}`,
    undefined,
    ArchiveDocumentListSchema,
    "The adapter returned an invalid document list",
  );
};

export const uploadDocument = (formData: FormData): Promise<ArchiveDocument> =>
  fetchJson(
    "/archive/documents",
    { method: "POST", body: formData },
    ArchiveDocumentSchema,
    "The adapter returned an invalid document",
  );

export const updateDocument = (id: string, patch: ArchiveDocumentPatch): Promise<ArchiveDocument> =>
  fetchJson(
    `/archive/documents/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    },
    ArchiveDocumentSchema,
    "The adapter returned an invalid document",
  );

export const deleteDocument = async (id: string): Promise<void> => {
  const response = await request(`/archive/documents/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!response.ok) throw await problemFor(response);
};

export const listTags = (): Promise<ReadonlyArray<ArchiveTagSummary>> =>
  fetchJson(
    "/archive/tags",
    undefined,
    Schema.Array(ArchiveTagSummarySchema),
    "The adapter returned an invalid tag list",
  );

export const loadStats = (): Promise<ArchiveStats> =>
  fetchJson(
    "/archive/stats",
    undefined,
    ArchiveStatsSchema,
    "The adapter returned invalid archive stats",
  );

/**
 * Direct adapter URL for a document's bytes, for anchor download/open. The
 * session cookie rides the navigation because the adapter is a trusted
 * cross-site credential target; `inline` asks the archive to serve the file
 * for viewing instead of as an attachment.
 */
export const fileUrl = (id: string, inline = false): string =>
  `${getAdapterBaseUrl()}/archive/documents/${encodeURIComponent(id)}/file${inline ? "?inline=1" : ""}`;
