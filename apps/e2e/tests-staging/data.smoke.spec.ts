import { test, expect, type Page } from "@playwright/test";
import { expectNoPageErrors } from "../src/helpers";

const expectNoErrors = async (page: Page): Promise<void> => {
  await expectNoPageErrors(page)();
};

const FIRST_DETAIL_HREF = /\/posts\/[^/?]/;

test.describe("staging real data", () => {
  test("posts index hydrates the CMS list and a detail page renders", async ({ page }) => {
    await page.goto("/posts");
    await expect(page.getByRole("heading", { name: "Writing", level: 1 })).toBeVisible();

    const postLink = page.locator(`a[href^="/posts/"]`).first();
    await expect(postLink).toBeVisible();

    await postLink.click();
    await expect(page).toHaveURL(FIRST_DETAIL_HREF);
    await expect(page.getByRole("article")).toBeVisible();
    await expect(page).toHaveTitle(/Tom Hackshaw/);
    await expectNoErrors(page);
  });

  test("work index hydrates the CMS list and a detail page renders", async ({ page }) => {
    await page.goto("/work");
    await expect(page.getByRole("heading", { name: "Work", level: 1 })).toBeVisible();

    const workLink = page.locator(`a[href^="/work/"]`).first();
    await expect(workLink).toBeVisible();

    await workLink.click();
    await expect(page.url()).toMatch(/\/work\/[^/?]/);
    await expect(page.getByRole("article")).toBeVisible();
    await expectNoErrors(page);
  });

  test("guestbook page renders without signing", async ({ page }) => {
    await page.goto("/guestbook");
    await expect(page.getByRole("heading", { name: "Guestbook", level: 1 })).toBeVisible();

    const handleInput = page.locator('[name="handle"]');
    if (await handleInput.count()) {
      await expect(handleInput).toBeVisible();
    } else {
      await expect(page.locator('textarea[name="message"]')).toBeVisible();
    }
    await expectNoErrors(page);
  });

  test("guestbook entries API returns an entry list from the stage database", async ({
    request,
  }) => {
    test.setTimeout(180_000);
    const adapter = process.env.E2E_STAGING_ADAPTER_URL ?? "https://staging-adapter.tom.so";
    await expect
      .poll(
        async () => {
          const response = await request.get(`${adapter}/guestbook/entries`);
          const body = await response.json().catch(() => null);
          return { status: response.status(), isList: Array.isArray(body) };
        },
        { message: "guestbook entries must answer 200 with a list", timeout: 120_000 },
      )
      .toEqual({ status: 200, isList: true });
  });
});
