import { describe, expect, it } from "vitest";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";
import type { CloudflareEnv } from "@tom/utils/config";
import { makeArchiveHandler } from "../index";
import { makeFakeArchiveStorage } from "../test/fakes";

const TOKEN = "test-internal-token";

const makeArchive = () => {
  const storage = makeFakeArchiveStorage();
  const env: CloudflareEnv = {
    NODE_ENV: "test",
    TENANT: "tom",
    INTERNAL_API_TOKEN: TOKEN,
    ARCHIVE_D1: storage.db,
    ARCHIVE_FILES: storage.bucket,
  };
  return { storage, fetch: makeArchiveHandler(env) };
};

const authed = (init: RequestInit = {}): RequestInit => ({
  ...init,
  headers: { [INTERNAL_TOKEN_HEADER]: TOKEN, ...init.headers },
});

const upload = (
  fetchArchive: ReturnType<typeof makeArchive>["fetch"],
  fields: Record<string, string>,
  file: File,
) => {
  const form = new FormData();
  form.set("file", file);
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return fetchArchive(
    new Request("http://localhost/documents", authed({ method: "POST", body: form })),
  );
};

const pdfFile = (name = "invoice.pdf") =>
  new File([new TextEncoder().encode("%PDF-1.7 fake invoice body")], name, {
    type: "application/pdf",
  });

describe("document archive", () => {
  it("serves health without a token and fails closed without one elsewhere", async () => {
    const { fetch: fetchArchive } = makeArchive();
    const health = await fetchArchive(new Request("http://localhost/health"));
    expect(health.status).toBe(200);

    const denied = await fetchArchive(new Request("http://localhost/documents"));
    expect(denied.status).toBe(401);
    expect(denied.headers.get("content-type")).toContain("application/problem+json");

    const wrong = await fetchArchive(
      new Request("http://localhost/documents", {
        headers: { [INTERNAL_TOKEN_HEADER]: "wrong" },
      }),
    );
    expect(wrong.status).toBe(401);
  });

  it("uploads, lists, searches, downloads, retags, and deletes a document", async () => {
    const { storage, fetch: fetchArchive } = makeArchive();

    const created = await upload(
      fetchArchive,
      {
        title: "Power bill",
        correspondent: "Contact Energy",
        documentDate: "2026-12-01",
        tags: "Tax, utilities",
      },
      pdfFile(),
    );
    expect(created.status).toBe(201);
    const document = (await created.json()) as {
      id: string;
      mime: string;
      tags: Array<string>;
      sha256: string;
    };
    expect(document.mime).toBe("application/pdf");
    expect(document.tags).toEqual(["tax", "utilities"]);
    expect(document.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(storage.blobKeys()).toEqual([`documents/${document.id}/invoice.pdf`]);

    const list = await fetchArchive(new Request("http://localhost/documents?q=contact", authed()));
    const listed = (await list.json()) as { docs: Array<{ id: string }>; totalDocs: number };
    expect(listed.totalDocs).toBe(1);
    expect(listed.docs[0]?.id).toBe(document.id);

    const byTag = await fetchArchive(new Request("http://localhost/documents?tag=tax", authed()));
    expect(((await byTag.json()) as { totalDocs: number }).totalDocs).toBe(1);

    const file = await fetchArchive(
      new Request(`http://localhost/documents/${document.id}/file`, authed()),
    );
    expect(file.status).toBe(200);
    expect(file.headers.get("content-type")).toBe("application/pdf");
    expect(file.headers.get("content-disposition")).toContain("attachment");
    expect(await file.text()).toContain("fake invoice body");

    const inline = await fetchArchive(
      new Request(`http://localhost/documents/${document.id}/file?inline=1`, authed()),
    );
    expect(inline.headers.get("content-disposition")).toContain("inline");

    const patched = await fetchArchive(
      new Request(
        `http://localhost/documents/${document.id}`,
        authed({
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ tags: ["legal"], correspondent: null }),
        }),
      ),
    );
    expect(patched.status).toBe(200);
    const patchedDoc = (await patched.json()) as {
      tags: Array<string>;
      correspondent: string | null;
    };
    expect(patchedDoc.tags).toEqual(["legal"]);
    expect(patchedDoc.correspondent).toBeNull();

    const tags = await fetchArchive(new Request("http://localhost/tags", authed()));
    // Retagging pruned the now-unused tax/utilities tags.
    expect(await tags.json()).toEqual([{ name: "legal", count: 1 }]);

    const stats = await fetchArchive(new Request("http://localhost/stats", authed()));
    const statsBody = (await stats.json()) as { documents: number; totalBytes: number };
    expect(statsBody.documents).toBe(1);
    expect(statsBody.totalBytes).toBeGreaterThan(0);

    const deleted = await fetchArchive(
      new Request(`http://localhost/documents/${document.id}`, authed({ method: "DELETE" })),
    );
    expect(deleted.status).toBe(204);
    expect(storage.documentIds()).toEqual([]);
    expect(storage.blobKeys()).toEqual([]);

    const gone = await fetchArchive(
      new Request(`http://localhost/documents/${document.id}`, authed()),
    );
    expect(gone.status).toBe(404);

    // Deleting the last document using a tag prunes the tag too.
    const tagsAfterDelete = await fetchArchive(new Request("http://localhost/tags", authed()));
    expect(await tagsAfterDelete.json()).toEqual([]);
    const statsAfterDelete = await fetchArchive(new Request("http://localhost/stats", authed()));
    expect(((await statsAfterDelete.json()) as { tags: number }).tags).toBe(0);
  });

  it("extracts text from plain-text uploads so content is searchable", async () => {
    const { fetch: fetchArchive } = makeArchive();
    const created = await upload(
      fetchArchive,
      {},
      new File(["the quick brown fox jumps"], "notes.txt", { type: "text/plain" }),
    );
    expect(created.status).toBe(201);
    const document = (await created.json()) as { title: string };
    expect(document.title).toBe("notes");

    const found = await fetchArchive(
      new Request("http://localhost/documents?q=brown%20fox", authed()),
    );
    expect(((await found.json()) as { totalDocs: number }).totalDocs).toBe(1);

    const missing = await fetchArchive(new Request("http://localhost/documents?q=zebra", authed()));
    expect(((await missing.json()) as { totalDocs: number }).totalDocs).toBe(0);
  });

  it("searches with FTS5: multi-term AND, prefix, fields, tag names", async () => {
    const { fetch: fetchArchive } = makeArchive();
    const search = async (q: string) => {
      const response = await fetchArchive(
        new Request(`http://localhost/documents?q=${encodeURIComponent(q)}`, authed()),
      );
      expect(response.status).toBe(200);
      return (await response.json()) as { docs: Array<{ id: string; title: string }> };
    };

    await upload(
      fetchArchive,
      { title: "Tax return 2026", correspondent: "Inland Revenue", tags: "finance" },
      new File(["salary and wages summary"], "return.txt", { type: "text/plain" }),
    );
    await upload(
      fetchArchive,
      { title: "Tax invoice", correspondent: "Contact Energy" },
      new File(["power charges"], "invoice.txt", { type: "text/plain" }),
    );

    // Multi-term AND across fields: only the return has both terms.
    expect((await search("tax 2026")).docs.map((doc) => doc.title)).toEqual(["Tax return 2026"]);
    expect((await search("tax salary")).docs).toHaveLength(1);
    expect((await search("tax zebra")).docs).toHaveLength(0);
    // Prefix match on a partial word.
    expect((await search("invo")).docs.map((doc) => doc.title)).toEqual(["Tax invoice"]);
    // Correspondent and extracted text are indexed.
    expect((await search("inland")).docs).toHaveLength(1);
    expect((await search("wages")).docs).toHaveLength(1);
    // Tag names still match even though tags are not in the FTS index.
    expect((await search("finance")).docs.map((doc) => doc.title)).toEqual(["Tax return 2026"]);
    // FTS5 syntax and punctuation in the query cannot break the search.
    expect((await search('"tax"*')).docs).toHaveLength(2);
    expect((await search('tax" OR "zebra')).docs).toHaveLength(0);
    expect((await search("!!!")).docs).toHaveLength(0);
    expect((await search("100%")).docs).toHaveLength(0);
  });

  it("orders search results by relevance when asked", async () => {
    const { fetch: fetchArchive } = makeArchive();
    await upload(
      fetchArchive,
      { title: "Miscellaneous" },
      new File(["one mention of kiwifruit here"], "a.txt", { type: "text/plain" }),
    );
    await upload(
      fetchArchive,
      { title: "Kiwifruit kiwifruit kiwifruit" },
      new File(["kiwifruit kiwifruit kiwifruit"], "b.txt", { type: "text/plain" }),
    );

    const ranked = await fetchArchive(
      new Request("http://localhost/documents?q=kiwifruit&sort=relevance", authed()),
    );
    const rankedBody = (await ranked.json()) as { docs: Array<{ title: string }> };
    expect(rankedBody.docs.map((doc) => doc.title)).toEqual([
      "Kiwifruit kiwifruit kiwifruit",
      "Miscellaneous",
    ]);

    // Relevance without a query falls back to newest-first, not an error.
    const unranked = await fetchArchive(
      new Request("http://localhost/documents?sort=relevance", authed()),
    );
    expect(unranked.status).toBe(200);
    expect(((await unranked.json()) as { totalDocs: number }).totalDocs).toBe(2);
  });

  it("keeps the FTS index in sync on patch and delete", async () => {
    const { fetch: fetchArchive } = makeArchive();
    const created = await upload(
      fetchArchive,
      { title: "Passport scan" },
      new File(["travel document"], "passport.txt", { type: "text/plain" }),
    );
    const document = (await created.json()) as { id: string };
    const totalFor = async (q: string) => {
      const response = await fetchArchive(
        new Request(`http://localhost/documents?q=${q}`, authed()),
      );
      return ((await response.json()) as { totalDocs: number }).totalDocs;
    };
    expect(await totalFor("passport")).toBe(1);

    const patched = await fetchArchive(
      new Request(
        `http://localhost/documents/${document.id}`,
        authed({
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ title: "Driver licence" }),
        }),
      ),
    );
    expect(patched.status).toBe(200);
    expect(await totalFor("licence")).toBe(1);
    // Filename still contains passport, so search the old title word only
    // via a term unique to it after renaming the file's title away:
    // "scan" was title-only and must no longer match.
    expect(await totalFor("scan")).toBe(0);

    const deleted = await fetchArchive(
      new Request(`http://localhost/documents/${document.id}`, authed({ method: "DELETE" })),
    );
    expect(deleted.status).toBe(204);
    expect(await totalFor("licence")).toBe(0);
    expect(await totalFor("travel")).toBe(0);
  });

  it("rejects empty files, bad dates, and invalid tags", async () => {
    const { fetch: fetchArchive } = makeArchive();

    const empty = await upload(fetchArchive, {}, new File([], "empty.pdf"));
    expect(empty.status).toBe(400);

    const badDate = await upload(fetchArchive, { documentDate: "01/12/2026" }, pdfFile());
    expect(badDate.status).toBe(400);

    const badTag = await upload(fetchArchive, { tags: "!!!" }, pdfFile());
    expect(badTag.status).toBe(400);
  });

  it("detects MIME from magic bytes, not the claimed type", async () => {
    const { fetch: fetchArchive } = makeArchive();
    const created = await upload(
      fetchArchive,
      {},
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])], "scan.png", {
        type: "application/pdf",
      }),
    );
    expect(created.status).toBe(201);
    expect(((await created.json()) as { mime: string }).mime).toBe("image/png");
  });
});
