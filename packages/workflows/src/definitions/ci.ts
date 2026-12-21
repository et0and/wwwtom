import { run, step, workflow } from "../builders";
import { actionPins, checkout, setupStep } from "../catalog/actions";
import { nodeHeapEnv } from "../catalog/node";
import { secret } from "../catalog/secrets";
import { turboEnv, turboTask } from "../catalog/turbo";

const PLATFORMIO_VERSION = "6.2.0";
const ESPRESSIF32_PLATFORM_VERSION = "8.0.0";

export const ci = workflow("ci", {
  name: "CI",
  on: {
    push: { branches: ["dev"] },
    pull_request: { branches: ["dev"] },
  },
  permissions: { contents: "read" },
  env: nodeHeapEnv(),
  jobs: {
    test: {
      name: "Test",
      "runs-on": "ubuntu-latest",
      env: turboEnv(),
      steps: [
        checkout(),
        setupStep(),
        run("Check generated DB types are current", [
          "pnpm --filter @tom/db generate",
          "pnpm exec oxfmt --write packages/types/src/db.ts",
          "git diff --exit-code packages/types/src/db.ts",
        ]),
        run("Check generated workflows are current", [
          "pnpm workflows",
          'if [ -n "$(git status --porcelain -- .github/workflows .github/actions)" ]; then',
          "  git status --short -- .github/workflows .github/actions",
          "  git diff -- .github/workflows .github/actions",
          "  exit 1",
          "fi",
        ]),
        run("Run typecheck", turboTask("typecheck")),
        run("Run lint", turboTask("lint")),
        step({
          name: "Run unit tests",
          run: turboTask("test"),
          env: { ARENA_TOKEN: secret("ARENA_TOKEN") },
        }),
        step({ uses: actionPins.setupBun, with: { "bun-version": "1.4.5" } }),
        step({ name: "Run route-contract model tests", run: "pnpm test:tear" }),
      ],
    },
    firmware: {
      name: "Firmware",
      "runs-on": "ubuntu-latest",
      "timeout-minutes": 30,
      steps: [
        checkout(),
        step({
          name: "Cache PlatformIO",
          uses: actionPins.cache,
          with: {
            path: "~/.platformio",
            key: `\${{ runner.os }}-platformio-${PLATFORMIO_VERSION}-${ESPRESSIF32_PLATFORM_VERSION}-\${{ hashFiles('firmware/frame/platformio.ini') }}`,
          },
        }),
        run("Install PlatformIO", [
          'python3 -m venv "$RUNNER_TEMP/platformio-venv"',
          '"$RUNNER_TEMP/platformio-venv/bin/pip" install --disable-pip-version-check platformio==' +
            PLATFORMIO_VERSION,
          'echo "$RUNNER_TEMP/platformio-venv/bin" >> "$GITHUB_PATH"',
        ]),
        run("Install the pinned ESP32 platform", [
          "cd firmware/frame",
          `pio pkg install --global --platform espressif32@${ESPRESSIF32_PLATFORM_VERSION}`,
        ]),
        run("Write the CI firmware configuration", [
          "cd firmware/frame",
          "cat > include/config.h <<'EOF'",
          "// Generated in CI: placeholder values only.",
          '#define WIFI_SSID ""',
          '#define WIFI_PASSWORD ""',
          '#define ADAPTER_BASE_URL "https://adapter.invalid"',
          '#define CHANNEL_SLUG "ci"',
          '#define FRAME_DEVICE_TOKEN ""',
          "#define FRAME_ROTATION 1",
          "#define FRAME_CYCLE_SECONDS 600",
          '#define TIMEZONE "UTC0"',
          '#define WEATHER_LOCATION "London"',
          "EOF",
        ]),
        run("Compile the frame firmware", ["cd firmware/frame", "pio run --environment tdisplay"]),
      ],
    },
  },
});
