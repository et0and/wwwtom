import { Effect, Option, Schema } from "effect";

/**
 * A bookmark id is a UUIDv4 minted by the api with `crypto.randomUUID()`.
 * Branding keeps a raw string from reaching a KV key by accident.
 */
export const BookmarkId = Schema.String.pipe(
  Schema.check(Schema.isUUID(4)),
  Schema.brand("BookmarkId"),
);
export type BookmarkId = typeof BookmarkId.Type;

const MAX_URL_LENGTH = 2048;
const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 500;
const MAX_TAGS = 8;

/** An http(s) URL with no embedded credentials, capped at 2048 characters. */
export const isBookmarkUrl = (value: string): boolean => {
  if (value.length === 0 || value.length > MAX_URL_LENGTH) return false;
  const parsed = Schema.decodeOption(Schema.URLFromString)(value);
  return (
    Option.isSome(parsed) &&
    (parsed.value.protocol === "http:" || parsed.value.protocol === "https:") &&
    parsed.value.username === "" &&
    parsed.value.password === ""
  );
};

/**
 * A tag after normalization: lowercase, trimmed, `^[a-z0-9-]{1,24}$`.
 * Stored tags always match; raw input is normalized before it reaches KV.
 */
export const BookmarkTagSchema = Schema.String.pipe(
  Schema.check(Schema.isPattern(/^[a-z0-9-]{1,24}$/)),
);

export const BookmarkTagsSchema = Schema.Array(BookmarkTagSchema).pipe(
  Schema.check(Schema.isMaxLength(MAX_TAGS)),
);

/**
 * Normalize raw tag input: trim, lowercase, drop blanks, dedupe. Returns
 * `undefined` when a tag or the final count fails the stored-tag contract,
 * so the caller can answer 400 instead of writing bad data.
 */
export const prepareBookmarkTags = (
  tags: ReadonlyArray<string>,
): ReadonlyArray<string> | undefined => {
  const normalized = Array.from(
    new Set(tags.map((tag) => tag.trim().toLowerCase()).filter((tag) => tag.length > 0)),
  );
  return Option.getOrUndefined(Schema.decodeOption(BookmarkTagsSchema)(normalized));
};

const BookmarkUrlSchema = Schema.String.pipe(
  Schema.check(
    Schema.makeFilter(isBookmarkUrl, {
      message: "Must be an http(s) URL without credentials, 2048 characters or fewer",
    }),
  ),
);

const BookmarkTitleSchema = Schema.Trim.pipe(
  Schema.check(Schema.isMinLength(1), Schema.isMaxLength(MAX_TITLE_LENGTH)),
);

const BookmarkDescriptionSchema = Schema.String.pipe(
  Schema.check(Schema.isMaxLength(MAX_DESCRIPTION_LENGTH)),
);

export const BookmarkRecordSchema = Schema.Struct({
  id: BookmarkId,
  url: BookmarkUrlSchema,
  title: BookmarkTitleSchema,
  description: Schema.NullOr(BookmarkDescriptionSchema),
  tags: BookmarkTagsSchema,
  isPublic: Schema.Boolean,
  isPinned: Schema.Boolean,
  createdAt: Schema.String,
  updatedAt: Schema.String,
  archivedAt: Schema.NullOr(Schema.String),
});
export type BookmarkRecord = typeof BookmarkRecordSchema.Type;

export const PublicBookmarkSchema = BookmarkRecordSchema;
export type PublicBookmark = typeof PublicBookmarkSchema.Type;

export const ManagedBookmarkSchema = Schema.Struct({
  ...BookmarkRecordSchema.fields,
  opens: Schema.Finite,
});
export type ManagedBookmark = typeof ManagedBookmarkSchema.Type;

/** Body for `POST /internal/links`; the api stamps id and timestamps. */
export const CreateBookmarkInput = Schema.Struct({
  url: BookmarkUrlSchema,
  title: BookmarkTitleSchema,
  description: Schema.NullOr(BookmarkDescriptionSchema).pipe(
    Schema.withDecodingDefault(Effect.succeed(null)),
  ),
  tags: Schema.Array(Schema.String).pipe(Schema.withDecodingDefault(Effect.succeed([]))),
  isPublic: Schema.Boolean.pipe(Schema.withDecodingDefault(Effect.succeed(false))),
  isPinned: Schema.Boolean.pipe(Schema.withDecodingDefault(Effect.succeed(false))),
});
export type CreateBookmarkInput = typeof CreateBookmarkInput.Type;

/** Body for `PUT /internal/links/:id`; `archived` toggles `archivedAt`. */
export const UpdateBookmarkInput = Schema.Struct({
  url: BookmarkUrlSchema,
  title: BookmarkTitleSchema,
  description: Schema.NullOr(BookmarkDescriptionSchema),
  tags: Schema.Array(Schema.String),
  isPublic: Schema.Boolean,
  isPinned: Schema.Boolean,
  archived: Schema.Boolean,
});
export type UpdateBookmarkInput = typeof UpdateBookmarkInput.Type;

/** Metadata scraped from a page for the create dialog. */
export const BookmarkPreviewSchema = Schema.Struct({
  title: Schema.String,
  description: Schema.NullOr(Schema.String),
});
export type BookmarkPreview = typeof BookmarkPreviewSchema.Type;

/** JSON codec for the KV record, so a corrupt value decodes to `None`. */
export const BookmarkRecordJson = Schema.fromJsonString(BookmarkRecordSchema);
