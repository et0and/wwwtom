import { workflow } from "../builders";
import { secret } from "../catalog/secrets";
import { ex } from "../expressions";

/**
 * Zone id for tom.so. Mirrors `infra/edge.run.ts`, which adopts the same zone;
 * zone ids are stable, so the two only need to agree once.
 */
const TOM_ZONE_ID = "d431d14124866e4d3fff6cdd5b727926";

/**
 * are.na has no webhook, so an edit to the master channel cannot trigger a
 * purge. This is the manual switch: dispatch it after an edit to clear every
 * data center, which `cache.delete` inside the Worker cannot do. The token
 * needs the Cache Purge permission.
 */
export const purgeCache = workflow("purge-cache", {
  name: "Purge cache",
  on: {
    workflow_dispatch: {
      inputs: {
        tag: {
          description: "Cache tag to purge",
          required: true,
          type: "choice",
          options: ["public-page", "posts", "work"],
        },
      },
    },
  },
  permissions: { contents: "read" },
  jobs: {
    purge: {
      name: "Purge tom.so cache",
      "runs-on": "ubuntu-latest",
      env: {
        CLOUDFLARE_API_TOKEN: secret("CLOUDFLARE_API_TOKEN"),
        PURGE_TAG: ex("inputs.tag"),
      },
      steps: [
        {
          name: "Purge by tag",
          shell: "bash",
          run: [
            "set -euo pipefail",
            "curl --fail-with-body -sS -X POST \\",
            `  "https://api.cloudflare.com/client/v4/zones/${TOM_ZONE_ID}/purge_cache" \\`,
            '  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \\',
            '  -H "Content-Type: application/json" \\',
            '  --data "{\\"tags\\":[\\"$PURGE_TAG\\"]}" \\',
            '  | jq -e ".success == true" > /dev/null',
          ],
        },
      ],
    },
  },
});
