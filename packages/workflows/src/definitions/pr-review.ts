import { step, workflow } from "../builders";
import { actionPins, checkout, setupStep } from "../catalog/actions";
import { nodeHeapEnv } from "../catalog/node";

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
  concurrency: {
    group: "pr-triage-${{ github.event.pull_request.number }}",
    "cancel-in-progress": true,
  },
  env: nodeHeapEnv(),
  jobs: {
    triage: {
      name: "Triage the diff",
      "runs-on": "ubuntu-latest",
      "timeout-minutes": 30,
      if: "github.event.pull_request.draft == false && github.event.pull_request.head.repo.fork == false",
      steps: [
        checkout("Checkout base branch", {
          ref: "${{ github.event.pull_request.base.sha }}",
          "fetch-depth": 0,
          "persist-credentials": false,
        }),
        step({
          name: "Find the merge base",
          run: [
            "merge_base=$(git merge-base ${{ github.event.pull_request.base.sha }} ${{ github.event.pull_request.head.sha }})",
            'echo "PR_MERGE_BASE=$merge_base" >> "$GITHUB_ENV"',
          ],
        }),
        setupStep({ install: "false" }),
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
          name: "Triage",
          uses: actionPins.opencode,
          env: {
            HUSKY: "0",
            OPENCODE_CONFIG_CONTENT: '{"permission":{"external_directory":"deny"}}',
          },
          with: {
            model: "opencode-go/deepseek-v4.1-flash",
            variant: "low",
            prompt: [
              "Triage pull request #${{ github.event.pull_request.number }}",
              "against its base branch. The PR head is checked out; see the",
              "change with `git diff ${{ env.PR_MERGE_BASE }} HEAD`, and read",
              "the files it touches for the parts that matter. Do not use `gh`",
              "or the network, and stay inside the checkout — external",
              "directory access is denied.",
              "",
              "Report only what is genuinely wrong: real defects, and",
              "violations of AGENTS.md or the nearest AGENTS.md in a",
              "directory. Skip style nits, anything a formatter or linter",
              "already catches, and anything already correct.",
              "",
              "End with the review comment: the findings that matter, most",
              "important first, each with the file and the reason. Say plainly",
              "when a change is fine. If you find nothing, say so in one line.",
              "The action posts your final response as the single comment.",
              "",
              "Do not edit files, do not push, do not approve, and do not",
              "merge — this run must not change the branch it reviews.",
            ],
          },
        }),
      ],
    },
  },
});
