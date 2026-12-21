import { run, step, workflow } from "../builders";
import { checkout, setupStep } from "../catalog/actions";
import {
  alchemyEnv,
  deployChain,
  deployStacks,
  edgeStacks,
  stageConcurrencyGroup,
  stageExpression,
  stageLabel,
} from "../catalog/alchemy";
import { nodeHeapEnv } from "../catalog/node";

export const deploy = workflow("deploy", {
  name: "Deploy",
  on: {
    workflow_dispatch: {
      inputs: {
        stage: {
          description: "Alchemy stage to deploy",
          required: true,
          type: "choice",
          options: ["production", "staging", "dev"],
        },
      },
    },
    push: { branches: ["dev"] },
  },
  permissions: { contents: "read", "id-token": "write" },
  concurrency: { group: stageConcurrencyGroup, "cancel-in-progress": true },
  env: nodeHeapEnv(),
  jobs: {
    deploy: {
      name: stageLabel,
      "runs-on": "ubuntu-latest",
      environment: stageExpression,
      env: alchemyEnv(stageExpression),
      steps: [
        checkout("Checkout", { "fetch-depth": 0 }),
        setupStep(),
        run("Deploy infrastructure", deployChain(deployStacks)),
        step({
          name: "Deploy zone edge rules",
          if: "github.event_name == 'workflow_dispatch' && inputs.stage == 'production'",
          run: deployChain(edgeStacks),
        }),
      ],
    },
  },
});
