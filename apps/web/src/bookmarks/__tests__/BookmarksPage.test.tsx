import { describe, expect, it } from "vitest";
import { render, screen, waitFor, within } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { Schema } from "effect";
import { BookmarkId, type PublicBookmark } from "@tom/schemas/bookmarks";
import { BookmarksPage } from "../BookmarksPage";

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
];

const renderLibrary = (bookmarks: PublicBookmark[] = rows, truncated = false) =>
  render(() => <BookmarksPage bookmarks={bookmarks} truncated={truncated} />);

const tagGroup = () => screen.getByRole("group", { name: "Filter by tag" });

describe("bookmarks page", () => {
  it("renders the rows with host, description, tags and a /b link", () => {
    renderLibrary();

    expect(screen.getByRole("link", { name: "Pinned note" })).toHaveAttribute(
      "href",
      "/b/11111111-1111-4111-8111-111111111111",
    );
    expect(screen.getByText("example.com")).toBeTruthy();
    expect(screen.getByText("The newest pinned bookmark")).toBeTruthy();
    expect(screen.getByText("Pinned")).toBeTruthy();
    expect(within(tagGroup()).getByRole("button", { name: "design" })).toBeTruthy();
    expect(screen.getByText("rust-lang.org")).toBeTruthy();
  });

  it("filters by search over the rows", async () => {
    const user = userEvent.setup();
    renderLibrary();

    await user.type(screen.getByLabelText("Search bookmarks"), "ownership");

    await waitFor(() => expect(screen.queryByText("Pinned note")).toBeNull());
    expect(screen.getByText("Rust patterns")).toBeTruthy();
  });

  it("filters by tag from the tag filter", async () => {
    const user = userEvent.setup();
    renderLibrary();

    await user.click(within(tagGroup()).getByRole("button", { name: "rust" }));

    await waitFor(() => expect(screen.queryByText("Pinned note")).toBeNull());
    expect(screen.getByText("Rust patterns")).toBeTruthy();
  });

  it("filters by tag from a row tag chip", async () => {
    const user = userEvent.setup();
    renderLibrary();

    const row = screen.getByRole("link", { name: "Rust patterns" }).closest("article");
    if (row === null) throw new Error("expected the row to be an article");
    await user.click(within(row).getByRole("button", { name: "rust" }));

    await waitFor(() => expect(screen.queryByText("Pinned note")).toBeNull());
    expect(screen.getByText("Rust patterns")).toBeTruthy();
  });

  it("clears the filters from the empty search result", async () => {
    const user = userEvent.setup();
    renderLibrary();

    await user.type(screen.getByLabelText("Search bookmarks"), "nothing matches");
    await waitFor(() => expect(screen.getByText("No bookmarks match your search.")).toBeTruthy());

    await user.click(screen.getByRole("button", { name: "Clear filters" }));

    await waitFor(() => expect(screen.getByText("Pinned note")).toBeTruthy());
    expect(screen.getByText("Rust patterns")).toBeTruthy();
    expect(screen.getByLabelText("Search bookmarks")).toHaveValue("");
  });

  it("shows the empty library state", () => {
    renderLibrary([]);
    expect(screen.getByText("No bookmarks yet. Check back soon.")).toBeTruthy();
  });

  it("notes when the list is capped", () => {
    renderLibrary(rows, true);
    expect(screen.getByText("This list is capped at the first 1,000 bookmarks.")).toBeTruthy();
  });
});
