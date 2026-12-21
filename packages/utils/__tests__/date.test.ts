import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime } from "../src/date";

describe("formatDate", () => {
  it("formats a valid date string with long month", () => {
    const formatted = formatDate("2026-09-21");
    expect(formatted).toContain("21 September 2026");
  });

  it("renders the Auckland calendar day, not the UTC day", () => {
    expect(formatDate("2026-09-21T12:30:00.000Z")).toContain("22 September 2026");
  });

  it("returns empty for null and unparseable input", () => {
    expect(formatDate(null)).toBe("");
    expect(formatDate("not-a-date")).toBe("");
  });

  it("reads a zone-less string as UTC, not as the host timezone", () => {
    expect(formatDate("2026-09-21T10:30")).toBe(formatDate("2026-09-21T10:30:00.000Z"));
  });

  it("renders a Date object empty", () => {
    expect(formatDate(new Date("2026-09-21T10:30:00.000Z"))).toBe("");
  });
});

describe("formatDateTime", () => {
  it("formats a valid date string with time", () => {
    const formatted = formatDateTime("2026-09-21T10:30:00Z");
    expect(formatted).toContain("21 September 2026");
    expect(formatted).toContain("10:30 pm");
  });

  it("renders the Auckland calendar day, not the UTC day", () => {
    expect(formatDateTime("2026-09-21T12:30:00.000Z")).toContain("22 September 2026");
  });

  it("returns empty for null and unparseable input", () => {
    expect(formatDateTime(null)).toBe("");
    expect(formatDateTime("not-a-date")).toBe("");
  });

  it("is stable across host timezones", () => {
    const previous = process.env.TZ;
    try {
      process.env.TZ = "Pacific/Auckland";
      const nz = formatDateTime("2026-09-21T10:30:00.000Z");
      process.env.TZ = "America/New_York";
      expect(formatDateTime("2026-09-21T10:30:00.000Z")).toBe(nz);
    } finally {
      if (previous === undefined) delete process.env.TZ;
      else process.env.TZ = previous;
    }
  });
});
