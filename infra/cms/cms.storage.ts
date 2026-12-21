import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";
import { Stage } from "alchemy/Stage";

const stageStorageName = (
  stage: string,
  previewPrefix: string,
  productionName: string,
): string | undefined =>
  stage === "production"
    ? productionName
    : stage.startsWith("pr-")
      ? `${previewPrefix}-${stage}`
      : undefined;

export const cmsD1Name = (stage: string): string | undefined =>
  stageStorageName(stage, "wwwtom-cms-d1", "tom-cms-v2");

export const cmsD1 = Effect.gen(function* () {
  const stage = yield* Stage;
  const name = cmsD1Name(stage);

  return yield* Cloudflare.D1.Database("wwwtom-cms-d1", {
    ...(name === undefined ? undefined : { name }),
    migrations: `${import.meta.dirname}/migrations`,
  });
});
