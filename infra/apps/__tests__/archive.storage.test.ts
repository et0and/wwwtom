import { describe, expect, it } from "vitest";
import { archiveD1Name, archiveFilesName } from "../../archive/archive.storage.ts";

/**
 * The archive holds real documents, so stage isolation is the contract that
 * keeps a PR preview from reading or deleting them: production keeps its
 * fixed names, every preview gets its own database and bucket, and dev and
 * staging stay on Alchemy's generated names so an existing area is never
 * renamed.
 */

describe("archiveD1Name", () => {
  it("keeps the production database", () => {
    expect(archiveD1Name("production")).toBe("tom-archive");
  });

  it("gives every preview stage its own database", () => {
    expect(archiveD1Name("pr-175")).toBe("wwwtom-archive-d1-pr-175");
    expect(archiveD1Name("pr-176")).toBe("wwwtom-archive-d1-pr-176");
  });

  it("leaves dev and staging on Alchemy's generated names", () => {
    expect(archiveD1Name("dev")).toBeUndefined();
    expect(archiveD1Name("staging")).toBeUndefined();
  });
});

describe("archiveFilesName", () => {
  it("keeps the production bucket", () => {
    expect(archiveFilesName("production")).toBe("tom-archive-documents");
  });

  it("gives every preview stage its own bucket", () => {
    expect(archiveFilesName("pr-175")).toBe("wwwtom-archive-documents-pr-175");
    expect(archiveFilesName("pr-176")).toBe("wwwtom-archive-documents-pr-176");
  });

  it("leaves dev and staging on Alchemy's generated names", () => {
    expect(archiveFilesName("dev")).toBeUndefined();
    expect(archiveFilesName("staging")).toBeUndefined();
  });
});
