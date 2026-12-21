// oxlint-disable anti-slop/no-let -- chunk iteration carries a mutable cursor by nature
import { F_DISCARD, F_FLUSH, F_RO, F_WRITE_ZEROES, type BlockDevice } from "unkernel/web";

/**
 * Synchronous chunk persistence behind SqlBlockDevice. SQLite commits each
 * write before it returns, so eviction loses no writes; stores must therefore
 * copy `put` input before returning because callers reuse their views.
 */
export interface ChunkStore {
  get(chunk: number): Uint8Array | undefined;
  put(chunk: number, data: Uint8Array): void;
  delete(chunk: number): void;
}

export const CHUNK_SIZE = 4096;

/** Read-only BlockDevice over bytes already in memory (the distro image). */
export class MemoryBlockDevice implements BlockDevice {
  readonly size: number;
  readonly readOnly = true;
  readonly flags = F_RO;
  private readonly bytes: Uint8Array;

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
    this.size = Math.floor(bytes.length / 512) * 512;
  }

  read(off: number, views: ReadonlyArray<Uint8Array>): void {
    let position = off;
    for (const view of views) {
      const available = Math.max(0, Math.min(view.length, this.bytes.length - position));
      view.set(this.bytes.subarray(position, position + available));
      view.fill(0, available);
      position += view.length;
    }
  }

  write(): never {
    throw new Error("read-only disk");
  }
}

const DISK_FLAGS = F_FLUSH | F_DISCARD | F_WRITE_ZEROES;

const isAllZero = (bytes: Uint8Array): boolean => bytes.every((byte) => byte === 0);

/**
 * A persistent BlockDevice over fixed 4 KiB chunks. Partial chunks are
 * read-modify-written and all-zero chunks are dropped, so a sparse ext4 disk
 * costs only its written blocks.
 */
export class SqlBlockDevice implements BlockDevice {
  readonly size: number;
  readonly blockSize = 512;
  readonly flags = DISK_FLAGS;
  readonly persistent = true;

  flushSeq = 0;
  private readonly store: ChunkStore;
  private flushWaiters: Array<() => void> = [];

  constructor(store: ChunkStore, size: number) {
    this.store = store;
    this.size = Math.floor(size / 512) * 512;
  }

  read(off: number, views: ReadonlyArray<Uint8Array>): void {
    let position = off;
    for (const view of views) {
      let written = 0;
      while (written < view.length) {
        const chunkIndex = Math.floor(position / CHUNK_SIZE);
        const chunkOffset = position % CHUNK_SIZE;
        const stored = this.store.get(chunkIndex);
        const take = Math.min(view.length - written, CHUNK_SIZE - chunkOffset);
        if (stored === undefined) {
          view.fill(0, written, written + take);
        } else {
          view.set(stored.subarray(chunkOffset, chunkOffset + take), written);
        }
        written += take;
        position += take;
      }
    }
  }

  write(off: number, views: ReadonlyArray<Uint8Array>): void {
    let position = off;
    for (const view of views) {
      let consumed = 0;
      while (consumed < view.length) {
        const chunkIndex = Math.floor(position / CHUNK_SIZE);
        const chunkOffset = position % CHUNK_SIZE;
        const take = Math.min(view.length - consumed, CHUNK_SIZE - chunkOffset);
        if (chunkOffset === 0 && take === CHUNK_SIZE) {
          this.putChunk(chunkIndex, view.subarray(consumed, consumed + take));
        } else {
          const chunk = this.readChunk(chunkIndex);
          chunk.set(view.subarray(consumed, consumed + take), chunkOffset);
          this.putChunk(chunkIndex, chunk);
        }
        consumed += take;
        position += take;
      }
    }
  }

  /** SQLite writes are committed by exec itself, so a flush only counts. */
  flush(): void {
    this.flushSeq += 1;
    for (const resolve of this.flushWaiters.splice(0)) resolve();
  }

  whenFlushed(after: number): Promise<void> {
    if (this.flushSeq > after) return Promise.resolve();
    return new Promise((resolve) => {
      this.flushWaiters.push(resolve);
    });
  }

  discard(off: number, len: number): void {
    this.zeroRange(off, len);
  }

  writeZeroes(off: number, len: number): void {
    this.zeroRange(off, len);
  }

  private zeroRange(off: number, len: number): void {
    const end = Math.min(off + len, this.size);
    let position = off;
    while (position < end) {
      const chunkIndex = Math.floor(position / CHUNK_SIZE);
      const chunkOffset = position % CHUNK_SIZE;
      const take = Math.min(end - position, CHUNK_SIZE - chunkOffset);
      if (chunkOffset === 0 && take === CHUNK_SIZE) {
        this.store.delete(chunkIndex);
      } else {
        const chunk = this.readChunk(chunkIndex);
        chunk.fill(0, chunkOffset, chunkOffset + take);
        this.putChunk(chunkIndex, chunk);
      }
      position += take;
    }
  }

  private readChunk(chunkIndex: number): Uint8Array {
    const chunk = new Uint8Array(CHUNK_SIZE);
    const stored = this.store.get(chunkIndex);
    if (stored !== undefined) chunk.set(stored);
    return chunk;
  }

  private putChunk(chunkIndex: number, data: Uint8Array): void {
    if (isAllZero(data)) {
      this.store.delete(chunkIndex);
      return;
    }
    this.store.put(chunkIndex, data);
  }
}
