import { describe, expect, it, vi } from "vitest";
import type { BookmarksKvBinding, CloudflareEnv } from "@tom/utils/config";
import { HttpStatus } from "@tom/constants/http";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";
import { app } from "../index";
import { requestWithEnv, testEnv } from "../test/helpers";
import { signedSessionCookie } from "../test/session";

// Only the env-to-auth construction is mocked: the real requireSession then
// verifies the signed session cookie against the real Better Auth instance.
vi.mock("../auth/operations", async (importOriginal) => {
  const original = await importOriginal<typeof import("../auth/operations")>();
  const { Effect } = await import("effect");
  const { cmsSessionAuth } = await import("../test/session");
  return {
    ...original,
    createAuthFromEnv: (env: CloudflareEnv) =>
      env.BETTER_AUTH_SECRET
        ? Effect.succeed(cmsSessionAuth(original.createAuth, env.BETTER_AUTH_SECRET))
        : original.createAuthFromEnv(env),
  };
});

type Kv = BookmarksKvBinding & { store: Map<string, string> };

const createKv = (
  initial: ReadonlyArray<readonly [string, string]> = [],
  listComplete = true,
): Kv => {
  const store = new Map(initial);
  return {
    store,
    get: async (key) => store.get(key) ?? null,
    put: async (key, value) => {
      store.set(key, value);
    },
    delete: async (key) => {
      store.delete(key);
    },
    list: async (options) => ({
      keys: [...store.keys()]
        .filter((key) => options?.prefix === undefined || key.startsWith(options.prefix))
        .map((name) => ({ name })),
      list_complete: listComplete,
    }),
  };
};

const AUTH_SECRET = "test-secret-with-at-least-32-chars!!";

const envFor = (kv: Kv, overrides: Partial<CloudflareEnv> = {}): CloudflareEnv =>
  testEnv({
    BOOKMARKS_KV: kv,
    BETTER_AUTH_SECRET: AUTH_SECRET,
    GITHUB_CLIENT_ID: "test-client-id",
    GITHUB_CLIENT_SECRET: "test-client-secret",
    CMS_ADMIN_EMAILS: "gh@tomhackshaw.com",
    ...overrides,
  });

const tokenHeaders = { [INTERNAL_TOKEN_HEADER]: "test-internal-token" };

const apiRequest = (url: string, env: CloudflareEnv, init: RequestInit = {}): Request =>
  requestWithEnv(url, env, {
    ...init,
    headers: { ...tokenHeaders, ...init.headers },
  });

const adminRequest = async (
  url: string,
  env: CloudflareEnv,
  init: RequestInit = {},
): Promise<Request> =>
  apiRequest(url, env, {
    ...init,
    headers: {
      "content-type": "application/json",
      cookie: await signedSessionCookie(AUTH_SECRET),
      ...init.headers,
    },
  });

type CreateBodyInput = {
  readonly url?: string;
  readonly title?: string;
  readonly description?: string | null;
  readonly tags?: ReadonlyArray<string>;
  readonly isPublic?: boolean;
  readonly isPinned?: boolean;
};

type UpdateBodyInput = CreateBodyInput & { readonly archived?: boolean };

const createBody = (overrides: CreateBodyInput = {}): string =>
  JSON.stringify({
    url: "https://example.com/a",
    title: "  A title  ",
    description: null,
    tags: ["Test", "test"],
    isPublic: true,
    isPinned: false,
    ...overrides,
  });

const updateBody = (overrides: UpdateBodyInput = {}): string =>
  JSON.stringify({
    url: "https://example.com/a",
    title: "A title",
    description: null,
    tags: ["test"],
    isPublic: true,
    isPinned: false,
    archived: false,
    ...overrides,
  });

type BookmarkBody = {
  readonly id: string;
  readonly title: string;
  readonly tags: ReadonlyArray<string>;
  readonly description: string | null;
  readonly archivedAt: string | null;
};

describe("bookmark api", () => {
  it("creates a bookmark, trims the title and normalizes tags", async () => {
    const kv = createKv();
    const response = await app.fetch(
      await adminRequest("http://localhost/internal/links", envFor(kv), {
        method: "POST",
        body: createBody(),
      }),
    );

    expect(response.status).toBe(HttpStatus.Created);
    const body = (await response.json()) as BookmarkBody;
    expect(body.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(body.title).toBe("A title");
    expect(body.tags).toEqual(["test"]);
    expect(body.description).toBeNull();
    expect(body.archivedAt).toBeNull();
    expect(kv.store.has(`bookmark:${body.id}`)).toBe(true);
    expect(kv.store.get(`opens:${body.id}`)).toBe("0");
  });

  it("excludes private and archived bookmarks from the public list", async () => {
    const kv = createKv();
    const env = envFor(kv);
    const create = async (overrides: CreateBodyInput): Promise<string> => {
      const response = await app.fetch(
        await adminRequest("http://localhost/internal/links", env, {
          method: "POST",
          body: createBody(overrides),
        }),
      );
      return ((await response.json()) as BookmarkBody).id;
    };

    const publicId = await create({ isPublic: true });
    await create({ isPublic: false });
    const archivedId = await create({ isPublic: true, title: "Archived" });

    const archive = await app.fetch(
      await adminRequest(`http://localhost/internal/links/${archivedId}`, env, {
        method: "PUT",
        body: updateBody({ title: "Archived", archived: true }),
      }),
    );
    expect(archive.status).toBe(HttpStatus.Ok);

    const listed = await app.fetch(apiRequest("http://localhost/internal/bookmarks/public", env));
    expect(listed.status).toBe(HttpStatus.Ok);
    const body = (await listed.json()) as {
      readonly bookmarks: ReadonlyArray<BookmarkBody>;
      readonly truncated: boolean;
    };
    expect(body.bookmarks.map((row) => row.id)).toEqual([publicId]);
    expect(body.truncated).toBe(false);
  });

  it("marks a capped public list as truncated", async () => {
    const listed = await app.fetch(
      apiRequest("http://localhost/internal/bookmarks/public", envFor(createKv([], false))),
    );

    expect(listed.status).toBe(HttpStatus.Ok);
    expect(await listed.json()).toEqual({ bookmarks: [], truncated: true });
  });

  it("lists managed bookmarks with open counts", async () => {
    const kv = createKv();
    const env = envFor(kv);
    const created = await app.fetch(
      await adminRequest("http://localhost/internal/links", env, {
        method: "POST",
        body: createBody(),
      }),
    );
    const { id } = (await created.json()) as BookmarkBody;
    kv.store.set(`opens:${id}`, "4");

    const listed = await app.fetch(await adminRequest("http://localhost/internal/links", env));

    expect(listed.status).toBe(HttpStatus.Ok);
    const body = (await listed.json()) as {
      readonly bookmarks: ReadonlyArray<BookmarkBody & { readonly opens: number }>;
      readonly truncated: boolean;
    };
    expect(body.bookmarks[0]).toMatchObject({ id, opens: 4 });
    expect(body.truncated).toBe(false);
  });

  it("answers 404 for a private bookmark redirect", async () => {
    const kv = createKv();
    const env = envFor(kv);
    const created = await app.fetch(
      await adminRequest("http://localhost/internal/links", env, {
        method: "POST",
        body: createBody({ isPublic: false }),
      }),
    );
    const { id } = (await created.json()) as BookmarkBody;

    const response = await app.fetch(apiRequest(`http://localhost/internal/b/${id}`, env));

    expect(response.status).toBe(HttpStatus.NotFound);
  });

  it("redirects a public bookmark with no-store headers and no queue configured", async () => {
    const kv = createKv();
    const env = envFor(kv);
    const created = await app.fetch(
      await adminRequest("http://localhost/internal/links", env, {
        method: "POST",
        body: createBody(),
      }),
    );
    const { id } = (await created.json()) as BookmarkBody;

    const response = await app.fetch(apiRequest(`http://localhost/internal/b/${id}`, env));

    expect(response.status).toBe(HttpStatus.Found);
    expect(response.headers.get("location")).toBe("https://example.com/a");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
  });

  it("answers 400 on admin routes and 404 on the public resolve for an invalid id", async () => {
    const env = envFor(createKv());

    const admin = await app.fetch(
      await adminRequest("http://localhost/internal/links/not-a-uuid", env, {
        method: "PUT",
        body: updateBody(),
      }),
    );
    const resolve = await app.fetch(apiRequest("http://localhost/internal/b/not-a-uuid", env));

    expect(admin.status).toBe(HttpStatus.BadRequest);
    expect(resolve.status).toBe(HttpStatus.NotFound);
  });

  it("archives and restores a bookmark", async () => {
    const kv = createKv();
    const env = envFor(kv);
    const created = await app.fetch(
      await adminRequest("http://localhost/internal/links", env, {
        method: "POST",
        body: createBody(),
      }),
    );
    const { id } = (await created.json()) as BookmarkBody;

    const archived = await app.fetch(
      await adminRequest(`http://localhost/internal/links/${id}`, env, {
        method: "PUT",
        body: updateBody({ archived: true }),
      }),
    );
    expect(((await archived.json()) as BookmarkBody).archivedAt).not.toBeNull();

    const restored = await app.fetch(
      await adminRequest(`http://localhost/internal/links/${id}`, env, {
        method: "PUT",
        body: updateBody({ archived: false }),
      }),
    );
    expect(((await restored.json()) as BookmarkBody).archivedAt).toBeNull();
  });

  it("deletes the record and its open counter", async () => {
    const kv = createKv();
    const env = envFor(kv);
    const created = await app.fetch(
      await adminRequest("http://localhost/internal/links", env, {
        method: "POST",
        body: createBody(),
      }),
    );
    const { id } = (await created.json()) as BookmarkBody;
    kv.store.set(`opens:${id}`, "5");

    const response = await app.fetch(
      await adminRequest(`http://localhost/internal/links/${id}`, env, {
        method: "DELETE",
      }),
    );

    expect(response.status).toBe(HttpStatus.Ok);
    expect(await response.json()).toEqual({ id });
    expect(kv.store.has(`bookmark:${id}`)).toBe(false);
    expect(kv.store.has(`opens:${id}`)).toBe(false);
  });

  it("rejects an unauthenticated manager read", async () => {
    const response = await app.fetch(
      apiRequest("http://localhost/internal/links", envFor(createKv())),
    );
    expect(response.status).toBe(HttpStatus.Unauthorized);
  });

  it("rejects a signed-in user who is not an admin", async () => {
    const response = await app.fetch(
      await adminRequest(
        "http://localhost/internal/links",
        envFor(createKv(), { CMS_ADMIN_EMAILS: "someone-else@example.com" }),
      ),
    );
    expect(response.status).toBe(HttpStatus.Forbidden);
  });

  it("rejects a javascript URL and an over-long URL", async () => {
    const env = envFor(createKv());
    const javascript = await app.fetch(
      await adminRequest("http://localhost/internal/links", env, {
        method: "POST",
        body: createBody({ url: "javascript:alert(1)" }),
      }),
    );
    const longUrl = await app.fetch(
      await adminRequest("http://localhost/internal/links", env, {
        method: "POST",
        body: createBody({ url: `https://example.com/${"a".repeat(2049)}` }),
      }),
    );

    expect(javascript.status).toBe(HttpStatus.BadRequest);
    expect(longUrl.status).toBe(HttpStatus.BadRequest);
  });
});
