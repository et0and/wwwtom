import { defineConfig, devices } from "@playwright/test";

const SIMULATOR_URL = "http://127.0.0.1:8789";
const ADAPTER_URL = "http://127.0.0.1:8788";
const WEB_URL = "http://127.0.0.1:3000";
const EDITOR_URL = "http://localhost:5174";
const IS_CI = process.env.CI === "true" || process.env.CI === "1";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: IS_CI,
  retries: IS_CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 8_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  projects: [
    {
      name: "fixture",
      testIgnore: ["editor.spec.ts"],
      use: {
        ...devices["Desktop Chrome"],
        baseURL: WEB_URL,
        extraHTTPHeaders: { "x-use-simulator": "1" },
        trace: "on-first-retry",
        screenshot: "only-on-failure",
        video: "off",
      },
    },
    {
      name: "editor",
      testMatch: ["editor.spec.ts"],
      use: {
        ...devices["Desktop Chrome"],
        baseURL: EDITOR_URL,
        extraHTTPHeaders: { "x-use-simulator": "1" },
        trace: "on-first-retry",
        screenshot: "only-on-failure",
        video: "off",
      },
    },
  ],
  webServer: [
    {
      command: "pnpm --filter @tom/simulator start",
      url: `${SIMULATOR_URL}/v3/channels/toms-place`,
      reuseExistingServer: !IS_CI,
      timeout: 60_000,
    },
    {
      command: `SIMULATOR_URL=${SIMULATOR_URL} pnpm --filter @tom/e2e exec tsx server/adapter.ts`,
      url: `${ADAPTER_URL}/content/posts?page=1&pageSize=1`,
      reuseExistingServer: !IS_CI,
      timeout: 60_000,
    },
    {
      command: "pnpm --filter @tom/web exec vite dev --host 127.0.0.1 --port 3000 --strictPort",
      url: `${WEB_URL}/robots.txt`,
      reuseExistingServer: !IS_CI,
      timeout: 60_000,
    },
    {
      command: "pnpm --filter @tom/editor exec vite dev --host localhost --port 5174 --strictPort",
      url: `${EDITOR_URL}/`,
      reuseExistingServer: !IS_CI,
      timeout: 60_000,
    },
  ],
});
