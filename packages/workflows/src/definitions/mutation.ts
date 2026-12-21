import { run, step, workflow } from "../builders";
import { checkout, setupStep } from "../catalog/actions";

/**
 * mutant.cafe replaces each changed function body with a type-valid stand-in
 * and reports the ones the tests do not notice. Advisory: a miss is a review
 * signal, not a merge blocker, and the budget caps the work per PR.
 */
const MAX_MUTANTS = 40;

/**
 * mutant.cafe writes this as the first line of its Markdown summary, so the
 * comment step can find the one comment it owns and update it in place.
 */
const STICKY_MARKER = "<!-- mutant.cafe -->";

/**
 * Mutation testing of `@tom/utils` on every PR against dev, limited to the
 * bodies the PR adds or changes. Runs in its own workflow because it needs
 * `pull-requests: write` for the sticky summary comment, and CI must stay
 * read-only. Fork PRs get the step summary only: their token cannot comment.
 */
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
        // Full history and tags: --in-diff-range diffs HEAD against the merge
        // base with the base branch, which a shallow clone cannot resolve.
        checkout("Checkout", { "fetch-depth": 0 }),
        setupStep(),
        // The tool runs from the package whose tests it checks, and reads its
        // include/exclude and job count from mutants.config.json.
        run("Check changed bodies", [
          'pnpm --filter @tom/utils test:mutants --in-diff-range "origin/${{ github.base_ref }}...HEAD" ' +
            `--max-mutants ${MAX_MUTANTS} --format github --advisory ` +
            '--summary-md "$GITHUB_WORKSPACE/mutant-summary.md"',
        ]),
        step({
          name: "Update the sticky comment",
          // --format github already wrote the step summary; a fork PR has no
          // write token, so it stops there.
          if: "github.event.pull_request.head.repo.full_name == github.repository",
          env: { GH_TOKEN: "${{ github.token }}" },
          run: [
            'PR="${{ github.event.pull_request.number }}"',
            'EXISTING=$(gh api "repos/${{ github.repository }}/issues/$PR/comments" --paginate --jq \'.[] | select(.body | startswith("' +
              STICKY_MARKER +
              "\")) | .id' | tail -n 1)",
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
