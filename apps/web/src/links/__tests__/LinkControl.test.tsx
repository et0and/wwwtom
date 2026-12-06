import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor, within } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/solid-query";
import { Schema } from "effect";
import { BookmarkId, type ManagedBookmark } from "@tom/schemas/bookmarks";
import { queryClient } from "~/data/query-client";
import { jsonResponse, stubAdapterFetch } from "~/test/adapter-fetch";
import { MANAGED_BOOKMARKS_QUERY_KEY } from "../api";
import { LinkControl } from "../LinkControl";

const fetchMock = stubAdapterFetch();

beforeEach(() => {
  fetchMock.mockReset();
  queryClient.clear();
});

const id = (value: string): BookmarkId => Schema.decodeSync(BookmarkId)(value);

const bookmark = (
  overrides: Partial<ManagedBookmark> & Pick<ManagedBookmark, "id" | "title">,
): ManagedBookmark => ({
  url: "https://example.com/fixture",
  description: null,
  tags: ["test"],
  isPublic: true,
  isPinned: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  archivedAt: null,
  opens: 0,
  ...overrides,
});

const fixture = bookmark({
  id: id("11111111-1111-4111-8111-111111111111"),
  title: "Fixture",
  opens: 3,
});

const list = (bookmarks: ReadonlyArray<ManagedBookmark>) => ({ bookmarks, truncated: false });

const session = { user: { email: "admin@example.com", name: "Tom" } };

const renderControl = () =>
  render(() => (
    <QueryClientProvider client={queryClient}>
      <LinkControl />
    </QueryClientProvider>
  ));

describe("link control", () => {
  it("offers GitHub sign-in when signed out", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(null));

    renderControl();

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Sign in with GitHub" })).toBeTruthy(),
    );
    expect(screen.getByText("Sign in with GitHub to manage bookmarks.")).toBeTruthy();
  });

  it("lists the managed rows with host, badges and opens", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(session));
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        list([
          fixture,
          {
            ...fixture,
            id: id("22222222-2222-4222-8222-222222222222"),
            title: "Private one",
            isPublic: false,
            opens: 1,
          },
        ]),
      ),
    );

    renderControl();

    await waitFor(() => expect(screen.getByText("Fixture")).toBeTruthy());
    expect(screen.getByRole("heading", { name: "Bookmarks", level: 1 })).toBeTruthy();
    expect(screen.getAllByText("example.com")).toHaveLength(2);
    expect(screen.getByText("3 opens")).toBeTruthy();
    expect(screen.getByText("1 open")).toBeTruthy();
    const inRow = (text: string): boolean =>
      screen.getAllByText(text).some((element) => element.closest("article") !== null);
    expect(inRow("Public")).toBe(true);
    expect(inRow("Private")).toBe(true);
    expect(inRow("test")).toBe(true);
    expect(screen.getByText("Private one")).toBeTruthy();
  });

  it("creates a bookmark from the dialog", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(session));
    fetchMock.mockResolvedValueOnce(jsonResponse(list([fixture])));

    renderControl();
    await waitFor(() => expect(screen.getByText("Fixture")).toBeTruthy());

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "New bookmark" }));
    await waitFor(() => expect(screen.getByRole("dialog")).toBeTruthy());

    await user.type(screen.getByLabelText("URL"), "https://new.example.com/page");
    await user.type(screen.getByLabelText("Title"), "New link");

    const created = bookmark({
      id: id("33333333-3333-4333-8333-333333333333"),
      title: "New link",
      url: "https://new.example.com/page",
      isPinned: false,
    });
    fetchMock.mockResolvedValueOnce(jsonResponse(created, 201));
    fetchMock.mockResolvedValueOnce(jsonResponse(list([fixture, created])));

    await user.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => expect(screen.getByText("New link")).toBeTruthy());
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST");
    expect(JSON.parse(post?.[1]?.body as string)).toMatchObject({
      url: "https://new.example.com/page",
      title: "New link",
      isPublic: false,
      isPinned: false,
      tags: [],
    });
  });

  it("deletes a bookmark after confirmation", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(session));
    fetchMock.mockResolvedValueOnce(jsonResponse(list([fixture])));

    renderControl();
    await waitFor(() => expect(screen.getByText("Fixture")).toBeTruthy());

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText(/Fixture/)).toBeTruthy();

    fetchMock.mockResolvedValueOnce(jsonResponse({ id: fixture.id }));
    fetchMock.mockResolvedValueOnce(jsonResponse(list([])));
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(screen.queryByText("Fixture")).toBeNull());
    expect(screen.getByText("No bookmarks yet. Add the first one.")).toBeTruthy();
  });

  it("shows archived rows only when asked", async () => {
    const archived = bookmark({
      id: id("44444444-4444-4444-8444-444444444444"),
      title: "Shelved",
      archivedAt: "2026-01-02T00:00:00.000Z",
    });
    fetchMock.mockResolvedValueOnce(jsonResponse(session));
    fetchMock.mockResolvedValueOnce(jsonResponse(list([fixture, archived])));

    renderControl();
    await waitFor(() => expect(screen.getByText("Fixture")).toBeTruthy());
    expect(screen.queryByText("Shelved")).toBeNull();

    const user = userEvent.setup();
    await user.click(screen.getByRole("switch", { name: "Show archived" }));

    await waitFor(() => expect(screen.getByText("Shelved")).toBeTruthy());
  });

  it("keeps the filter when the list updates", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(session));
    fetchMock.mockResolvedValueOnce(jsonResponse(list([fixture])));

    renderControl();
    await waitFor(() => expect(screen.getByText("Fixture")).toBeTruthy());

    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Search bookmarks"), "Fixture");

    queryClient.setQueryData(
      MANAGED_BOOKMARKS_QUERY_KEY,
      list([
        fixture,
        bookmark({
          id: id("55555555-5555-4555-8555-555555555555"),
          title: "Another",
          url: "https://another.example.com/page",
          isPublic: false,
        }),
      ]),
    );

    await waitFor(() => expect(screen.getByText("2 bookmarks")).toBeTruthy());
    expect(screen.queryByText("Another")).toBeNull();
    expect(screen.getByLabelText("Search bookmarks")).toHaveValue("Fixture");
  });
});
