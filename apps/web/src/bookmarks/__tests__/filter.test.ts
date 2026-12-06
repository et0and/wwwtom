import { describe, expect, it } from "vitest";
import { Schema } from "effect";
import { BookmarkId, type PublicBookmark } from "@tom/schemas/bookmarks";
import { bookmarkHost, bookmarkTags, filterBookmarks } from "../filter";

const id = (value: string): BookmarkId => Schema.decodeSync(BookmarkId)(value);

const bookmark = (
  overrides: Partial<PublicBookmark> & Pick<PublicBookmark, "id" | "title">,
): PublicBookmark => ({
  url: "https://example.com",
  description: null,
  tags: [],
  isPublic: true,
  isPinned: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  archivedAt: null,
  ...overrides,
});

const rows: PublicBookmark[] = [
  bookmark({
    id: id("11111111-1111-4111-8111-111111111111"),
    title: "Pinned note",
    url: "https://www.example.com/pinned",
    description: "The newest pinned bookmark",
    tags: ["design", "reading"],
    isPinned: true,
  }),
  bookmark({
    id: id("22222222-2222-4222-8222-222222222222"),
    title: "Rust patterns",
    url: "https://rust-lang.org/book",
    description: "A tour of ownership",
    tags: ["rust"],
  }),
  bookmark({
    id: id("33333333-3333-4333-8333-333333333333"),
    title: "Cooking",
    url: "https://recipes.example.org/soup",
    description: null,
    tags: ["food", "design"],
  }),
];

describe("bookmarkTags", () => {
  it("lists each tag once in first-seen order", () => {
    expect(bookmarkTags(rows)).toEqual(["design", "reading", "rust", "food"]);
  });

  it("returns an empty list for an empty library", () => {
    expect(bookmarkTags([])).toEqual([]);
  });
});

describe("filterBookmarks", () => {
  it("passes every row through when the filter is empty", () => {
    expect(filterBookmarks(rows, { search: "", tag: null })).toEqual(rows);
  });

  it("matches the title case-insensitively", () => {
    const matches = filterBookmarks(rows, { search: "RUST", tag: null });
    expect(matches.map((row) => row.title)).toEqual(["Rust patterns"]);
  });

  it("matches the description", () => {
    const matches = filterBookmarks(rows, { search: "ownership", tag: null });
    expect(matches.map((row) => row.title)).toEqual(["Rust patterns"]);
  });

  it("matches the url", () => {
    const matches = filterBookmarks(rows, { search: "recipes.example.org", tag: null });
    expect(matches.map((row) => row.title)).toEqual(["Cooking"]);
  });

  it("matches a tag", () => {
    const matches = filterBookmarks(rows, { search: "reading", tag: null });
    expect(matches.map((row) => row.title)).toEqual(["Pinned note"]);
  });

  it("filters by tag", () => {
    const matches = filterBookmarks(rows, { search: "", tag: "design" });
    expect(matches.map((row) => row.title)).toEqual(["Pinned note", "Cooking"]);
  });

  it("combines the tag and search filters", () => {
    const matches = filterBookmarks(rows, { search: "soup", tag: "design" });
    expect(matches.map((row) => row.title)).toEqual(["Cooking"]);
  });

  it("keeps the API order: pinned first, then newest", () => {
    const matches = filterBookmarks(rows, { search: "", tag: null });
    expect(matches.map((row) => row.id)).toEqual(rows.map((row) => row.id));
  });

  it("returns an empty list when nothing matches", () => {
    expect(filterBookmarks(rows, { search: "nothing here", tag: null })).toEqual([]);
  });
});

describe("bookmarkHost", () => {
  it("strips the www. prefix", () => {
    expect(bookmarkHost("https://www.example.com/path")).toBe("example.com");
  });

  it("keeps other subdomains", () => {
    expect(bookmarkHost("https://docs.example.com/path")).toBe("docs.example.com");
  });

  it("returns the value unchanged when it is not a URL", () => {
    expect(bookmarkHost("not a url")).toBe("not a url");
  });
});
