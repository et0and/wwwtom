import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";
import { app } from "../index";
import {
  fetchMock,
  jsonResponse,
  requestWithEnv,
  stubFetch,
  testEnv,
  unstubFetch,
} from "../test/helpers";

beforeEach(stubFetch);

afterEach(unstubFetch);

const envFor = (overrides: Parameters<typeof testEnv>[0] = {}) =>
  testEnv({
    TENANT: "tom",
    ADAPTER_URL: "https://adapter.tom.so",
    API_URL: "http://localhost:8787",
    ARCHIVE_URL: "http://localhost:8792",
    INTERNAL_API_TOKEN: "adapter-token",
    CMS_ADMIN_EMAILS: "admin@example.com",
    ...overrides,
  });

const sessionCookie = { cookie: "better-auth.session_token=session-token" };

/**
 * Route the mocked global fetch by URL: the session check goes to the API,
 * everything else is the archive hop. `email: null` is a signed-out session.
 */
const mockUpstreams = (
  email: string | null,
  archiveResponse: () => Response = () => jsonResponse({ docs: [] }),
): void => {
  fetchMock.mockImplementation(async (url: string) => {
    if (url === "http://localhost:8787/auth/get-session") {
      return email === null ? jsonResponse(null) : jsonResponse({ user: { email } });
    }
    return archiveResponse();
  });
};

const archiveCalls = (): Array<[string, RequestInit]> =>
  fetchMock.mock.calls.filter(([url]) => url !== "http://localhost:8787/auth/get-session") as Array<
    [string, RequestInit]
  >;

const getRequest = (path: string, env = envFor()): Request =>
  requestWithEnv(`https://adapter.tom.so${path}`, env, { headers: sessionCookie });

describe("archive proxy", () => {
  it("rejects a request with no session", async () => {
    mockUpstreams(null);

    const response = await app.fetch(getRequest("/archive/documents"));

    expect(response.status).toBe(401);
    expect(archiveCalls()).toHaveLength(0);
  });

  it("rejects a signed-in non-admin", async () => {
    mockUpstreams("someone@example.com");

    const response = await app.fetch(getRequest("/archive/documents"));

    expect(response.status).toBe(403);
    expect(archiveCalls()).toHaveLength(0);
  });

  it("rejects a write from an untrusted origin before checking the session", async () => {
    mockUpstreams("admin@example.com");

    const response = await app.fetch(
      requestWithEnv("https://adapter.tom.so/archive/documents", envFor(), {
        method: "POST",
        headers: { ...sessionCookie, origin: "https://evil.com" },
        body: new FormData(),
      }),
    );

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("forwards to the archive with the internal token and the stripped path", async () => {
    mockUpstreams("admin@example.com");

    const response = await app.fetch(getRequest("/archive/documents?q=tax&page=2"));

    expect(response.status).toBe(200);
    const calls = archiveCalls();
    expect(calls).toHaveLength(1);
    const [url, init] = calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8792/documents?q=tax&page=2");
    expect(init.method).toBe("GET");
    expect(init.body).toBeUndefined();
    expect(new Headers(init.headers).get(INTERNAL_TOKEN_HEADER)).toBe("adapter-token");
  });

  it("forwards the bare archive path as the archive root", async () => {
    mockUpstreams("admin@example.com", () => jsonResponse({ status: "ok" }));

    const response = await app.fetch(getRequest("/archive"));

    expect(response.status).toBe(200);
    expect(archiveCalls()[0]?.[0]).toBe("http://localhost:8792/");
  });

  it("streams a multipart upload through without buffering it", async () => {
    mockUpstreams("admin@example.com", () => jsonResponse({ id: "doc-1" }, 201));
    const form = new FormData();
    form.append("file", new File(["pdf-bytes"], "tax.pdf", { type: "application/pdf" }));
    form.append("title", "Tax return");

    const response = await app.fetch(
      requestWithEnv("https://adapter.tom.so/archive/documents", envFor(), {
        method: "POST",
        headers: { ...sessionCookie, origin: "https://tom.so" },
        body: form,
      }),
    );

    expect(response.status).toBe(201);
    const [, init] = archiveCalls()[0] as [string, RequestInit & { duplex?: string }];
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("content-type")).toContain("multipart/form-data");
    expect(init.body).toBeInstanceOf(ReadableStream);
    expect(init.duplex).toBe("half");
    const forwarded = await new Response(init.body as ReadableStream).text();
    expect(forwarded).toContain("tax.pdf");
    expect(forwarded).toContain("Tax return");
  });

  it("passes a download's Content-Disposition through", async () => {
    mockUpstreams(
      "admin@example.com",
      () =>
        new Response("pdf-bytes", {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": 'attachment; filename="tax.pdf"',
          },
        }),
    );

    const response = await app.fetch(getRequest("/archive/documents/doc-1/file"));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toBe('attachment; filename="tax.pdf"');
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(await response.text()).toBe("pdf-bytes");
    expect(archiveCalls()[0]?.[0]).toBe("http://localhost:8792/documents/doc-1/file");
  });

  it("uses the ARCHIVE service binding when present", async () => {
    mockUpstreams("admin@example.com");
    const bindingFetch = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      jsonResponse({ documents: 3, tags: 1, totalBytes: 9 }),
    );

    const response = await app.fetch(
      getRequest("/archive/stats", envFor({ ARCHIVE: { fetch: bindingFetch } })),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ documents: 3, tags: 1, totalBytes: 9 });
    expect(bindingFetch).toHaveBeenCalledTimes(1);
    const [url, init] = bindingFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8792/stats");
    expect(new Headers(init.headers).get(INTERNAL_TOKEN_HEADER)).toBe("adapter-token");
    // Only the session check rode the global fetch.
    expect(archiveCalls()).toHaveLength(0);
  });

  it("does not exist on the Sophie tenant", async () => {
    mockUpstreams("admin@example.com");

    const response = await app.fetch(
      getRequest("/archive/documents", envFor({ TENANT: "sophie" })),
    );

    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
