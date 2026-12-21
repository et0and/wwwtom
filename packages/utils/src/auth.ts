import { Array, Schema, SchemaGetter } from "effect";
import { parseCommaSeparated } from "@tom/schemas/env";

export const NormalizedEntry = Schema.String.pipe(
  Schema.decodeTo(Schema.String, {
    decode: SchemaGetter.transform((entry: string) => entry.trim().toLowerCase()),
    encode: SchemaGetter.transform((entry: string) => entry.trim()),
  }),
);

const normalizeEntry = (entry: string): string => Schema.decodeSync(NormalizedEntry)(entry);

export const toAdminEmailSet = (emails: ReadonlyArray<string>): ReadonlySet<string> =>
  new Set(
    Array.filter(
      Array.map(emails, (email) => normalizeEntry(email)),
      (email) => email !== "",
    ),
  );

export const parseAdminEmails = (value: string | undefined): ReadonlySet<string> =>
  toAdminEmailSet(parseCommaSeparated(value));

export const isAdminEmail = (email: string, allowlist: ReadonlySet<string>): boolean => {
  const normalized = normalizeEntry(email);
  return normalized !== "" && allowlist.has(normalized);
};

export const timingSafeEqual = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  const diff = globalThis.Array.from(
    a,
    (char, index) => char.charCodeAt(0) ^ b.charCodeAt(index),
  ).reduce((acc, code) => acc | code, 0);
  return diff === 0;
};
