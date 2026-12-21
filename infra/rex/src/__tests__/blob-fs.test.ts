import { describe, expect, it } from "vitest";
import { BLOB_CHUNK_SIZE, ChunkedFileFs, ChunkWriter } from "../blob-fs.ts";

const makeChunks = (bytes: Uint8Array): Map<number, Uint8Array> => {
  const chunks = new Map<number, Uint8Array>();
  const writer = new ChunkWriter((chunk, data) => {
    chunks.set(chunk, data.slice());
  });
  for (let offset = 0; offset < bytes.length; offset += 200_000) {
    writer.push(bytes.subarray(offset, offset + 200_000));
  }
  expect(writer.finish()).toBe(bytes.length);
  return chunks;
};

const readFlags = { read: true, write: false, truncate: false, append: false };

describe("ChunkedFileFs", () => {
  it("streams bytes across chunk boundaries", () => {
    const bytes = Uint8Array.from({ length: BLOB_CHUNK_SIZE * 2 + 37 }, (_, index) => index % 251);
    const chunks = makeChunks(bytes);
    const fs = new ChunkedFileFs("archive.tar.gz", bytes.length, (chunk) => chunks.get(chunk));

    expect(fs.readdir("/")).toEqual([{ name: "archive.tar.gz", type: "file" }]);
    expect(fs.getattr("/archive.tar.gz")).toMatchObject({ type: "file", size: bytes.length });

    const file = fs.open("/archive.tar.gz", readFlags);
    const expected = bytes.subarray(BLOB_CHUNK_SIZE - 5, BLOB_CHUNK_SIZE + 10);
    expect(file.read(BLOB_CHUNK_SIZE - 5, 15)).toEqual(expected);
  });

  it("rejects writes and invalid paths with POSIX errors", () => {
    const fs = new ChunkedFileFs("archive.tar.gz", 10, () => new Uint8Array(BLOB_CHUNK_SIZE));
    expect(() => fs.open("/missing", readFlags)).toThrowError("ENOENT");
    expect(() =>
      fs.open("/archive.tar.gz", { read: true, write: true, truncate: false, append: false }),
    ).toThrowError("EROFS");
    expect(() => fs.open("/", readFlags)).toThrowError("EISDIR");
    expect(() => fs.readdir("/archive.tar.gz")).toThrowError("ENOTDIR");
    expect(() => fs.readdir("/missing")).toThrowError("ENOENT");
  });

  it("reports a missing chunk as EIO", () => {
    const fs = new ChunkedFileFs("archive.tar.gz", 10, () => undefined);
    const file = fs.open("/archive.tar.gz", readFlags);
    expect(() => file.read(0, 10)).toThrowError("EIO");
  });
});
