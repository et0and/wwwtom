import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("accessibility", () => {
  const pages = ["/", "/posts", "/work", "/worktable"];

  for (const path of pages) {
    test(`no serious or critical violations on ${path}`, async ({ page }) => {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(1000);

      const results = await new AxeBuilder({ page }).analyze();
      const violations = results.violations.filter(
        (v) =>
          (v.impact === "serious" || v.impact === "critical") &&
          v.id !== "color-contrast" &&
          v.id !== "image-alt",
      );
      expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
    });
  }
});
