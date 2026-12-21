import { step, workflow } from "../builders";
import { actionPins, checkout, setupStep } from "../catalog/actions";
import { nodeHeapEnv } from "../catalog/node";

export const e2e = workflow("e2e", {
  name: "E2E",
  on: {
    schedule: [{ cron: "17 2 * * *" }],
    workflow_dispatch: null,
    pull_request: { branches: ["dev"] },
  },
  permissions: { contents: "read", actions: "read" },
  concurrency: {
    group: "e2e-${{ github.event.pull_request.number || github.ref }}",
    "cancel-in-progress": true,
  },
  env: nodeHeapEnv(),
  jobs: {
    playwright: {
      name: "Playwright (tom.so + Camus editor)",
      "runs-on": "ubuntu-latest",
      "timeout-minutes": 30,
      steps: [
        checkout(),
        setupStep({ "install-playwright": "true" }),
        step({ uses: actionPins.setupBun, with: { "bun-version": "1.4.5" } }),
        step({
          name: "Run e2e suite",
          run: "pnpm --filter @tom/e2e test:e2e",
          env: { CI: "true", SIMULATOR_URL: "http://127.0.0.1:8789" },
        }),
        step({
          name: "Run adapter-simulator stack model",
          run: [
            "set -euo pipefail",
            "pnpm --filter @tom/simulator start &",
            "SIMULATOR_PID=$!",
            "SIMULATOR_URL=http://127.0.0.1:8789 pnpm --filter @tom/e2e exec tsx server/adapter.ts &",
            "ADAPTER_PID=$!",
            'trap \'kill "$SIMULATOR_PID" "$ADAPTER_PID" 2>/dev/null || true\' EXIT',
            "for i in $(seq 1 30); do",
            "  if curl -sf -H 'x-use-simulator: 1' 'http://127.0.0.1:8788/content/posts?page=1&pageSize=1' >/dev/null; then break; fi",
            "  sleep 1",
            "done",
            "curl -sf -H 'x-use-simulator: 1' 'http://127.0.0.1:8788/content/posts?page=1&pageSize=1' >/dev/null || { echo 'stack not ready: adapter or simulator did not answer' >&2; exit 1; }",
            "pnpm test:tear:stack",
          ],
          env: { SIMULATOR_URL: "http://127.0.0.1:8789" },
        }),
        step({
          name: "Upload Playwright report",
          if: "failure()",
          uses: actionPins.uploadArtifact,
          with: {
            name: "playwright-report",
            path: "apps/e2e/playwright-report/",
            "retention-days": 7,
          },
        }),
        step({
          name: "Upload test traces",
          if: "failure()",
          uses: actionPins.uploadArtifact,
          with: {
            name: "test-results",
            path: "apps/e2e/test-results/",
            "retention-days": 7,
          },
        }),
      ],
    },
  },
});
