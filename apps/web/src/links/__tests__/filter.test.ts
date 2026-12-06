import { describe, expect, it } from "vitest";
import { Schema } from "effect";
import { BookmarkId, type ManagedBookmark } from "@tom/schemas/bookmarks";
import { applyManagerView, managerTags, parseTagInput, type ManagerView } from "../filter";

const id = (value: string): BookmarkId => Schema.decodeSync(BookmarkId)(value);

const bookmark = (
  overrides: Partial<ManagedBookmark> & Pick<ManagedBookmark, "id" | "title">,
): ManagedBookmark => ({
  url: "https://example.com",
  description: null,
  tags: [],
  isPublic: true,
  isPinned: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  archivedAt: null,
  opens: 0,
  ...overrides,
});

const rows: ManagedBookmark[] = [
  bookmark({
    id: id("11111111-1111-4111-8111-111111111111"),
    title: "Pinned design",
    url: "https://www.example.com/pinned",
    description: "The newest pinned bookmark",
    tags: ["design", "reading"],
    isPinned: true,
    createdAt: "2026-01-03T00:00:00.000Z",
    opens: 1,
  }),
  bookmark({
    id: id("22222222-2222-4222-8222-222222222222"),
    title: "Rust patterns",
    url: "https://rust-lang.org/book",
    description: "A tour of ownership",
    tags: ["rust"],
    isPublic: false,
    createdAt: "2026-01-02T00:00:00.000Z",
    opens: 9,
  }),
  bookmark({
    id: id("33333333-3333-4333-8333-333333333333"),
    title: "Cooking",
    url: "https://recipes.example.org/soup",
    description: null,
    tags: ["food", "design"],
    createdAt: "2026-01-05T00:00:00.000Z",
    updatedAt: "2026-01-05T00:00:00.000Z",
    archivedAt: "2026-01-06T00:00:00.000Z",
    opens: 4,
  }),
];

const view = (overrides: Partial<ManagerView> = {}): ManagerView => ({
  search: "",
  tag: null,
  visibility: "all",
  showArchived: false,
  sort: "pinned",
  ...overrides,
});

const titles = (bookmarks: ReadonlyArray<ManagedBookmark>): string[] =>
  bookmarks.map((row) => row.title);

describe("managerTags", () => {
  it("lists each tag once in first-seen order", () => {
    expect(managerTags(rows)).toEqual(["design", "reading", "rust", "food"]);
  });

  it("returns an empty list for an empty library", () => {
    expect(managerTags([])).toEqual([]);
  });
});

describe("parseTagInput", () => {
  it("splits on commas and drops blank entries", () => {
    expect(parseTagInput(" design, reading ,, ")).toEqual(["design", "reading"]);
  });
});

describe("applyManagerView", () => {
  it("hides archived rows unless asked for them", () => {
    expect(titles(applyManagerView(rows, view()))).toEqual(["Pinned design", "Rust patterns"]);
    expect(titles(applyManagerView(rows, view({ showArchived: true })))).toEqual([
      "Pinned design",
      "Cooking",
      "Rust patterns",
    ]);
  });

  it("filters by visibility", () => {
    expect(titles(applyManagerView(rows, view({ visibility: "public" })))).toEqual([
      "Pinned design",
    ]);
    expect(titles(applyManagerView(rows, view({ visibility: "private" })))).toEqual([
      "Rust patterns",
    ]);
  });

  it("filters by tag", () => {
    expect(titles(applyManagerView(rows, view({ tag: "design" })))).toEqual(["Pinned design"]);
    expect(titles(applyManagerView(rows, view({ tag: "rust" })))).toEqual(["Rust patterns"]);
  });

  it("matches the title, description, url and tags", () => {
    expect(titles(applyManagerView(rows, view({ search: "RUST" })))).toEqual(["Rust patterns"]);
    expect(titles(applyManagerView(rows, view({ search: "ownership" })))).toEqual([
      "Rust patterns",
    ]);
    expect(
      titles(applyManagerView(rows, view({ search: "recipes.example.org", showArchived: true }))),
    ).toEqual(["Cooking"]);
    expect(titles(applyManagerView(rows, view({ search: "reading" })))).toEqual(["Pinned design"]);
  });

  it("sorts pinned first, then newest", () => {
    expect(titles(applyManagerView(rows, view({ sort: "pinned" })))).toEqual([
      "Pinned design",
      "Rust patterns",
    ]);
  });

  it("sorts newest first", () => {
    expect(titles(applyManagerView(rows, view({ sort: "newest", showArchived: true })))).toEqual([
      "Cooking",
      "Pinned design",
      "Rust patterns",
    ]);
  });

  it("sorts by opens descending", () => {
    expect(titles(applyManagerView(rows, view({ sort: "opens" })))).toEqual([
      "Rust patterns",
      "Pinned design",
    ]);
  });

  it("keeps the input order when rows tie", () => {
    const tied = [
      bookmark({ id: id("44444444-4444-4444-8444-444444444444"), title: "First" }),
      bookmark({ id: id("55555555-5555-4555-8555-555555555555"), title: "Second" }),
    ];
    expect(titles(applyManagerView(tied, view({ sort: "pinned" })))).toEqual(["First", "Second"]);
    expect(titles(applyManagerView(tied, view({ sort: "newest" })))).toEqual(["First", "Second"]);
    expect(titles(applyManagerView(tied, view({ sort: "opens" })))).toEqual(["First", "Second"]);
  });
});
