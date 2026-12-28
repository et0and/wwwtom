import * as Cloudflare from "@alchemy.run/cloudflare";
import * as GitHub from "@alchemy.run/github";
import { Effect, Layer } from "effect";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { stageHost } from "../shared.run.ts";
import { previewComment } from "../utils/github/preview-comment.ts";

const rootDir = `${import.meta.dirname}/../..`;

/**
 * Preview-only static site for the blood-web demo in `apps/blood-demo`.
 *
 * It is deliberately not part of the deploy pipeline: the demo is an
 * experiment on an early framework, so it only ever ships to a PR preview
 * stage (`pr-<n>-blood.tom.so`) via `preview-blood-demo.yml`. The Blood
 * build runs inside the StaticSite command; `build.sh` pins and verifies
 * the compiler, and needs clang + wasm-ld on the runner.
 */
export const bloodDemo = Effect.gen(function* () {
  const stage = yield* Stage;

  if (stage === "production") {
    return yield* Effect.die(
      new Error("blood-demo is preview-only and must not deploy to production"),
    );
  }

  return yield* Cloudflare.Website.StaticSite("wwwtom-blood-demo", {
    cwd: rootDir,
    command: "bash apps/blood-demo/build.sh",
    outdir: "apps/blood-demo/dist",
    compatibility: { flags: ["nodejs_compat"] },
    // Only the custom domain: workers.dev would bypass the zone edge rules.
    workersDev: false,
    name: `wwwtom-blood-demo-${stage}`,
    domain: stageHost(stage, "blood"),
    env: {
      NODE_ENV: "production",
    },
  });
});

export default Stack(
  "wwwtom-blood-demo",
  {
    providers: Layer.mergeAll(Cloudflare.providers(), GitHub.providers()),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const stage = yield* Stage;
    const app = yield* bloodDemo;
    yield* previewComment({
      id: "wwwtom-blood-demo-preview",
      apps: [{ name: "Blood demo", url: `https://${stageHost(stage, "blood")}` }],
    });

    return {
      url: app.url,
    };
  }),
);
