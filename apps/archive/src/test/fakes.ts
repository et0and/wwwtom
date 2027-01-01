import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { Predicate } from "effect";
import type { CmsD1Binding, CmsD1Statement, CmsR2Binding, CmsR2Object } from "@tom/utils/config";

/**
 * Test doubles that stay honest: D1 is real SQLite running the actual
 * Alchemy migration, R2 is a map with the same put/get/delete surface.
 * `batch` runs in a transaction and rolls back on failure, like D1.
 */

/** Every Alchemy migration, in filename order, so tests run the real schema. */
const migrationsDir = new URL("../../../../infra/archive/migrations/", import.meta.url);
const migrationSql = readdirSync(migrationsDir)
  .filter((name) => name.endsWith(".sql"))
  .sort()
  .map((name) => readFileSync(new URL(name, migrationsDir), "utf8"))
  .join("\n");

export type FakeArchiveStorage = {
  readonly db: CmsD1Binding;
  readonly bucket: CmsR2Binding;
  readonly documentIds: () => ReadonlyArray<string>;
  readonly blobKeys: () => ReadonlyArray<string>;
};

export const makeFakeArchiveStorage = (): FakeArchiveStorage => {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON");
  sqlite.exec(migrationSql);

  const statement = (
    sql: string,
    params: ReadonlyArray<string | number | null>,
  ): CmsD1Statement => ({
    bind: (...values) => statement(sql, values),
    first: <T>() =>
      Promise.resolve(
        // oxlint-disable-next-line anti-slop/no-chained-type-assertions -- SQLite rows are decoded by Schema at the call site
        (sqlite.prepare(sql).get(...params) as unknown as T | undefined) ?? null,
      ),
    all: <T>() =>
      Promise.resolve({
        // oxlint-disable-next-line anti-slop/no-chained-type-assertions -- SQLite rows are decoded by Schema at the call site
        results: sqlite.prepare(sql).all(...params) as unknown as ReadonlyArray<T>,
      }),
    run: () => {
      sqlite.prepare(sql).run(...params);
      return Promise.resolve({ success: true });
    },
  });

  const db: CmsD1Binding = {
    prepare: (sql) => statement(sql, []),
    batch: (statements) => {
      sqlite.exec("BEGIN");
      return Promise.all(statements.map((entry) => entry.run()))
        .then((results) => {
          sqlite.exec("COMMIT");
          return results;
        })
        .catch((error) => {
          sqlite.exec("ROLLBACK");
          throw error;
        });
    },
    exec: (sql) => {
      sqlite.exec(sql);
      return Promise.resolve({ count: 0, duration: 0 });
    },
  };

  const blobs = new Map<string, { bytes: Uint8Array; mime: string }>();
  const bucket: CmsR2Binding = {
    put: (key, value, options) => {
      const bytes = Predicate.isString(value)
        ? new TextEncoder().encode(value)
        : value instanceof Uint8Array
          ? value
          : new Uint8Array(value);
      blobs.set(key, { bytes, mime: options?.httpMetadata?.contentType ?? "" });
      return Promise.resolve({ key });
    },
    get: (key) => {
      const blob = blobs.get(key);
      if (blob === undefined) return Promise.resolve(null);
      const object: CmsR2Object = {
        key,
        size: blob.bytes.byteLength,
        arrayBuffer: () =>
          Promise.resolve(
            blob.bytes.buffer.slice(
              blob.bytes.byteOffset,
              blob.bytes.byteOffset + blob.bytes.byteLength,
            ) as ArrayBuffer,
          ),
      };
      return Promise.resolve(object);
    },
    delete: (key) => {
      blobs.delete(key);
      return Promise.resolve();
    },
  };

  return {
    db,
    bucket,
    documentIds: () =>
      (sqlite.prepare("SELECT id FROM documents ORDER BY id").all() as Array<{ id: string }>).map(
        (row) => row.id,
      ),
    blobKeys: () => [...blobs.keys()].sort(),
  };
};
