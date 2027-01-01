import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";
import { Stage } from "alchemy/Stage";

/**
 * Document archive storage, one database and bucket per stage.
 *
 * Metadata lives in D1 and document bytes in R2. Production keeps fixed
 * names so the archive is never renamed under its documents. Dev and
 * staging keep Alchemy's generated names. PR previews get deterministic
 * per-stage names: they are created and migrated with the stage, read no
 * shared dev documents, and are deleted by `destroy:archive` when the PR
 * closes.
 */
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

/** The D1 name for a stage, or `undefined` to let Alchemy generate one. */
export const archiveD1Name = (stage: string): string | undefined =>
  stageStorageName(stage, "wwwtom-archive-d1", "tom-archive");

/** The R2 bucket name for a stage, or `undefined` to let Alchemy generate one. */
export const archiveFilesName = (stage: string): string | undefined =>
  stageStorageName(stage, "wwwtom-archive-documents", "tom-archive-documents");

export const archiveD1 = Effect.gen(function* () {
  const stage = yield* Stage;
  const name = archiveD1Name(stage);

  return yield* Cloudflare.D1.Database("wwwtom-archive-d1", {
    ...(name === undefined ? undefined : { name }),
    migrations: `${import.meta.dirname}/migrations`,
  });
});

export const archiveFilesBucket = Effect.gen(function* () {
  const stage = yield* Stage;
  const name = archiveFilesName(stage);

  return yield* Cloudflare.R2.Bucket("wwwtom-archive-documents", {
    ...(name === undefined ? undefined : { name }),
  });
});
