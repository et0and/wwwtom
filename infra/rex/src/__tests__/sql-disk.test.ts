import { describe, expect, it } from "vitest";
import { CHUNK_SIZE, SqlBlockDevice, type ChunkStore } from "../sql-disk.ts";

const memoryStore = (): ChunkStore & { readonly chunks: Map<number, Uint8Array> } => {
  const chunks = new Map<number, Uint8Array>();
  return {
    chunks,
    get: (chunk) => chunks.get(chunk),
    put: (chunk, data) => {
      chunks.set(chunk, data.slice());
    },
    delete: (chunk) => chunks.delete(chunk),
  };
};

const filled = (value: number, length: number): Uint8Array => new Uint8Array(length).fill(value);

describe("SqlBlockDevice", () => {
  it("reads zeroes from unwritten chunks", () => {
    const device = new SqlBlockDevice(memoryStore(), 1 << 20);
    const view = filled(9, 512);
    device.read(0, [view]);
    expect(view.every((byte) => byte === 0)).toBe(true);
  });

  it("round-trips unaligned writes across chunk boundaries", () => {
    const store = memoryStore();
    const device = new SqlBlockDevice(store, 1 << 20);
    device.write(CHUNK_SIZE - 100, [filled(7, 512)]);

    const view = filled(0, 512);
    device.read(CHUNK_SIZE - 100, [view]);
    expect(view.every((byte) => byte === 7)).toBe(true);

    // The second chunk carries the tail of the write at its start.
    expect(store.chunks.get(1)?.[0]).toBe(7);
    expect(store.chunks.get(0)?.[CHUNK_SIZE - 1]).toBe(7);
  });

  it("scatters and gathers across multiple views", () => {
    const device = new SqlBlockDevice(memoryStore(), 1 << 20);
    device.write(1024, [filled(1, 256), filled(2, 256)]);

    const first = filled(0, 256);
    const second = filled(0, 256);
    device.read(1024, [first, second]);
    expect(first.every((byte) => byte === 1)).toBe(true);
    expect(second.every((byte) => byte === 2)).toBe(true);
  });

  it("read-modify-writes partial chunks without touching neighbours", () => {
    const device = new SqlBlockDevice(memoryStore(), 1 << 20);
    device.write(0, [filled(5, CHUNK_SIZE)]);
    device.write(10, [filled(9, 4)]);

    const view = filled(0, 20);
    device.read(0, [view]);
    expect(view[9]).toBe(5);
    expect(view.subarray(10, 14).every((byte) => byte === 9)).toBe(true);
    expect(view[14]).toBe(5);
  });

  it("drops chunks that become all-zero", () => {
    const store = memoryStore();
    const device = new SqlBlockDevice(store, 1 << 20);
    device.write(0, [filled(3, CHUNK_SIZE)]);
    expect(store.chunks.has(0)).toBe(true);

    device.writeZeroes(0, CHUNK_SIZE);
    expect(store.chunks.has(0)).toBe(false);
  });

  it("discard zeroes only its range", () => {
    const device = new SqlBlockDevice(memoryStore(), 1 << 20);
    device.write(0, [filled(4, 1024)]);
    device.discard(100, 100);

    const view = filled(0, 250);
    device.read(0, [view]);
    expect(view.subarray(0, 100).every((byte) => byte === 4)).toBe(true);
    expect(view.subarray(100, 200).every((byte) => byte === 0)).toBe(true);
    expect(view.subarray(200).every((byte) => byte === 4)).toBe(true);
  });

  it("copies written bytes so later caller mutation cannot corrupt storage", () => {
    const device = new SqlBlockDevice(memoryStore(), 1 << 20);
    const view = filled(6, 512);
    device.write(0, [view]);
    view.fill(0);

    const read = filled(0, 512);
    device.read(0, [read]);
    expect(read.every((byte) => byte === 6)).toBe(true);
  });

  it("resolves whenFlushed after the flush it waited for", async () => {
    const device = new SqlBlockDevice(memoryStore(), 1 << 20);
    let resolved = false;
    const waiting = device.whenFlushed(0).then(() => {
      resolved = true;
    });
    await Promise.resolve();
    expect(resolved).toBe(false);

    device.flush();
    await waiting;
    expect(resolved).toBe(true);
    expect(device.flushSeq).toBe(1);
    await device.whenFlushed(0);
  });
});
