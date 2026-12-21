import { test, expect, type Route } from "@playwright/test";

const TITLES = ["Drift", "Halo", "After Rain", "Canon", "Low", "Dust", "Static", "Haze", "Gust"];

const RED_PIXEL_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const GARDEN_PATH = "/work/wwwork/garden";

test.describe("garden", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("https://cdn.tom.so/**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "image/png",
        body: Buffer.from(RED_PIXEL_PNG, "base64"),
      }),
    );
  });

  test("lists every piece in display order", async ({ page }) => {
    await page.goto(GARDEN_PATH);
    await expect(page.getByRole("heading", { name: "Garden", level: 1 })).toBeVisible();
    await expect(page.locator("button[aria-pressed]")).toHaveCount(TITLES.length);
    const labels = await page
      .locator("button[aria-pressed]")
      .evaluateAll((buttons) => buttons.map((button) => button.getAttribute("aria-label")));
    expect(labels).toEqual(TITLES.map((title) => `Play ${title}`));
  });

  test("plays the piece for the seed in the URL", async ({ page }) => {
    await page.goto(`${GARDEN_PATH}?seed=planet`);
    await expect(page.getByLabel("Seed")).toHaveValue("planet");

    await page.getByRole("button", { name: "Play Drift" }).click();
    await expect(page.getByRole("button", { name: "Stop Drift" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page).toHaveURL(/seed=planet/);
    await expect(page).toHaveURL(/piece=drift/);

    await page.getByRole("button", { name: "Stop Drift" }).click();
    await expect(page).not.toHaveURL(/piece=/);
  });

  test("draws a random seed when the URL has none", async ({ page }) => {
    await page.goto(GARDEN_PATH);
    const seed = page.getByLabel("Seed");
    await expect(seed).toHaveValue(/^[0-9a-f]{12}$/);
    const before = await seed.inputValue();
    await expect(page).toHaveURL(new RegExp(`seed=${before}`));

    await page.getByRole("button", { name: "New seed" }).click();
    await expect.poll(() => seed.inputValue()).not.toBe(before);
    const after = await seed.inputValue();
    await expect(page).toHaveURL(new RegExp(`seed=${after}`));
  });
  test("surfaces an engine load failure as an alert", async ({ page }) => {
    await page.route(/\.vite\/deps\/tone/, (route: Route) => route.abort());
    await page.goto(GARDEN_PATH);
    await expect(page.getByLabel("Seed")).toHaveValue(/^[0-9a-f]{12}$/);

    await page.getByRole("button", { name: "Play Drift" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
  });
});
