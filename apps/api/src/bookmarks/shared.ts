import { Effect, Option, Schema } from "effect";
import { BookmarkId, BookmarkRecordJson, type BookmarkRecord } from "@tom/schemas/bookmarks";
import { HttpStatus } from "@tom/constants/http";
import { CmsError, HttpError } from "@tom/types/errors";
import { isAdminEmail, parseAdminEmails } from "@tom/utils/auth";
import {
  type BookmarksKvBinding,
  type ResolvedCloudflareEnv,
  tenantFromValue,
} from "@tom/utils/config";
import { Env } from "@tom/utils/env";
import { getRequestEnv, logContextFromRequest, runEffect } from "@tom/utils/worker";

import { createAuthFromEnv, requireSession } from "../auth/operations";

const RECORD_PREFIX = "bookmark:";
const OPENS_PREFIX = "opens:";

const recordKey = (id: BookmarkId): string => `${RECORD_PREFIX}${id}`;

const opensKey = (id: BookmarkId): string => `${OPENS_PREFIX}${id}`;

export const bookmarksError = (
  message: string,
  status: number,
  operation: string,
  cause?: unknown,
): CmsError =>
  new CmsError({
    message,
    status,
    operation,
    ...(cause !== undefined && { cause }),
  });

/** Fail with a bookmarks CmsError, which the worker onError maps by status. */
export const failBookmarks = (
  message: string,
  status: number,
  operation: string,
): Effect.Effect<never, CmsError> => Effect.fail(bookmarksError(message, status, operation));

/** Fail closed when the bookmarks KV binding is missing. */
export const requireBookmarksKv = (
  kv: BookmarksKvBinding | undefined,
): Effect.Effect<BookmarksKvBinding, CmsError> =>
  kv === undefined
    ? Effect.fail(bookmarksError("Bookmarks storage not configured", 500, "bookmarks_kv"))
    : Effect.succeed(kv);

const kvGet = (kv: BookmarksKvBinding, key: string): Effect.Effect<string | null, CmsError> =>
  Effect.tryPromise({
    try: () => kv.get(key),
    catch: (cause) => bookmarksError("Bookmarks read failed", 500, "bookmarks_kv_get", cause),
  });

const kvPut = (kv: BookmarksKvBinding, key: string, value: string): Effect.Effect<void, CmsError> =>
  Effect.tryPromise({
    try: () => kv.put(key, value),
    catch: (cause) => bookmarksError("Bookmarks write failed", 500, "bookmarks_kv_put", cause),
  });

const kvDelete = (kv: BookmarksKvBinding, key: string): Effect.Effect<void, CmsError> =>
  Effect.tryPromise({
    try: () => kv.delete(key),
    catch: (cause) => bookmarksError("Bookmarks delete failed", 500, "bookmarks_kv_delete", cause),
  });

const decodeRecord = (raw: string): BookmarkRecord | undefined =>
  Option.getOrUndefined(Schema.decodeOption(BookmarkRecordJson)(raw));

/** Read one record; a missing or corrupt value reads as absent. */
export const readBookmarkRecord = (
  kv: BookmarksKvBinding,
  id: BookmarkId,
): Effect.Effect<BookmarkRecord | undefined, CmsError> =>
  kvGet(kv, recordKey(id)).pipe(
    Effect.map((raw) => (raw === null ? undefined : decodeRecord(raw))),
  );

export type BookmarkList = {
  readonly records: ReadonlyArray<BookmarkRecord>;
  readonly truncated: boolean;
};

/** All stored records, corrupt values skipped. One `list`, batched gets. */
export const listBookmarkRecords = (
  kv: BookmarksKvBinding,
): Effect.Effect<BookmarkList, CmsError> =>
  Effect.gen(function* () {
    const listed = yield* Effect.tryPromise({
      try: () => kv.list({ prefix: RECORD_PREFIX, limit: 1000 }),
      catch: (cause) => bookmarksError("Bookmarks list failed", 500, "bookmarks_kv_list", cause),
    });
    const values = yield* Effect.forEach(
      listed.keys.map((key) => key.name),
      (key) => kvGet(kv, key),
      { concurrency: 16 },
    );
    return {
      records: values.flatMap((raw) => {
        if (raw === null) return [];
        const record = decodeRecord(raw);
        return record === undefined ? [] : [record];
      }),
      truncated: listed.list_complete === false,
    };
  });

export const putBookmarkRecord = (
  kv: BookmarksKvBinding,
  record: BookmarkRecord,
): Effect.Effect<void, CmsError> =>
  kvPut(kv, recordKey(record.id), Schema.encodeSync(BookmarkRecordJson)(record));

/** Delete the record and its open counter together. */
export const deleteBookmarkRecord = (
  kv: BookmarksKvBinding,
  id: BookmarkId,
): Effect.Effect<void, CmsError> =>
  Effect.all([kvDelete(kv, recordKey(id)), kvDelete(kv, opensKey(id))], {
    discard: true,
  });

export const readOpenCount = (
  kv: BookmarksKvBinding,
  id: BookmarkId,
): Effect.Effect<number, CmsError> =>
  kvGet(kv, opensKey(id)).pipe(
    Effect.map((raw) =>
      Option.getOrElse(Schema.decodeOption(Schema.FiniteFromString)(raw ?? ""), () => 0),
    ),
  );

export const writeOpenCount = (
  kv: BookmarksKvBinding,
  id: BookmarkId,
  count: number,
): Effect.Effect<void, CmsError> => kvPut(kv, opensKey(id), String(count));

export const newBookmarkId = (): BookmarkId => Schema.decodeSync(BookmarkId)(crypto.randomUUID());

/** Pinned first, then newest. Returned as a new array. */
export const sortBookmarks = <T extends { readonly isPinned: boolean; readonly createdAt: string }>(
  rows: ReadonlyArray<T>,
): ReadonlyArray<T> =>
  [...rows].sort(
    (a, b) => Number(b.isPinned) - Number(a.isPinned) || b.createdAt.localeCompare(a.createdAt),
  );

/** Decode an Elysia body at the route boundary; invalid input maps to 400. */
export const decodeBookmarkBody = <A, I, B>(
  schema: Schema.Codec<A, I>,
  input: B,
  message: string,
  operation: string,
): Effect.Effect<A, CmsError> =>
  Schema.decodeUnknownEffect(schema)(input).pipe(
    Effect.mapError((cause) => bookmarksError(message, HttpStatus.BadRequest, operation, cause)),
  );

/** Decode the `:id` param. Admin routes answer 400, the public resolve 404. */
export const decodeBookmarkIdParam = (
  value: string,
  status: number,
  operation: string,
): Effect.Effect<BookmarkId, CmsError> =>
  Effect.fromOption(Schema.decodeOption(BookmarkId)(value)).pipe(
    Effect.mapError(() => bookmarksError("Invalid bookmark id", status, operation)),
  );

export const requireBookmarksAdmin = (
  request: Request,
): Effect.Effect<BookmarksAdminContext, CmsError, Env> =>
  Effect.gen(function* () {
    const env = yield* Env;
    const kv = yield* requireBookmarksKv(env.BOOKMARKS_KV);
    const auth = yield* createAuthFromEnv(env);
    const session = yield* requireSession(auth, request.headers);
    const email = Option.filter(Option.fromNullishOr(session.user.email), Schema.is(Schema.String));
    if (
      Option.isNone(email) ||
      !isAdminEmail(email.value, parseAdminEmails(env.CMS_ADMIN_EMAILS))
    ) {
      return yield* bookmarksError("Forbidden", HttpStatus.Forbidden, "bookmarks_auth");
    }
    return { env, kv, actor: email.value };
  });

export type BookmarksAdminContext = {
  readonly env: ResolvedCloudflareEnv;
  readonly kv: BookmarksKvBinding;
  readonly actor: string;
};

/** Run a bookmarks effect with request env and logging. */
export const runBookmarks = <A>(
  request: Request,
  effect: Effect.Effect<A, CmsError, Env>,
): Promise<A> =>
  runEffect(
    effect.pipe(
      Effect.provide(Env.layer(getRequestEnv(request))),
      Effect.mapError((cause) =>
        Schema.is(CmsError)(cause)
          ? cause
          : bookmarksError("Failed to load configuration", 500, "bookmarks_config", cause),
      ),
    ),
    logContextFromRequest(request, "tom-api"),
  );

/**
 * Bookmarks are Tom's. Sophie's adapter and api never expose them; local dev
 * and tests run without TENANT and keep the legacy shared behavior.
 */
export const requireBookmarksTenant = (request: Request): void => {
  if (tenantFromValue(getRequestEnv(request).TENANT) === "sophie") {
    throw new HttpError({ status: HttpStatus.NotFound, message: "Not found" });
  }
};
