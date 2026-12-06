import { spawnSync } from "node:child_process";
import { adopt } from "alchemy/AdoptPolicy";
import * as Axiom from "@alchemy.run/axiom";
import * as Cloudflare from "@alchemy.run/cloudflare";
import { retain } from "alchemy/RemovalPolicy";
import { Effect, Layer, Redacted, Schema } from "effect";
import { ConfigError } from "effect/Config";
import { SourceError } from "effect/ConfigProvider";
import { InfrastructureConfigError } from "@tom/types/errors";
import { TomSecretsSchema } from "@tom/schemas/secrets";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { tomQueue, tomQueueDlq } from "./queues/tom.queue.ts";

export const readSecretBundle = (
  name: string,
): Effect.Effect<Record<string, string>, InfrastructureConfigError> =>
  Effect.gen(function* () {
    const value = process.env[name];
    if (!value) {
      return yield* new InfrastructureConfigError({
        variable: name,
        message: `${name} is required to seed Cloudflare Secrets Store`,
      });
    }

    return yield* Effect.try({
      try: () => Schema.decodeUnknownSync(TomSecretsSchema)(value),
      catch: (cause) =>
        new InfrastructureConfigError({
          variable: name,
          message: `${name} must be a JSON object of string values`,
          cause,
        }),
    });
  });

export const requireJsonSecret = (name: string): Effect.Effect<string, InfrastructureConfigError> =>
  Effect.map(readSecretBundle(name), () => process.env[name]!);

export const secretsStore = Cloudflare.SecretsStore.Store("wwwtom-secrets");

/**
 * Release version from the nearest tag. Deploy checkouts carry full history
 * (`fetch-depth: 0`), so the tag is present.
 *
 * The release commit only touches CHANGELOG.md, which the web build hash
 * cannot see. Stamping this into the web env puts the version into the Worker
 * props, so a release always rebuilds the bundle and refreshes the footer.
 */
export const releaseVersion = (): Effect.Effect<string> =>
  Effect.sync(() => {
    const result = spawnSync("git", ["describe", "--tags", "--abbrev=0"], {
      encoding: "utf8",
    });
    if (result.status !== 0) return "0.0.0";
    return result.stdout.trim().replace(/^v/, "");
  });

/** Observability settings shared by the stack's Workers. */
export const workerObservability = {
  enabled: true,
  logs: { enabled: true, invocationLogs: true },
  traces: { enabled: true, headSamplingRate: 1 },
} as const;

/**
 * Deterministic hostname for a per-stage app subdomain.
 * Production uses the bare subdomain (adapter.tom.so); other stages are
 * prefixed with the stage name (dev-adapter.tom.so).
 */
export const stageHost = (stage: string, sub: string): string =>
  stage === "production" ? `${sub}.tom.so` : `${stage}-${sub}.tom.so`;

/**
 * Hostname for the web app, which is an apex domain in production.
 */
export const stageWebHost = (stage: string): string =>
  stage === "production" ? "tom.so" : `${stage}-web.tom.so`;

/**
 * Deterministic hostname for a per-stage Sophie subdomain.
 * Production uses sophie.st hosts; other stages prefix the stage name.
 */
export const sophieStageHost = (stage: string, sub: string): string =>
  stage === "production" ? `${sub}.sophie.st` : `${stage}-${sub}.sophie.st`;

/**
 * Hostname for the Sophie web app (apex in production).
 */
export const sophieWebHost = (stage: string): string =>
  stage === "production" ? "sophie.st" : `${stage}-sophie.sophie.st`;

/**
 * Axiom datasets and ingest token for OpenTelemetry shipping, owned by the
 * production stage (see the shared stack below).
 *
 * Datasets and API tokens are org-level (one Axiom org), not stage-scoped.
 * Fixed names match the runtime defaults (`tom-traces` / `tom-logs`).
 * Declared as `otel:*` kinds: the datasets were originally created as
 * `axiom:events:v1`, but `kind` is immutable and OTLP datasets should be
 * otel-kind for proper schema/trace UI, so production deploys deliberately
 * replace them — the legacy event-kind datasets and their events are
 * deleted once, then the datasets are alchemy-owned and no replacement is
 * planned. Do NOT add `retain()` to the datasets: the engine then skips
 * the delete and the kind change never happens (the replacement is
 * absorbed into a sync of the existing events-kind dataset). The ingest
 * token stays retained so teardown never orphans a live credential.
 *
 * `adopt(true)` takes over resources a previous run (manual or another
 * stage) already owns, so the first production deploy does not fail with
 * `OwnedBySomeoneElse`.
 */
export const axiomResources = Effect.gen(function* () {
  const store = yield* secretsStore;
  const traces = yield* Axiom.Dataset("tom-traces", {
    name: "tom-traces",
    kind: "otel:traces:v1",
    description: "OpenTelemetry traces from wwwtom workers",
  });
  const logs = yield* Axiom.Dataset("tom-logs", {
    name: "tom-logs",
    kind: "otel:logs:v1",
    description: "OpenTelemetry logs from wwwtom workers",
  });
  const ingestToken = yield* Axiom.ApiToken("wwwtom-otel-ingest", {
    name: "wwwtom-otel-ingest",
    description: "OTLP ingest for the wwwtom traces and logs datasets",
    datasetCapabilities: {
      "tom-traces": { ingest: ["create"] },
      "tom-logs": { ingest: ["create"] },
    },
  }).pipe(retain());
  // Workers bind this same store key across stacks via
  // Cloudflare.SecretsStore.Secret.ref("AXIOM_TOKEN", { stack: "wwwtom" });
  // the runtime resolves the binding in readCloudflareEnv. AXIOM_TOKEN no
  // longer lives in the TOM_SECRETS bundle.
  const axiomToken = yield* Cloudflare.SecretsStore.Secret("AXIOM_TOKEN", {
    store,
    value: ingestToken.token,
    comment: "wwwtom OTLP ingest token minted by the Axiom provider",
  }).pipe(retain());

  return { traces, logs, ingestToken, axiomToken };
}).pipe(adopt(true));

export const tomSecrets = Effect.gen(function* () {
  const store = yield* secretsStore;

  // The Secrets Store is account-level (one per account) and shared by
  // every stage, so this bundle is NOT stage-scoped. Retain it on teardown
  // so a per-stage `alchemy destroy` (e.g. the PR-preview cleanup) never
  // deletes the production TOM_SECRETS secret. The Store itself is already
  // never deleted by its provider.
  return yield* Cloudflare.SecretsStore.Secret("TOM_SECRETS", {
    store,
    value: Redacted.make(yield* requireJsonSecret("TOM_SECRETS")),
    comment: "wwwtom secret bundle as a JSON object",
  }).pipe(retain());
}).pipe(
  // Store secrets carry no ownership tags, so the provider's `read` brands
  // every name match `Unowned`. Every stage writes the same account-level
  // bundle, so taking over a secret an earlier stage created is correct and
  // keeps a fresh preview stage from failing on the shared name.
  adopt(true),
);

/** PR preview stages run branch code: they must never see production secrets. */
export const isPreviewStage = (stage: string): boolean => stage.startsWith("pr-");

/**
 * Preview-only bundle. It is seeded from `TOM_SECRETS_PREVIEW` (a separate
 * repository/environment secret) and must contain throwaway values: its own
 * session and internal tokens, a preview allowlist, and preview OAuth apps.
 * It must never copy a production database URL, admin token, or control PAT.
 *
 * Only production creates it. Preview stages reference it read-only, so a
 * branch cannot overwrite it even if the deploy token keeps Secrets Store
 * access.
 */
export const previewSecrets = Effect.gen(function* () {
  const store = yield* secretsStore;
  return yield* Cloudflare.SecretsStore.Secret("TOM_SECRETS_PREVIEW", {
    store,
    value: Redacted.make(yield* requireJsonSecret("TOM_SECRETS_PREVIEW")),
    comment: "Preview-only secret bundle; must not contain production credentials",
  }).pipe(retain());
}).pipe(adopt(true));

/**
 * The bundle a stage binds as `TOM_SECRETS`. Production, dev and staging own
 * the account bundle; previews only reference the preview bundle, so their
 * deploys are read-only with respect to the Secrets Store.
 */
export const secretBundleForStage = (stage: string) =>
  isPreviewStage(stage)
    ? Cloudflare.SecretsStore.Secret.ref("TOM_SECRETS_PREVIEW", { stack: "wwwtom" })
    : tomSecrets;

export default Stack(
  "wwwtom",
  {
    providers: Layer.provideMerge(Cloudflare.providers(), Axiom.providers()),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const stage = yield* Stage;
    const [store, secrets, queue, dlq] = yield* Effect.all([
      secretsStore,
      secretBundleForStage(stage),
      tomQueue,
      tomQueueDlq,
    ]);

    // Production seeds the preview bundle once. Preview stages only reference
    // it, so an `alchemy destroy` or a branch deploy cannot change it.
    const preview =
      stage === "production" && process.env.TOM_SECRETS_PREVIEW !== undefined
        ? yield* previewSecrets
        : undefined;

    // The Axiom resources are org-level and can only have one owner, so only
    // production registers them; other stages would fight over ownership on
    // every deploy (and per-stage teardown could adopt-or-fail non-
    // production runs). Production additionally adopts pre-existing datasets.
    const axiom = stage === "production" ? yield* axiomResources : undefined;

    return {
      secretsStore: store.storeName,
      tomSecrets: secrets.secretName,
      ...(preview && { previewSecrets: preview.secretName }),
      tomQueue: queue.queueName,
      tomQueueDlq: dlq.queueName,
      ...(axiom && {
        axiom: {
          traces: axiom.traces.name,
          logs: axiom.logs.name,
          ingestToken: axiom.ingestToken.name,
          axiomToken: axiom.axiomToken.secretName,
        },
      }),
    };
  }).pipe(
    Effect.mapError(
      (error) => new ConfigError(new SourceError({ message: error.message, cause: error })),
    ),
  ),
);
