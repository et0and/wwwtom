import { expect, test } from "@playwright/test";

/**
 * The open redirect runs through the web middleware, the adapter and the
 * simulator. The fixture stack answers the public seed with a redirect and
 * the private seed with a 404, which the web layer renders as its own 404.
 */
const PUBLIC_ID = "11111111-1111-4111-8111-111111111111";
const PRIVATE_ID = "22222222-2222-4222-8222-222222222222";

test("a public bookmark redirects to its target", async ({ request }) => {
  const response = await request.get(`/b/${PUBLIC_ID}`, { maxRedirects: 0 });

  expect(response.status()).toBe(302);
  expect(response.headers()["location"]).toBe("https://example.com/fixture");
  expect(response.headers()["cache-control"]).toBe("no-store");
});

test("a private bookmark answers 404", async ({ request }) => {
  const response = await request.get(`/b/${PRIVATE_ID}`, { maxRedirects: 0 });

  expect(response.status()).toBe(404);
});

test("the library lists the public fixture", async ({ page }) => {
  await page.goto("/bookmarks");

  await expect(page.getByRole("heading", { name: "Bookmarks", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Fixture" })).toHaveAttribute(
    "href",
    `/b/${PUBLIC_ID}`,
  );
  await expect(page.getByRole("button", { name: "test" }).first()).toBeVisible();
});
