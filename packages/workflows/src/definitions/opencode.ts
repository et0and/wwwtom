import { step, workflow } from "../builders";
import { checkout, installOpencodeStep, setupStep } from "../catalog/actions";
import { nodeHeapEnv } from "../catalog/node";
import { secret } from "../catalog/secrets";

const onPullRequest =
  "steps.oc.outputs.triggered == 'true' && (github.event_name == 'pull_request_review_comment' || github.event.issue.pull_request != null)";

/**
 * The trigger and author check lives in the shared oc-gate composite: the job
 * runs on every comment and gates its real steps on the `triggered` output.
 */
export const opencode = workflow("opencode", {
  name: "opencode",
  on: {
    issue_comment: { types: ["created"] },
    pull_request_review_comment: { types: ["created"] },
  },
  env: nodeHeapEnv(),
  jobs: {
    opencode: {
      "runs-on": "ubuntu-latest",
      if: "github.actor == 'et0and'",
      permissions: {
        contents: "write",
        "pull-requests": "write",
        issues: "write",
      },
      steps: [
        checkout("Checkout repository", { "persist-credentials": true }),
        step({
          name: "OpenCode gate",
          id: "oc",
          uses: "./.github/actions/oc-gate",
          with: { "allowed-users": "et0and" },
        }),
        step({
          ...setupStep(),
          if: "steps.oc.outputs.triggered == 'true'",
        }),
        step({
          ...installOpencodeStep(),
          if: "steps.oc.outputs.triggered == 'true'",
        }),
        step({
          name: "Reject fork PR",
          if: "steps.oc.outputs.triggered == 'true'",
          env: {
            GH_TOKEN: "${{ github.token }}",
            PR_NUMBER: "${{ github.event.pull_request.number || github.event.issue.number }}",
          },
          run: [
            'head=$(gh api "repos/${{ github.repository }}/pulls/$PR_NUMBER" --jq .head.repo.full_name)',
            'if [[ "$head" != "${{ github.repository }}" ]]; then',
            '  echo "fork PRs are not processed" >&2',
            "  exit 1",
            "fi",
          ],
        }),
        step({
          name: "Reject stale comment",
          if: onPullRequest,
          env: {
            GH_TOKEN: "${{ github.token }}",
            PR_NUMBER: "${{ github.event.pull_request.number || github.event.issue.number }}",
            COMMENT_AT: "${{ github.event.comment.created_at }}",
          },
          run: [
            'pushed_at=$(gh api "repos/${{ github.repository }}/pulls/$PR_NUMBER" --jq .pushed_at)',
            'if [[ $(date -d "$pushed_at" +%s) -gt $(date -d "$COMMENT_AT" +%s) ]]; then',
            '  echo "PR changed after the triggering comment; ask again on the new head" >&2',
            "  exit 1",
            "fi",
          ],
        }),
        step({
          name: "Checkout PR branch",
          if: onPullRequest,
          env: {
            GH_TOKEN: "${{ github.token }}",
            PR_NUMBER: "${{ github.event.pull_request.number || github.event.issue.number }}",
          },
          run: ['gh pr checkout "$PR_NUMBER"'],
        }),
        step({
          name: "Configure git author",
          if: "steps.oc.outputs.triggered == 'true'",
          run: [
            'git config user.name "opencode-agent[bot]"',
            'git config user.email "opencode-agent[bot]@users.noreply.github.com"',
          ],
        }),
        step({
          name: "Run opencode",
          id: "agent",
          if: "steps.oc.outputs.triggered == 'true'",
          env: {
            OPENCODE_API_KEY: secret("OPENCODE_API_KEY"),
            HUSKY: "true",
            PROMPT: [
              "Respond to this comment on #${{ github.event.pull_request.number || github.event.issue.number }}.",
              "",
              "Comment from @${{ github.event.comment.user.login }}:",
              "> ${{ github.event.comment.body }}",
              "",
              "Review the context of the discussion, make any requested changes if appropriate, and respond clearly to the comment.",
              "",
              "When making changes on a pull request:",
              "- Commit with a clear message referencing the comment",
              "- Push to the existing branch",
              "- Only modify files relevant to the request",
            ].join("\n"),
          },
          run: [
            'opencode run --standalone --auto --archived --model "opencode-go/muse-spark-1.3-contributor" "$PROMPT" > "$RUNNER_TEMP/opencode-response.md"',
          ],
        }),
        step({
          name: "Commit and push remaining changes",
          id: "push",
          if: onPullRequest,
          run: [
            'if [[ -n "$(git status --porcelain)" ]]; then',
            "  git add -A",
            '  git commit --no-verify -m "chore(opencode): apply requested changes"',
            "fi",
            "git push",
          ],
        }),
        step({
          name: "Post response",
          if: "always() && steps.oc.outputs.triggered == 'true'",
          env: {
            GH_TOKEN: "${{ github.token }}",
            NUMBER: "${{ github.event.pull_request.number || github.event.issue.number }}",
            OUTCOME: "${{ steps.agent.outcome }}",
            PUSH_OUTCOME: "${{ steps.push.outcome }}",
          },
          run: [
            'if [[ "$OUTCOME" == "success" && ( "$PUSH_OUTCOME" == "success" || "$PUSH_OUTCOME" == "skipped" ) && -s "$RUNNER_TEMP/opencode-response.md" ]]; then',
            '  gh api --method POST "repos/${{ github.repository }}/issues/${NUMBER}/comments" -f body="$(cat "$RUNNER_TEMP/opencode-response.md")"',
            "else",
            '  gh api --method POST "repos/${{ github.repository }}/issues/${NUMBER}/comments" -f body="Something went wrong while processing your request. Please check the workflow logs."',
            "fi",
          ],
        }),
      ],
    },
  },
});
