import { describe, expect, it } from "vitest";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";
import type { CloudflareEnv, WorkersAiBinding } from "@tom/utils/config";
import { makeArchiveHandler } from "../index";
import { makeFakeArchiveStorage } from "../test/fakes";

const TOKEN = "test-internal-token";

type AiCall = { readonly model: string; readonly inputs: unknown };

const makeArchive = (ai?: WorkersAiBinding) => {
  const storage = makeFakeArchiveStorage();
  const env: CloudflareEnv = {
    NODE_ENV: "test",
    TENANT: "tom",
    INTERNAL_API_TOKEN: TOKEN,
    ARCHIVE_D1: storage.db,
    ARCHIVE_FILES: storage.bucket,
    AI: ai,
  };
  return { storage, fetch: makeArchiveHandler(env) };
};

const fakeAi = (response = "scanned invoice total 42") => {
  const calls: Array<AiCall> = [];
  const ai: WorkersAiBinding = {
    run: (model, inputs) => {
      calls.push({ model, inputs });
      return Promise.resolve({ response });
    },
  };
  return { ai, calls };
};

const upload = (fetchArchive: ReturnType<typeof makeArchive>["fetch"], file: File) => {
  const form = new FormData();
  form.set("file", file);
  return fetchArchive(
    new Request("http://localhost/documents", {
      method: "POST",
      headers: { [INTERNAL_TOKEN_HEADER]: TOKEN },
      body: form,
    }),
  );
};

const searchTotal = async (
  fetchArchive: ReturnType<typeof makeArchive>["fetch"],
  query: string,
): Promise<number> => {
  const found = await fetchArchive(
    new Request(`http://localhost/documents?q=${encodeURIComponent(query)}`, {
      headers: { [INTERNAL_TOKEN_HEADER]: TOKEN },
    }),
  );
  return ((await found.json()) as { totalDocs: number }).totalDocs;
};

const pngFile = (name = "scan.png") =>
  new File(
    [
      new Uint8Array([
        0x89,
        0x50,
        0x4e,
        0x47,
        0x0d,
        0x0a,
        0x1a,
        0x0a,
        ...Array.from({ length: 64 }, () => 0),
      ]),
    ],
    name,
    { type: "image/png" },
  );

/** Assemble a minimal valid PDF from raw object bodies, with a real xref. */
const makePdf = (objects: ReadonlyArray<string>): Uint8Array<ArrayBuffer> => {
  const encoder = new TextEncoder();
  const header = "%PDF-1.4\n";
  const bodies = objects.map((body, index) => `${index + 1} 0 obj\n${body}\nendobj\n`);
  const starts = bodies.map(
    (_body, index) =>
      header.length + bodies.slice(0, index).reduce((sum, part) => sum + part.length, 0),
  );
  const xrefStart = header.length + bodies.reduce((sum, part) => sum + part.length, 0);
  const xref = [
    `xref\n0 ${objects.length + 1}\n`,
    "0000000000 65535 f \n",
    ...starts.map((start) => `${String(start).padStart(10, "0")} 00000 n \n`),
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`,
  ].join("");
  return encoder.encode(header + bodies.join("") + xref);
};

const streamObject = (dict: string, data: string): string =>
  `<< ${dict} /Length ${data.length} >>\nstream\n${data}\nendstream`;

/** Born-digital PDF: one page, Helvetica, a Tj text layer. */
const textPdf = (): Uint8Array<ArrayBuffer> =>
  makePdf([
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] " +
      "/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    streamObject("", "BT /F1 24 Tf 72 720 Td (Quarterly statement balance due) Tj ET"),
  ]);

/** Scanned PDF: one page painting a raw RGB image XObject, no text layer. */
const scannedPdf = (): Uint8Array<ArrayBuffer> => {
  const pixels = String.fromCharCode(255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 0);
  return makePdf([
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] " +
      "/Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>",
    streamObject(
      "/Type /XObject /Subtype /Image /Width 2 /Height 2 " +
        "/ColorSpace /DeviceRGB /BitsPerComponent 8",
      pixels,
    ),
    streamObject("", "q 612 0 0 792 0 0 cm /Im1 Do Q"),
  ]);
};

describe("archive OCR and PDF extraction", () => {
  it("OCRs an uploaded image and makes the text searchable", async () => {
    const { ai, calls } = fakeAi();
    const { fetch: fetchArchive } = makeArchive(ai);

    const created = await upload(fetchArchive, pngFile());
    expect(created.status).toBe(201);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.model).toBe("@cf/meta/llama-3.2-11b-vision-instruct");
    const inputs = calls[0]?.inputs as { image: Array<number> };
    expect(inputs.image.slice(0, 4)).toEqual([0x89, 0x50, 0x4e, 0x47]);

    expect(await searchTotal(fetchArchive, "invoice")).toBe(1);
  });

  it("uploads an image without an AI binding, metadata-only", async () => {
    const { fetch: fetchArchive } = makeArchive();
    const created = await upload(fetchArchive, pngFile());
    expect(created.status).toBe(201);
    expect(await searchTotal(fetchArchive, "invoice")).toBe(0);
  });

  it("still uploads when OCR throws", async () => {
    const ai: WorkersAiBinding = {
      run: () => Promise.reject(new Error("licence not agreed")),
    };
    const { fetch: fetchArchive } = makeArchive(ai);
    const created = await upload(fetchArchive, pngFile());
    expect(created.status).toBe(201);
    expect(await searchTotal(fetchArchive, "invoice")).toBe(0);
  });

  it("extracts a PDF text layer without calling AI", async () => {
    const { ai, calls } = fakeAi();
    const { fetch: fetchArchive } = makeArchive(ai);
    const created = await upload(
      fetchArchive,
      new File([textPdf()], "statement.pdf", { type: "application/pdf" }),
    );
    expect(created.status).toBe(201);
    expect(calls).toHaveLength(0);
    expect(await searchTotal(fetchArchive, "Quarterly")).toBe(1);
    expect(await searchTotal(fetchArchive, "balance")).toBe(1);
  });

  it("OCRs a scanned PDF page image when the text layer is empty", async () => {
    const { ai, calls } = fakeAi();
    const { fetch: fetchArchive } = makeArchive(ai);
    const created = await upload(
      fetchArchive,
      new File([scannedPdf()], "scan.pdf", { type: "application/pdf" }),
    );
    expect(created.status).toBe(201);
    expect(calls).toHaveLength(1);
    // The embedded image reaches OCR re-encoded as PNG bytes.
    const inputs = calls[0]?.inputs as { image: Array<number> };
    expect(inputs.image.slice(0, 4)).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect(await searchTotal(fetchArchive, "invoice")).toBe(1);
  });

  it("still uploads a corrupt PDF", async () => {
    const { ai } = fakeAi();
    const { fetch: fetchArchive } = makeArchive(ai);
    const created = await upload(
      fetchArchive,
      new File([new TextEncoder().encode("%PDF-1.7 not really a pdf")], "broken.pdf", {
        type: "application/pdf",
      }),
    );
    expect(created.status).toBe(201);
  });
});
