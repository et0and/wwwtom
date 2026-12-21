// oxlint-disable anti-slop/no-let -- stream and range cursors advance by index
import { FsError } from "unkernel/web";
import type { Fs, FsAttr, FsDirEntry, FsFile, FsOpenFlags } from "unkernel/web";

export const BLOB_CHUNK_SIZE = 1 << 20;

export class ChunkedFileFs implements Fs {
  private readonly attr: FsAttr;

  constructor(
    private readonly name: string,
    private readonly size: number,
    private readonly readChunk: (chunk: number) => Uint8Array | undefined,
  ) {
    this.attr = { type: "file", mode: 0o444, size };
  }

  getattr(path: string): FsAttr {
    if (path === "/") return { type: "dir", mode: 0o555 };
    if (path === this.filePath()) return this.attr;
    throw new FsError("ENOENT");
  }

  readdir(path: string): FsDirEntry[] {
    if (path === "/") return [{ name: this.name, type: "file" }];
    if (path === this.filePath()) throw new FsError("ENOTDIR");
    throw new FsError("ENOENT");
  }

  open(path: string, flags: FsOpenFlags): FsFile {
    if (path === "/") throw new FsError("EISDIR");
    if (path !== this.filePath()) throw new FsError("ENOENT");
    if (flags.write || flags.truncate || flags.append) throw new FsError("EROFS");
    return {
      read: (offset, length) => this.read(offset, length),
      getattr: () => this.attr,
    };
  }

  private filePath(): string {
    return `/${this.name}`;
  }

  private read(offset: number, length: number): Uint8Array {
    if (offset < 0 || length <= 0 || offset >= this.size) return new Uint8Array(0);
    const end = Math.min(this.size, offset + length);
    const out = new Uint8Array(end - offset);
    const first = Math.floor(offset / BLOB_CHUNK_SIZE);
    const last = Math.floor((end - 1) / BLOB_CHUNK_SIZE);
    for (let index = first; index <= last; index += 1) {
      const chunk = this.readChunk(index);
      if (chunk === undefined) throw new FsError("EIO", `Missing chunk ${index}`);
      const chunkStart = index * BLOB_CHUNK_SIZE;
      const from = Math.max(offset, chunkStart);
      const to = Math.min(end, chunkStart + chunk.byteLength);
      if (to > from) out.set(chunk.subarray(from - chunkStart, to - chunkStart), from - offset);
    }
    return out;
  }
}

export class ChunkWriter {
  private buffer = new Uint8Array(BLOB_CHUNK_SIZE);
  private filled = 0;
  private count = 0;
  private written = 0;

  constructor(private readonly put: (chunk: number, data: Uint8Array) => void) {}

  get total(): number {
    return this.written;
  }

  push(data: Uint8Array): void {
    let offset = 0;
    while (offset < data.length) {
      const take = Math.min(this.buffer.length - this.filled, data.length - offset);
      this.buffer.set(data.subarray(offset, offset + take), this.filled);
      this.filled += take;
      this.written += take;
      offset += take;
      if (this.filled === this.buffer.length) {
        this.flush();
      }
    }
  }

  finish(): number {
    this.flush();
    return this.written;
  }

  private flush(): void {
    if (this.filled === 0) return;
    this.put(this.count, this.buffer.subarray(0, this.filled));
    this.count += 1;
    this.filled = 0;
  }
}
