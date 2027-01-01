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
