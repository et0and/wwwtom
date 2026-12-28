import { run, step, workflow } from "../builders";
import { actionPins, checkout, setupStep } from "../catalog/actions";
import { nodeHeapEnv } from "../catalog/node";
import {
  bloodDemoPreviewConcurrencyGroup,
  bloodDemoPreviewEnv,
  closedAction,
  notClosedAction,
  prStage,
} from "../catalog/preview";

/**
 * Blood demo preview: build the static blood-web demo in `apps/blood-demo`
 * and upload it as Worker assets, tear the stage down when the PR closes.
 *
 * Path-filtered so unrelated PRs never pay for the Blood toolchain: the
 * demo is an experiment, and its preview exists for a human to click, not
 * as a gate. `build.sh` pins and SHA-256-verifies the Blood compiler; the
 * runner only needs clang + wasm-ld for the wasm32 island.
 */
export const previewBloodDemo = workflow("preview-blood-demo", {
  name: "Blood demo preview",
  on: {
    pull_request: {
      types: ["opened", "synchronize", "reopened", "closed"],
      branches: ["dev"],
      paths: [
        "apps/blood-demo/**",
        "infra/apps/blood-demo.run.ts",
        "packages/workflows/src/definitions/preview-blood-demo.ts",
        ".github/workflows/preview-blood-demo.yml",
      ],
    },
  },
  permissions: { contents: "read", issues: "write", "pull-requests": "write" },
  concurrency: {
    group: bloodDemoPreviewConcurrencyGroup,
    "cancel-in-progress": true,
  },
  env: nodeHeapEnv(),
  jobs: {
    deploy: {
      if: notClosedAction,
      name: "Deploy Blood demo preview",
      "runs-on": "ubuntu-latest",
      env: bloodDemoPreviewEnv(prStage),
      steps: [
        checkout(),
        setupStep(),
        step({
          name: "Install LLVM for the wasm32 island",
          run: "sudo apt-get update && sudo apt-get install -y clang lld",
        }),
        step({
          name: "Cache the pinned Blood toolchain",
          uses: actionPins.cache,
          with: {
            path: "apps/blood-demo/target/toolchain",
            key: "${{ runner.os }}-blood-0.0.25",
          },
        }),
        run("Deploy Blood demo preview stage", "pnpm deploy:blood-demo --yes"),
      ],
    },
    destroy: {
      if: closedAction,
      name: "Destroy Blood demo preview",
      "runs-on": "ubuntu-latest",
      env: bloodDemoPreviewEnv(prStage),
      steps: [
        // Teardown needs the infra code and secrets, not the PR head (which
        // may already be deleted on close).
        checkout("Checkout", { ref: "dev" }),
        setupStep(),
        run("Destroy Blood demo preview stage", "pnpm destroy:blood-demo --yes"),
      ],
    },
  },
});
