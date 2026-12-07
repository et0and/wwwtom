import { Effect } from "effect";
import { expect, test } from "vitest";

import { generateChipImages } from "../home/chip";

const seed = {
  time: "12:34",
  timezone: "Asia/Tokyo",
  userAgent: "test-agent",
  day: "2026-12-07",
};

test("generates deterministic, varied chip floorplans", async () => {
  const first = await Effect.runPromise(generateChipImages(seed, 4));
  const second = await Effect.runPromise(generateChipImages(seed, 4));

  expect(first).toHaveLength(4);
  expect(first).toEqual(second);
  expect(new Set(first).size).toBe(4);

  for (const image of first) {
    expect(image.startsWith("data:image/svg+xml")).toBe(true);
    const svg = decodeURIComponent(image.slice(image.indexOf(",") + 1));
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("<pattern");
    expect(svg).toContain("SRAM_");
    expect(svg).toContain("FLOORPLAN");
  }

  const other = await Effect.runPromise(generateChipImages({ ...seed, time: "12:35" }, 4));
  expect(other).not.toEqual(first);
});
