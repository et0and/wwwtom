import { test, expect } from "@playwright/test";
import { fixtureGuestbookEntries, GUESTBOOK_HANDLE_PLACEHOLDER } from "../src/fixture-stores";

test.describe("guestbook", () => {
  test.describe.configure({ mode: "serial" });

  test("every fixture signature renders", async ({ page }) => {
    await page.goto("/guestbook");
    await expect(page.getByRole("heading", { name: "Guestbook", level: 1 })).toBeVisible();
    await expect(page.locator(".guestbook-entry").first()).toBeVisible({ timeout: 20_000 });

    for (const entry of fixtureGuestbookEntries) {
      await expect(page.getByText(entry.message)).toBeVisible();
      await expect(
        page
          .locator(".guestbook-entry", { hasText: entry.message })
          .getByText(entry.fediverse_username),
      ).toBeVisible();
    }
  });

  test("the sign-in affordance is present when signed out", async ({ page }) => {
    await page.goto("/guestbook");
    await expect(page.getByText(/Sign in with your Fediverse account/i)).toBeVisible();
    await expect(page.getByPlaceholder(GUESTBOOK_HANDLE_PLACEHOLDER)).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  });

  test("the signatures list is driven by the fixture store", async ({ page }) => {
    await page.goto("/guestbook");
    await expect(page.locator(".guestbook-entry")).toHaveCount(fixtureGuestbookEntries.length);
  });
});
