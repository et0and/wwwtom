import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/solid-query";
import { queryClient } from "~/data/query-client";
import ArchivePage from "~/routes/archive";
import { jsonResponse, stubAdapterFetch } from "~/test/adapter-fetch";

const fetchMock = stubAdapterFetch();

beforeEach(() => {
  fetchMock.mockReset();
  queryClient.clear();
});

const session = { user: { email: "admin@example.com", name: "Tom" } };

const document = {
  id: "doc-1",
  title: "Tax return 2026",
  filename: "tax.pdf",
  mime: "application/pdf",
  size: 2048,
  sha256: "abc123",
  correspondent: "IRD",
  documentDate: "2026-03-31",
  notes: null,
  tags: ["tax"],
  createdAt: "2026-04-01T00:00:00.000Z",
  updatedAt: "2026-04-01T00:00:00.000Z",
};

const documentList = {
  docs: [document],
  totalDocs: 1,
  limit: 20,
  page: 1,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

/**
 * Route the mocked fetch by URL, so query order (session, documents, tags,
 * stats, invalidations) never matters.
 */
const mockAdapter = (options: { signedIn?: boolean; forbidden?: boolean } = {}): void => {
  fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
    if (url.endsWith("/auth/get-session")) {
      return jsonResponse(options.signedIn === false ? null : session);
    }
    if (options.forbidden === true) return jsonResponse({ title: "Forbidden" }, 403);
    if (url.includes("/archive/documents/") && init?.method === "DELETE") {
      return new Response(null, { status: 204 });
    }
    if (url.includes("/archive/documents")) return jsonResponse(documentList);
    if (url.endsWith("/archive/tags")) return jsonResponse([{ name: "tax", count: 1 }]);
    if (url.endsWith("/archive/stats")) {
      return jsonResponse({ documents: 1, tags: 1, totalBytes: 2048 });
    }
    throw new Error(`Unexpected fetch: ${url}`);
  });
};

const renderPage = () =>
  render(() => (
    <QueryClientProvider client={queryClient}>
      <ArchivePage />
    </QueryClientProvider>
  ));

describe("archive page", () => {
  it("offers GitHub sign-in when signed out", async () => {
    mockAdapter({ signedIn: false });

    renderPage();

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Sign in with GitHub" })).toBeTruthy(),
    );
    expect(screen.getByText(/open the document archive/)).toBeTruthy();
  });

  it("lists documents, tags and stats for an admin", async () => {
    mockAdapter();

    renderPage();

    await waitFor(() => expect(screen.getByText("Tax return 2026")).toBeTruthy());
    expect(screen.getByText(/tax\.pdf/)).toBeTruthy();
    expect(screen.getByText(/1 document · 1 tag · 2\.0 KB total/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "tax (1)" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Download" }).getAttribute("href")).toBe(
      "http://localhost:8788/archive/documents/doc-1/file",
    );
    expect(screen.getByRole("link", { name: "Open" }).getAttribute("href")).toBe(
      "http://localhost:8788/archive/documents/doc-1/file?inline=1",
    );
  });

  it("refetches with the search query", async () => {
    mockAdapter();

    renderPage();
    await waitFor(() => expect(screen.getByText("Tax return 2026")).toBeTruthy());

    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Search documents"), "tax");

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([url]) =>
          String(url).includes("/archive/documents?q=tax&sort=relevance"),
        ),
      ).toBe(true),
    );
  });

  it("deletes a document after confirmation", async () => {
    mockAdapter();

    renderPage();
    await waitFor(() => expect(screen.getByText("Tax return 2026")).toBeTruthy());

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Confirm delete" }));

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url) === "http://localhost:8788/archive/documents/doc-1" &&
            (init as RequestInit | undefined)?.method === "DELETE",
        ),
      ).toBe(true),
    );
  });

  it("shows a distinct banner when signed in but not an admin", async () => {
    mockAdapter({ forbidden: true });

    renderPage();

    await waitFor(() => expect(screen.getByText("Not an admin")).toBeTruthy());
    expect(screen.getByText(/signed in, but this account is not an admin/)).toBeTruthy();
  });
});
