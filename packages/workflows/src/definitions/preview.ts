import { step, workflow } from "../builders";
import { checkout, setupStep } from "../catalog/actions";
import { deployChain, destroySteps, previewDestroyStacks, previewStacks } from "../catalog/alchemy";
import { nodeHeapEnv } from "../catalog/node";
import {
  closedAction,
  notClosedAction,
  previewConcurrencyGroup,
  previewEnv,
  previewFailureEnv,
  previewSuccessEnv,
  prStage,
} from "../catalog/preview";

export const preview = workflow("preview", {
  name: "PR preview",
  on: {
    pull_request: {
      types: ["opened", "synchronize", "reopened", "closed"],
      branches: ["dev"],
    },
  },
  permissions: {
    contents: "read",
    issues: "write",
    "pull-requests": "write",
    "id-token": "write",
  },
  concurrency: { group: previewConcurrencyGroup, "cancel-in-progress": true },
  env: nodeHeapEnv(),
  jobs: {
    deploy: {
      if: notClosedAction,
      name: "Deploy PR preview",
      "runs-on": "ubuntu-latest",
      env: previewEnv(prStage),
      steps: [
        checkout("Checkout", { "fetch-depth": 0 }),
        setupStep(),
        step({
          name: "Deploy preview stage",
          run: deployChain(previewStacks),
          env: previewSuccessEnv,
        }),
        step({
          name: "Mark preview comment failed",
          if: "failure()",
          run: "pnpm deploy:preview --yes",
          env: previewFailureEnv,
        }),
      ],
    },
    destroy: {
      if: closedAction,
      name: "Destroy PR preview",
      "runs-on": "ubuntu-latest",
      env: previewEnv(prStage),
      steps: [
        checkout("Checkout", { ref: "dev" }),
        setupStep(),
        ...destroySteps(previewDestroyStacks),
      ],
    },
  },
});
