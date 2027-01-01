import * as Cloudflare from "@alchemy.run/cloudflare";
import * as GitHub from "@alchemy.run/github";
import { Effect, Layer } from "effect";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { sophieWebHost, stageHost, stageWebHost } from "./shared.run.ts";
import { previewComment } from "./utils/github/preview-comment.ts";
import type { PreviewStatus } from "./utils/github/preview-comment.ts";

/**
 * The PR preview comment, and nothing else. No Cloudflare resource lives
 * here.
 *
 * It runs last in the preview chain so every link it posts is live by the
 * time it posts, and it owns the single consolidated comment rather than
 * each app stack commenting for itself. Every preview host derives from the
 * stage name, so the URLs are known without reading a deployed resource.
 *
 * When an earlier stack fails, the workflow re-runs this stack with
 * `PREVIEW_STATUS=failure` and the same comment id, so the old success text
 * cannot survive a failed redeploy. A later success overwrites it in place.
 */
export default Stack(
  "wwwtom-preview",
  {
    providers: Layer.mergeAll(Cloudflare.providers(), GitHub.providers()),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const stage = yield* Stage;
    const status: PreviewStatus = process.env.PREVIEW_STATUS === "failure" ? "failure" : "success";
    const runUrl = process.env.PREVIEW_RUN_URL;

    yield* previewComment({
      id: "wwwtom-preview",
      apps: [
        { name: "Web", url: `https://${stageWebHost(stage)}` },
        { name: "Sophie", url: `https://${sophieWebHost(stage)}` },
        { name: "Yufu", url: `https://${stageHost(stage, "yufu")}` },
        { name: "Archive", url: `https://${stageWebHost(stage)}/archive` },
      ],
      status,
      ...(runUrl && { runUrl }),
    });
  }),
);
