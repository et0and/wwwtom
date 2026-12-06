import { Elysia } from "elysia";
import { Effect, Option, Schema } from "effect";
import { isBookmarkUrl, type BookmarkPreview } from "@tom/schemas/bookmarks";
import { HttpStatus } from "@tom/constants/http";
import {
  bookmarksError,
  decodeBookmarkBody,
  failBookmarks,
  requireBookmarksAdmin,
  runBookmarks,
} from "./shared";

const PREVIEW_TIMEOUT_MS = 5000;
const PREVIEW_BODY_LIMIT = 200 * 1024;

const PreviewInputSchema = Schema.Struct({ url: Schema.String });

const ipv4Pattern = /^\d{1,3}(\.\d{1,3}){3}$/;

const isPrivateIpv4 = (host: string): boolean => {
  const octets = host.split(".").map(Number);
  const first = octets[0];
  const second = octets[1];
  if (first === undefined || second === undefined) return true;
  return (
    first === 0 ||
    first === 10 ||
    first === 127 ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168) ||
    first >= 224
  );
};

const isPrivateIpv6 = (host: string): boolean => {
  const normalized = host.replace(/^\[/u, "").replace(/\]$/u, "").toLowerCase();
  return (
    normalized === "::" ||
    normalized === "::1" ||
    normalized.startsWith("::ffff:") ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe80")
  );
};

/**
 * Reject loopback, private, link-local and `.local` targets. An admin asking
 * the api to fetch a URL must never reach the worker's own network.
 */
export const isPreviewTargetAllowed = (value: string): boolean => {
  if (!isBookmarkUrl(value)) return false;
  const parsed = Schema.decodeOption(Schema.URLFromString)(value);
  if (Option.isNone(parsed)) return false;
  const host = parsed.value.hostname.toLowerCase().replace(/\.$/u, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) {
    return false;
  }
  if (!host.includes(".") && !host.includes(":")) return false;
  if (ipv4Pattern.test(host)) return !isPrivateIpv4(host);
  if (host.includes(":")) return !isPrivateIpv6(host);
  return true;
};

const ENTITIES = new Map([
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["#39", "'"],
  ["nbsp", " "],
]);

/** Decode the handful of entities a page title uses, in one pass. */
const decodeEntities = (value: string): string =>
  value.replace(
    /&(amp|lt|gt|quot|#39|nbsp);/gu,
    (match, entity: string) => ENTITIES.get(entity) ?? match,
  );

const cleanText = (value: string): string =>
  decodeEntities(
    value
      .replace(/<[^>]*>/gu, " ")
      .replace(/\s+/gu, " ")
      .trim(),
  );

const metaAttribute = (tag: string, name: string): string | undefined =>
  new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, "iu").exec(tag)?.[1];

const metaContent = (html: string, key: "property" | "name", value: string): string | undefined => {
  const tags = html.match(/<meta\b[^>]*>/giu) ?? [];
  const match = tags.find((tag) => metaAttribute(tag, key)?.toLowerCase() === value);
  return match === undefined ? undefined : metaAttribute(match, "content");
};

const extractPreview = (html: string): BookmarkPreview => {
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/iu.exec(html);
  const title = cleanText(titleMatch?.[1] ?? "").slice(0, 200);
  const description = cleanText(
    metaContent(html, "property", "og:description") ??
      metaContent(html, "name", "description") ??
      "",
  ).slice(0, 500);
  return { title, description: description.length === 0 ? null : description };
};

interface PreviewFailure {
  readonly reason: string;
}

const readChunk = async (
  reader: ReadableStreamDefaultReader<Uint8Array>,
  size: number,
  chunks: ReadonlyArray<Uint8Array>,
): Promise<ReadonlyArray<Uint8Array>> => {
  if (size >= PREVIEW_BODY_LIMIT) {
    await reader.cancel().catch(() => undefined);
    return chunks;
  }
  const next = await reader.read();
  if (next.done || next.value === undefined) return chunks;
  const remaining = PREVIEW_BODY_LIMIT - size;
  const bytes = next.value.byteLength > remaining ? next.value.slice(0, remaining) : next.value;
  return readChunk(reader, size + bytes.byteLength, [...chunks, bytes]);
};

const readPreviewBody = (response: Response): Effect.Effect<string, PreviewFailure> =>
  Effect.tryPromise({
    try: async () => {
      const reader = response.body?.getReader();
      if (reader === undefined) return "";
      const chunks = await readChunk(reader, 0, []);
      const decoder = new TextDecoder();
      return (
        chunks.map((chunk) => decoder.decode(chunk, { stream: true })).join("") + decoder.decode()
      );
    },
    catch: () => ({ reason: "Could not read that page" }),
  });

const MAX_PREVIEW_REDIRECTS = 3;

/**
 * Fetch one hop with the target check applied to every URL, so a redirect
 * cannot land the worker on a private address. Redirects are followed by
 * hand up to a small cap.
 */
const fetchPreviewPage = (url: string, hops: number): Effect.Effect<Response, PreviewFailure> =>
  isPreviewTargetAllowed(url)
    ? Effect.gen(function* () {
        const response = yield* Effect.tryPromise({
          try: () =>
            fetch(url, {
              signal: AbortSignal.timeout(PREVIEW_TIMEOUT_MS),
              redirect: "manual",
              headers: { "user-agent": "tom.so bookmark preview" },
            }),
          catch: () => ({ reason: "Could not fetch that URL" }),
        });
        if (response.status < 300 || response.status >= 400) return response;
        const location = response.headers.get("location");
        if (location === null || hops >= MAX_PREVIEW_REDIRECTS) {
          return yield* Effect.fail<PreviewFailure>({
            reason: "That URL redirects too many times",
          });
        }
        const next = yield* Effect.try({
          try: () => new URL(location, url).href,
          catch: () => ({ reason: "That URL redirects to an invalid address" }),
        });
        return yield* fetchPreviewPage(next, hops + 1);
      })
    : Effect.fail<PreviewFailure>({ reason: "That URL cannot be previewed" });

const fetchPreview = (url: string): Effect.Effect<BookmarkPreview, PreviewFailure> =>
  Effect.gen(function* () {
    const response = yield* fetchPreviewPage(url, 0);
    if (!response.ok) {
      return yield* Effect.fail<PreviewFailure>({ reason: "That URL did not return a page" });
    }
    const html = yield* readPreviewBody(response);
    const preview = extractPreview(html);
    if (preview.title.length === 0) {
      return yield* Effect.fail<PreviewFailure>({
        reason: "That page has no title",
      });
    }
    return preview;
  });

export const previewBookmarkRoute = new Elysia().post(
  "/internal/links/preview",
  ({ body, request }) =>
    runBookmarks(
      request,
      Effect.gen(function* () {
        yield* requireBookmarksAdmin(request);
        const input = yield* decodeBookmarkBody(
          PreviewInputSchema,
          body,
          "Invalid preview body",
          "preview_bookmark",
        );
        if (!isPreviewTargetAllowed(input.url)) {
          return yield* failBookmarks(
            "That URL cannot be previewed",
            HttpStatus.BadRequest,
            "preview_bookmark",
          );
        }
        return yield* fetchPreview(input.url).pipe(
          Effect.mapError((failure) =>
            bookmarksError(failure.reason, HttpStatus.UnprocessableEntity, "preview_bookmark"),
          ),
        );
      }),
    ),
  { detail: { description: "Fetch a page title and description", tags: ["bookmarks"] } },
);
