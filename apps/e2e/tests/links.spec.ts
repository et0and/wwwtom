import { expect, test, type Page } from "@playwright/test";

/**
 * The manager runs client-side against the adapter. The fixture stack has no
 * auth upstream, so each test pins the session response; `/links` reaches the
 * simulator's seed through the fixture project's `x-use-simulator` header.
 */

const ADAPTER_SESSION = "http://localhost:8788/auth/get-session";

type SessionBody = { user: { email: string; name: string } } | null;

const routeSession = async (page: Page, body: SessionBody): Promise<void> => {
  await page.route(ADAPTER_SESSION, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(body),
    }),
  );
};

test("signed-out /link offers GitHub sign-in", async ({ page }) => {
  await routeSession(page, null);
  await page.goto("/link");

  await expect(page.getByRole("heading", { name: "Bookmarks", level: 1 })).toBeVisible();
  await expect(page.getByText("Sign in with GitHub to manage bookmarks.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in with GitHub" })).toBeVisible();
});

test("signed-in /link lists the fixture bookmarks", async ({ page }) => {
  await routeSession(page, { user: { email: "admin@example.com", name: "Tom" } });
  await page.goto("/link");

  await expect(page.getByRole("link", { name: "Fixture", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Private fixture", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "New bookmark" })).toBeVisible();
});
