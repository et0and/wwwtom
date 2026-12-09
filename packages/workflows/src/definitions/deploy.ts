import { step, workflow } from "../builders";
import { checkout, setupStep } from "../catalog/actions";
import {
  alchemyEnv,
  auxiliaryStacks,
  deployChain,
  deployStacks,
  edgeStacks,
  stageConcurrencyGroup,
  stageExpression,
  stageLabel,
} from "../catalog/alchemy";
import { nodeHeapEnv } from "../catalog/node";

/**
 * Pushes to dev deploy the staging stage. Production is a manual
 * workflow_dispatch with its own environment approval gate, so the `stage`
 * input drives the environment, stage, and concurrency group of the run.
 *
 * On-demand stacks (the runner, the bot) are not part of the stage pipeline,
 * but their credentials only exist here, so `stack` selects one to deploy
 * alone. A push never sets it, so the staging path is unchanged.
 */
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
        stack: {
          description: "Deploy only this on-demand stack. Leave blank to deploy every stage stack",
          required: false,
          type: "choice",
          options: ["all", ...auxiliaryStacks],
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
        // Full history so `git describe --tags` can stamp the release version
        // into the web build.
        checkout("Checkout", { "fetch-depth": 0 }),
        setupStep(),
        step({
          name: "Deploy infrastructure",
          if: "github.event_name == 'push' || inputs.stack == '' || inputs.stack == 'all'",
          run: deployChain(deployStacks),
        }),
        // Each on-demand stack has an explicit root script and no place in the
        // stage chain, so one dispatch input deploys exactly one of them.
        // `edge` is left out on purpose: it owns zone-level rules and keeps the
        // production gate on the step below.
        ...auxiliaryStacks
          .filter((stack) => stack !== "edge")
          .map((stack) =>
            step({
              name: `Deploy on-demand stack: ${stack}`,
              if: `github.event_name == 'workflow_dispatch' && inputs.stack == '${stack}'`,
              run: `pnpm deploy:${stack} --yes`,
            }),
          ),
        // Zone-level rules are shared by every stage, so exactly one stage may
        // own them. Production only: a staging run would rewrite the same
        // rulesets from a second Alchemy state and the two would drift.
        step({
          name: "Deploy zone edge rules",
          if: "github.event_name == 'workflow_dispatch' && inputs.stage == 'production' && (inputs.stack == '' || inputs.stack == 'all' || inputs.stack == 'edge')",
          run: deployChain(edgeStacks),
        }),
      ],
    },
  },
});
