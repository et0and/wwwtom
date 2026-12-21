import { run, step, workflow } from "../builders";
import { checkout, setupStep } from "../catalog/actions";

const MAX_MUTANTS = 40;

const STICKY_MARKER = "<!-- mutant.cafe -->";

export const mutation = workflow("mutation", {
  name: "Mutation advisory",
  on: {
    pull_request: { branches: ["dev"] },
  },
  permissions: { contents: "read", "pull-requests": "write" },
  concurrency: {
    group: "mutation-${{ github.event.pull_request.number }}",
    "cancel-in-progress": true,
  },
  jobs: {
    mutants: {
      name: "mutant.cafe (@tom/utils)",
      "runs-on": "ubuntu-latest",
      "timeout-minutes": 20,
      steps: [
        checkout("Checkout", { "fetch-depth": 0 }),
        setupStep(),
        run("Check changed bodies", [
          'pnpm --filter @tom/utils test:mutants --in-diff-range "origin/${{ github.base_ref }}...HEAD" ' +
            `--max-mutants ${MAX_MUTANTS} --format github --advisory ` +
            '--summary-md "$GITHUB_WORKSPACE/mutant-summary.md"',
        ]),
        step({
          name: "Update the sticky comment",
          if: "github.event.pull_request.head.repo.full_name == github.repository",
          env: { GH_TOKEN: "${{ github.token }}" },
          run: [
            'PR="${{ github.event.pull_request.number }}"',
            `EXISTING=$(gh pr view "$PR" --json comments --jq '.comments[] | select(.body | startswith("${STICKY_MARKER}")) | .id' | tail -n 1)`,
            'if [ -n "$EXISTING" ]; then',
            "  jq -n --rawfile body \"$GITHUB_WORKSPACE/mutant-summary.md\" '{body: $body}' \\",
            '    | gh api -X PATCH "repos/${{ github.repository }}/issues/comments/$EXISTING" --input -',
            "else",
            '  gh pr comment "$PR" --body-file "$GITHUB_WORKSPACE/mutant-summary.md"',
            "fi",
          ],
        }),
      ],
    },
  },
});
