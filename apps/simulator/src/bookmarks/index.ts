import { Elysia } from "elysia";
import { Option, Schema } from "effect";
import {
  BookmarkId,
  CreateBookmarkInput,
  UpdateBookmarkInput,
  type BookmarkRecord,
} from "@tom/schemas/bookmarks";

const SEED_TIME = "2026-01-01T00:00:00.000Z";

const bookmarkId = (value: string): BookmarkId => Schema.decodeSync(BookmarkId)(value);

const PUBLIC_BOOKMARK_ID = bookmarkId("11111111-1111-4111-8111-111111111111");
const PRIVATE_BOOKMARK_ID = bookmarkId("22222222-2222-4222-8222-222222222222");

const fixture = (id: BookmarkId, title: string, isPublic: boolean): BookmarkRecord => ({
  id,
  url: "https://example.com/fixture",
  title,
  description: null,
  tags: ["test"],
  isPublic,
  isPinned: false,
  createdAt: SEED_TIME,
  updatedAt: SEED_TIME,
  archivedAt: null,
});

/** In-memory fixture store; the adapter's `/b` and bookmark reads hit it. */
const bookmarks = new Map<BookmarkId, BookmarkRecord>([
  [PUBLIC_BOOKMARK_ID, fixture(PUBLIC_BOOKMARK_ID, "Fixture", true)],
  [PRIVATE_BOOKMARK_ID, fixture(PRIVATE_BOOKMARK_ID, "Private fixture", false)],
]);

const opens = new Map<BookmarkId, number>();

const newestFirst = (a: BookmarkRecord, b: BookmarkRecord): number =>
  Number(b.isPinned) - Number(a.isPinned) || b.createdAt.localeCompare(a.createdAt);

const notFound = (): Response =>
  Response.json({ title: "Not found", status: 404 }, { status: 404 });

const decodeId = (value: string) => Schema.decodeOption(BookmarkId)(value);

const bodySchemas = {
  create: Schema.toStandardSchemaV1(CreateBookmarkInput),
  update: Schema.toStandardSchemaV1(UpdateBookmarkInput),
  preview: Schema.toStandardSchemaV1(Schema.Struct({ url: Schema.String })),
};

const listPublicRoute = new Elysia().get(
  "/internal/bookmarks/public",
  () => ({
    bookmarks: [...bookmarks.values()]
      .filter((record) => record.isPublic && record.archivedAt === null)
      .sort(newestFirst),
    truncated: false,
  }),
  { detail: { description: "Simulated public bookmarks", tags: ["bookmarks"] } },
);

const listManagedRoute = new Elysia().get(
  "/internal/links",
  () => ({
    bookmarks: [...bookmarks.values()]
      .sort(newestFirst)
      .map((record) => ({ ...record, opens: opens.get(record.id) ?? 0 })),
    truncated: false,
  }),
  { detail: { description: "Simulated bookmark manager list", tags: ["bookmarks"] } },
);

const createRoute = new Elysia().post(
  "/internal/links",
  ({ body, set }) => {
    const now = new Date().toISOString();
    const record: BookmarkRecord = {
      id: bookmarkId(crypto.randomUUID()),
      url: body.url,
      title: body.title,
      description: body.description,
      tags: body.tags.map((tag) => tag.trim().toLowerCase()),
      isPublic: body.isPublic,
      isPinned: body.isPinned,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
    };
    bookmarks.set(record.id, record);
    set.status = 201;
    return { ...record, opens: 0 };
  },
  {
    body: bodySchemas.create,
    detail: { description: "Simulated bookmark create", tags: ["bookmarks"] },
  },
);

const updateRoute = new Elysia().put(
  "/internal/links/:id",
  ({ body, params }) => {
    const id = decodeId(params.id);
    if (Option.isNone(id)) return notFound();
    const existing = bookmarks.get(id.value);
    if (existing === undefined) return notFound();
    const now = new Date().toISOString();
    const record: BookmarkRecord = {
      ...existing,
      url: body.url,
      title: body.title,
      description: body.description,
      tags: body.tags.map((tag) => tag.trim().toLowerCase()),
      isPublic: body.isPublic,
      isPinned: body.isPinned,
      updatedAt: now,
      archivedAt: body.archived ? (existing.archivedAt ?? now) : null,
    };
    bookmarks.set(record.id, record);
    return { ...record, opens: opens.get(record.id) ?? 0 };
  },
  {
    body: bodySchemas.update,
    detail: { description: "Simulated bookmark update", tags: ["bookmarks"] },
  },
);

const deleteRoute = new Elysia().delete(
  "/internal/links/:id",
  ({ params }) => {
    const id = decodeId(params.id);
    if (Option.isNone(id)) return notFound();
    if (!bookmarks.delete(id.value)) return notFound();
    opens.delete(id.value);
    return { id: id.value };
  },
  { detail: { description: "Simulated bookmark delete", tags: ["bookmarks"] } },
);

const previewRoute = new Elysia().post(
  "/internal/links/preview",
  () => ({ title: "Fixture page", description: "Fixture preview" }),
  { body: bodySchemas.preview, detail: { description: "Simulated preview", tags: ["bookmarks"] } },
);

const resolveRoute = new Elysia().get(
  "/internal/b/:id",
  ({ params }) => {
    const id = decodeId(params.id);
    if (Option.isNone(id)) return notFound();
    const record = bookmarks.get(id.value);
    if (record === undefined || !record.isPublic || record.archivedAt !== null) {
      return notFound();
    }
    opens.set(record.id, (opens.get(record.id) ?? 0) + 1);
    return new Response(null, {
      status: 302,
      headers: {
        Location: record.url,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex",
      },
    });
  },
  { detail: { description: "Simulated bookmark redirect", tags: ["bookmarks"] } },
);

export const bookmarksSimulator = new Elysia({ name: "bookmarks-simulator" })
  .use(listPublicRoute)
  .use(listManagedRoute)
  .use(createRoute)
  .use(updateRoute)
  .use(deleteRoute)
  .use(previewRoute)
  .use(resolveRoute);
