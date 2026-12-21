import { defineConfig, devices } from "@playwright/test";

const WEB_URL = process.env.E2E_STAGING_URL ?? "https://staging-web.tom.so";

export default defineConfig({
  testDir: "./tests-staging",
  fullyParallel: true,
  forbidOnly: true,
  retries: process.env.CI === "true" || process.env.CI === "1" ? 2 : 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: WEB_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
