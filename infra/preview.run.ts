import * as Cloudflare from "@alchemy.run/cloudflare";
import * as GitHub from "@alchemy.run/github";
import { Effect, Layer } from "effect";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { sophieWebHost, stageHost, stageWebHost } from "./shared.run.ts";
import { previewComment } from "./utils/github/preview-comment.ts";
import type { PreviewStatus } from "./utils/github/preview-comment.ts";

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
      ],
      status,
      ...(runUrl && { runUrl }),
    });
  }),
);
