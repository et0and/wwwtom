import * as Cloudflare from "@alchemy.run/cloudflare";
import { ALCHEMY_DEV } from "alchemy";
import { Effect } from "effect";
import { ConfigError } from "effect/Config";
import { SourceError } from "effect/ConfigProvider";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { retain } from "alchemy/RemovalPolicy";
import { stageHost, tomSecrets, workerObservability } from "../shared.run.ts";
import { resolveTomSecrets } from "../secrets/tom-secrets.ts";
import { archiveD1, archiveFilesBucket } from "../archive/archive.storage.ts";

const rootDir = `${import.meta.dirname}/../..`;

/** Resolved value under the shared name, for the dev split only. */
const devSecretOverride = (name: string, value: string | undefined): Record<string, string> =>
  value === undefined ? {} : { [name]: value };

export const archive = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;

  // The Infisical bundle, for the dev split below. Secrets Store bindings are
  // not supported in local workerd mode, so under `alchemy dev` the bundle is
  // split into plain vars instead.
  const source = yield* resolveTomSecrets;
  const deployBundle = source.secrets;
  const sharedSecrets = isAlchemyDev ? undefined : yield* tomSecrets(source.json);

  // The archive is internal-only: the adapter authorises the admin session
  // and proxies `/archive/*` here, so the internal token is the trust
  // boundary and the only secret this worker needs. Unlike the adapter's
  // dev split, which keeps the rest of the bundle, the archive keeps
  // nothing else — no Better Auth or GitHub keys are bound as plain vars.
  // The per-tenant bundle key wins, with fallback to the shared value, so
  // existing deploys keep working. In production the shared bundle rides
  // the TOM_SECRETS binding, following the convention every worker uses,
  // and TENANT selects the token at runtime (readCloudflareEnv).
  const archiveDevSecrets: Record<string, string> = isAlchemyDev
    ? devSecretOverride(
        "INTERNAL_API_TOKEN",
        deployBundle.TOM_INTERNAL_API_TOKEN ?? deployBundle.INTERNAL_API_TOKEN,
      )
    : {};

  // The Axiom ingest token is minted by the shared stack (production only);
  // reference it there instead of re-registering, which would fight over
  // dataset ownership. Secrets Store bindings are unsupported in local
  // workerd mode, so skip the ref under `alchemy dev`.
  const axiomToken =
    stage === "production" && !isAlchemyDev
      ? yield* Cloudflare.SecretsStore.Secret.ref("AXIOM_TOKEN", { stack: "wwwtom" })
      : undefined;

  // Production retains the documents; preview stages stay ephemeral and
  // teardown deletes their database and bucket with the stage (see
  // archive.storage.ts).
  const documents = yield* stage === "production" ? archiveD1.pipe(retain()) : archiveD1;
  const files = yield* stage === "production"
    ? archiveFilesBucket.pipe(retain())
    : archiveFilesBucket;

  const worker = yield* Cloudflare.Worker("wwwtom-archive", {
    main: `${rootDir}/apps/archive/src/index.ts`,
    compatibility: { date: "2025-12-10", flags: ["nodejs_compat"] },
    // Only the custom domain: workers.dev would bypass the zone edge rules.
    workersDev: false,
    dev: {
      // Local workerd dev server via `alchemy dev`; ARCHIVE_URL points back at it.
      port: 8792,
    },
    observability: workerObservability,
    // Every stage gets a deterministic worker name and custom domain so the
    // adapter stack can reference it as a service binding.
    ...(stage === "production"
      ? { name: "wwwtom-archive", domain: stageHost(stage, "archive") }
      : { name: `wwwtom-archive-${stage}`, domain: stageHost(stage, "archive") }),
    env: {
      NODE_ENV: isAlchemyDev ? "development" : "production",
      TOM_STAGE: stage,
      TENANT: "tom",
      ...archiveDevSecrets,
      ...(sharedSecrets && { TOM_SECRETS: sharedSecrets }),
      ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
      ARCHIVE_D1: documents,
      ARCHIVE_FILES: files,
      // Workers AI for OCR of scanned PDFs and images (best-effort in the
      // Worker: uploads succeed without it, e.g. under `alchemy dev`
      // before the Meta model licence is agreed on the account).
      AI: Cloudflare.Workers.AI(),
    },
  });

  return { worker };
});

export default Stack(
  "wwwtom-archive",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const { worker } = yield* archive;

    return {
      url: worker.url,
    };
  }).pipe(
    Effect.mapError(
      (error) => new ConfigError(new SourceError({ message: error.message, cause: error })),
    ),
  ),
);
