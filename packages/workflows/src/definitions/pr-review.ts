import { step, workflow } from "../builders";
import { actionPins, checkout, installOpencodeStep, setupStep } from "../catalog/actions";
import { nodeHeapEnv } from "../catalog/node";

const triagePermissions = JSON.stringify({
  permissions: [
    { action: "edit", resource: "*", effect: "deny" },
    { action: "external_directory", resource: "*", effect: "deny" },
    { action: "webfetch", resource: "*", effect: "deny" },
    { action: "websearch", resource: "*", effect: "deny" },
  ],
});

/**
 * PR triage, done by an agent.
 *
 * One agent reads the diff, decides what matters itself, and posts a single
 * review comment. The model is a cheap flash lane at low reasoning effort —
 * this is triage, not a substitute for a human review.
 *
 * The OpenCode key is minted per run from the job's GitHub OIDC token, so
 * triage needs no long-lived `OPENCODE_API_KEY` secret.
 *
 * Comment only: the agent does not edit, push, approve or merge.
 *
 * The job checks out the base branch first, so the setup action always comes
 * from the base. A second checkout puts the PR head in the workspace before
 * the agent runs, and the workflow itself posts the agent's final response as
 * the single review comment. Fork PRs and drafts are skipped.
 */
export const prReview = workflow("pr-review", {
  name: "PR triage",
  on: {
    pull_request: {
      types: ["opened", "synchronize", "reopened", "ready_for_review"],
      branches: ["dev"],
    },
  },
  permissions: {
    "id-token": "write",
    contents: "read",
    "pull-requests": "write",
    issues: "write",
  },
  // One review per PR, and a new push supersedes the review of the old head:
  // the job only comments, so there is no work to lose by cancelling.
  concurrency: {
    group: "pr-triage-${{ github.event.pull_request.number }}",
    "cancel-in-progress": true,
  },
  env: nodeHeapEnv(),
  jobs: {
    triage: {
      name: "Triage the diff",
      "runs-on": "ubuntu-latest",
      // A cheap triage pass has no reason to run for hours, and the agent can
      // loop on a difficult diff. GitHub's six-hour default is not a cap.
      "timeout-minutes": 30,
      if: "github.event.pull_request.draft == false && github.event.pull_request.head.repo.fork == false",
      steps: [
        checkout("Checkout base branch", {
          ref: "${{ github.event.pull_request.base.sha }}",
          // The merge base is compared against the PR head below; a shallow
          // base leaves it unreachable.
          "fetch-depth": 0,
          "persist-credentials": false,
        }),
        // Resolve the merge base while the full history is still here and hand
        // the agent that commit instead: `git diff <merge-base> HEAD` compares
        // the same two trees without walking history again.
        step({
          name: "Find the merge base",
          run: [
            "merge_base=$(git merge-base ${{ github.event.pull_request.base.sha }} ${{ github.event.pull_request.head.sha }})",
            'echo "PR_MERGE_BASE=$merge_base" >> "$GITHUB_ENV"',
          ],
        }),
        // The runner's default Node is older than the pnpm this repo pins, so
        // the agent's own tooling needs Node 24 and pnpm on the job PATH. It
        // installs dependencies itself; nothing here needs them.
        setupStep({ install: "false" }),
        installOpencodeStep(),
        // GitHub's OIDC token stands in for a static key: exchange it for a
        // short-lived OpenCode token and hand that to the run below.
        step({
          name: "Sign in to OpenCode",
          env: { AUDIENCE: "https://opencode.ai/console" },
          run: [
            'oidc=$(curl -sSf --oauth2-bearer "$ACTIONS_ID_TOKEN_REQUEST_TOKEN" \\',
            '  "$ACTIONS_ID_TOKEN_REQUEST_URL&audience=$AUDIENCE" | jq -r .value)',
            "token=$(curl -sSf https://opencode.ai/console/auth/oauth/token \\",
            "  -d grant_type=urn:ietf:params:oauth:grant-type:token-exchange \\",
            "  -d subject_token_type=urn:ietf:params:oauth:token-type:jwt \\",
            "  -d client_id=sk_3b1da149-c15b-42c3-824c-f47edcf59704 \\",
            '  -d subject_token="$oidc" | jq -r .access_token)',
            'echo "::add-mask::$token"',
            'echo "OPENCODE_API_KEY=$token" >> "$GITHUB_ENV"',
          ],
        }),
        step({
          name: "Checkout PR head",
          uses: actionPins.checkout,
          with: {
            ref: "${{ github.event.pull_request.head.sha }}",
            "fetch-depth": 0,
            "persist-credentials": false,
          },
        }),
        // Headless CI has no one to answer a permission prompt. The agent may
        // read and inspect the checkout, but cannot edit files, reach outside
        // it, or use the network.
        step({
          name: "Triage",
          env: {
            HUSKY: "0",
            OPENCODE_CONFIG_CONTENT: triagePermissions,
            PROMPT: [
              "Triage pull request #${{ github.event.pull_request.number }}",
              "against its base branch. The PR head is checked out; see the",
              "change with `git diff ${{ env.PR_MERGE_BASE }} HEAD`, and read",
              "the files it touches for the parts that matter. Do not use `gh`",
              "or the network, and stay inside the checkout. External",
              "directory access, edits, webfetch and websearch are denied.",
              "",
              "Report only what is genuinely wrong: real defects, and",
              "violations of AGENTS.md or the nearest AGENTS.md in a",
              "directory. Skip style nits, anything a formatter or linter",
              "already catches, and anything already correct.",
              "",
              "End with the review comment: the findings that matter, most",
              "important first, each with the file and the reason. Say plainly",
              "when a change is fine. If you find nothing, say so in one line.",
              "Your final response is posted as the single PR comment.",
              "",
              "Do not edit files, do not push, do not approve, and do not",
              "merge: this run must not change the branch it reviews.",
            ].join("\n"),
          },
          run: [
            'opencode run --standalone --auto --archived --model "opencode-go/deepseek-v4.1-flash#low" "$PROMPT" > "$RUNNER_TEMP/triage.md"',
          ],
        }),
        step({
          name: "Post triage comment",
          env: {
            GH_TOKEN: "${{ github.token }}",
            PR_NUMBER: "${{ github.event.pull_request.number }}",
          },
          run: ['gh pr comment "$PR_NUMBER" --body-file "$RUNNER_TEMP/triage.md"'],
        }),
      ],
    },
  },
});
