import * as Cloudflare from "@alchemy.run/cloudflare";
import { ALCHEMY_DEV } from "alchemy";
import { Effect } from "effect";
import { ConfigError } from "effect/Config";
import { SourceError } from "effect/ConfigProvider";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { retain } from "alchemy/RemovalPolicy";
import {
  stageHost,
  stageWebHost,
  sophieStageHost,
  sophieWebHost,
  tomSecrets,
  workerObservability,
} from "../shared.run.ts";
import { resolveTomSecrets } from "../secrets/tom-secrets.ts";
import { frameKv } from "../kv/frame.kv.ts";
import { webHyperdrive } from "../hyperdrive/web.hyperdrive.ts";
import { tomQueue } from "../queues/tom.queue.ts";

const rootDir = `${import.meta.dirname}/../..`;

// Bundle-only keys never reach worker env as separate vars: each worker
// gets the resolved value under the shared name (dev split) or via runtime
// selection from the TOM_SECRETS binding (production, readCloudflareEnv).
const TENANT_BUNDLE_KEYS = [
  "TOM_BETTER_AUTH_SECRET",
  "SOPHIE_BETTER_AUTH_SECRET",
  "TOM_INTERNAL_API_TOKEN",
  "SOPHIE_INTERNAL_API_TOKEN",
  "TOM_CMS_ADMIN_EMAILS",
  "SOPHIE_CMS_ADMIN_EMAILS",
];

// Neither adapter calls OpenCode Go or mints OAuth/session credentials.
const ADAPTER_EXCLUDED_KEYS = [
  "GITHUB_CLIENT_ID",
  "GITHUB_CLIENT_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "BETTER_AUTH_SECRET",
  "OPENCODE_GO_BASE_URL",
  "OPENCODE_GO_API_KEY",
  "OPENCODE_GO_MODEL",
  ...TENANT_BUNDLE_KEYS,
];

/** Drop keys from a secret record (per-tenant isolation). */
const stripKeys = (
  secrets: Record<string, string>,
  keys: ReadonlyArray<string>,
): Record<string, string> =>
  Object.fromEntries(Object.entries(secrets).filter(([key]) => !keys.includes(key)));

/** Resolved value under the shared name, for the dev split only. */
const devSecretOverride = (name: string, value: string | undefined): Record<string, string> =>
  value === undefined ? {} : { [name]: value };

/**
 * Service binding to a sibling stack's Worker. Local workerd dev has no
 * binding; callers fall back to the sibling's `*_URL` env var instead.
 */
const workerServiceBinding = (isAlchemyDev: boolean, logicalId: string, stack: string) =>
  isAlchemyDev ? Effect.succeed(undefined) : Cloudflare.Worker.ref(logicalId, { stack });

export const adapter = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;

  // The Infisical bundle, for the dev split below. Secrets Store bindings are
  // not supported in local workerd mode, so under `alchemy dev` the bundle is
  // split into plain vars instead.
  const source = yield* resolveTomSecrets;
  const deployBundle = source.secrets;
  const sharedSecrets = isAlchemyDev ? undefined : yield* tomSecrets(source.json);

  // Per-tenant isolation for the dev split: neither adapter mints sessions,
  // runs OAuth flows, or calls OpenCode Go, so both drop those provider keys
  // and BETTER_AUTH_SECRET entirely; each keeps only its own
  // INTERNAL_API_TOKEN (per-tenant bundle key with fallback to the shared
  // value, so existing deploys keep working). In production the shared bundle
  // rides the TOM_SECRETS binding and TENANT selects the token at runtime
  // (readCloudflareEnv), so a stray token can never cross tenants.
  const adapterDevSecrets: Record<string, string> = isAlchemyDev
    ? {
        ...stripKeys(deployBundle, ADAPTER_EXCLUDED_KEYS),
        ...devSecretOverride("INTERNAL_API_TOKEN", deployBundle.TOM_INTERNAL_API_TOKEN),
      }
    : {};
  const sophieAdapterDevSecrets: Record<string, string> = isAlchemyDev
    ? {
        ...stripKeys(deployBundle, ADAPTER_EXCLUDED_KEYS),
        ...devSecretOverride("INTERNAL_API_TOKEN", deployBundle.SOPHIE_INTERNAL_API_TOKEN),
      }
    : {};

  // The Axiom ingest token is minted by the shared stack (production only);
  // reference it there instead of re-registering, which would fight over
  // dataset ownership. Secrets Store bindings are unsupported in local
  // workerd mode, so skip the ref under `alchemy dev`.
  const axiomToken =
    stage === "production" && !isAlchemyDev
      ? yield* Cloudflare.SecretsStore.Secret.ref("AXIOM_TOKEN", { stack: "wwwtom" })
      : undefined;

  // Service bindings to the api and archive Workers: the adapter's are.na
  // proxy reads the api in the same colo instead of dialling the public
  // api.tom.so hostname, and `/archive/*` proxies to the archive the same
  // way once the adapter has authorised the admin session. Local workerd
  // dev and the e2e harness have no bindings and use API_URL/ARCHIVE_URL.
  // Tom only: Sophie has no archive.
  const apiWorker = yield* workerServiceBinding(isAlchemyDev, "wwwtom-api", "wwwtom-api");
  const archiveWorker = yield* workerServiceBinding(
    isAlchemyDev,
    "wwwtom-archive",
    "wwwtom-archive",
  );

  const worker = yield* Cloudflare.Worker("wwwtom-adapter", {
    main: `${rootDir}/apps/adapter/src/index.ts`,
    compatibility: { date: "2025-12-10", flags: ["nodejs_compat"] },
    // Only the custom domain: workers.dev would bypass the zone edge rules.
    workersDev: false,
    dev: {
      // Local workerd dev server via `alchemy dev`; ADAPTER_URL points back at it.
      port: 8788,
    },
    observability: workerObservability,
    // Every stage gets a deterministic worker name and custom domain so other
    // stacks can reference it (production adopts the existing worker).
    ...(stage === "production"
      ? { name: "wwwtom-adapter", domain: stageHost(stage, "adapter") }
      : { name: `wwwtom-adapter-${stage}`, domain: stageHost(stage, "adapter") }),
    env: {
      // Local workerd trusts localhost editors and clears `secure` cookies;
      // deployed stages gate both on NODE_ENV.
      NODE_ENV: isAlchemyDev ? "development" : "production",
      TOM_STAGE: stage,
      TENANT: "tom",
      ...adapterDevSecrets,
      WORK_QUEUE: tomQueue.pipe(retain()),
      FRAME_KV: frameKv,
      ...(apiWorker && { API: apiWorker }),
      ...(archiveWorker && { ARCHIVE: archiveWorker }),
      ...(isAlchemyDev
        ? undefined
        : {
            ...(sharedSecrets && { TOM_SECRETS: sharedSecrets }),
            // The only worker that reads `databaseUrl`, so it is the only
            // stack that declares the connection — one per stage.
            HYPERDRIVE: webHyperdrive,
          }),
      ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
      ...(isAlchemyDev
        ? {
            ADAPTER_URL: "http://localhost:8788",
            API_URL: "http://localhost:8787",
            ARCHIVE_URL: "http://localhost:8792",
            GUESTBOOK_RETURN_URL: "http://localhost:3000/guestbook",
          }
        : {
            ADAPTER_URL: `https://${stageHost(stage, "adapter")}`,
            API_URL: `https://${stageHost(stage, "api")}`,
            ARCHIVE_URL: `https://${stageHost(stage, "archive")}`,
            GUESTBOOK_RETURN_URL: `https://${stageWebHost(stage)}/guestbook`,
          }),
    },
  });

  // Sophie adapter reuses the same worker code with Sophie URLs. One deploy
  // ships both adapters; no separate stack or duplicated setup lives here.
  // Only the Tom adapter binds a queue (the guestbook producer). Sophie has
  // no producer and no database, so neither binding exists on its worker.
  const sophieWorker = yield* Cloudflare.Worker("sophie-adapter", {
    main: `${rootDir}/apps/adapter/src/index.ts`,
    compatibility: { date: "2025-12-10", flags: ["nodejs_compat"] },
    // Only the custom domain: workers.dev would bypass the zone edge rules.
    workersDev: false,
    dev: {
      port: 8790,
    },
    observability: workerObservability,
    ...(stage === "production"
      ? { name: "sophie-adapter", domain: sophieStageHost(stage, "adapter") }
      : { name: `sophie-adapter-${stage}`, domain: sophieStageHost(stage, "adapter") }),
    env: {
      NODE_ENV: isAlchemyDev ? "development" : "production",
      TOM_STAGE: stage,
      TENANT: "sophie",
      ...sophieAdapterDevSecrets,
      ...(isAlchemyDev
        ? undefined
        : {
            ...(sharedSecrets && { TOM_SECRETS: sharedSecrets }),
          }),
      ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
      ...(isAlchemyDev
        ? {
            ADAPTER_URL: "http://localhost:8790",
            API_URL: "http://localhost:8789",
            GUESTBOOK_RETURN_URL: "http://localhost:3001/guestbook",
          }
        : {
            ADAPTER_URL: `https://${sophieStageHost(stage, "adapter")}`,
            API_URL: `https://${sophieStageHost(stage, "api")}`,
            GUESTBOOK_RETURN_URL: `https://${sophieWebHost(stage)}/guestbook`,
          }),
    },
  });

  return { worker, sophieWorker };
});

export default Stack(
  "wwwtom-adapter",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const { worker, sophieWorker } = yield* adapter;

    return {
      url: worker.url,
      sophieUrl: sophieWorker.url,
    };
  }).pipe(
    Effect.mapError(
      (error) => new ConfigError(new SourceError({ message: error.message, cause: error })),
    ),
  ),
);
