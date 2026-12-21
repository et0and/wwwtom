import { describe, expect, it } from "vitest";
import { Schema, SchemaAST } from "effect";
import {
  CmsPostSchema,
  CmsPostSummarySchema,
  CmsWorkSchema,
  CmsWorkSummarySchema,
} from "@tom/schemas/cms";

const structKeys = (schema: Schema.Schema<unknown>): Array<string> => {
  const ast = schema.ast;
  if (!SchemaAST.isObjects(ast)) throw new Error("expected a struct schema");
  return ast.propertySignatures.map((signature) => String(signature.name)).sort();
};

const BODY_KEYS = ["content", "html"];

describe("cms summary shapes", () => {
  it("matches CmsPostSchema minus the body", () => {
    const full = structKeys(CmsPostSchema).filter((key) => !BODY_KEYS.includes(key));
    expect(structKeys(CmsPostSummarySchema)).toEqual(full);
  });

  it("matches CmsWorkSchema minus the body", () => {
    const full = structKeys(CmsWorkSchema).filter((key) => !BODY_KEYS.includes(key));
    expect(structKeys(CmsWorkSummarySchema)).toEqual(full);
  });
});
