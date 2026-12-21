import { spawnSync } from "node:child_process";
import { adopt } from "alchemy/AdoptPolicy";
import * as Axiom from "@alchemy.run/axiom";
import * as Cloudflare from "@alchemy.run/cloudflare";
import { retain } from "alchemy/RemovalPolicy";
import { Effect, Layer, Redacted } from "effect";
import { ConfigError } from "effect/Config";
import { SourceError } from "effect/ConfigProvider";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { tomQueue, tomQueueDlq } from "./queues/tom.queue.ts";
import * as Infisical from "./secrets/infisical.ts";
import type { SecretBundle } from "./secrets/infisical.ts";
import { tomSecretBundle } from "./secrets/tom-secrets.ts";

export const secretsStore = Cloudflare.SecretsStore.Store("wwwtom-secrets");

export const releaseVersion = (): Effect.Effect<string> =>
  Effect.sync(() => {
    const result = spawnSync("git", ["describe", "--tags", "--abbrev=0"], {
      encoding: "utf8",
    });
    if (result.status !== 0) return "0.0.0";
    return result.stdout.trim().replace(/^v/, "");
  });

export const workerObservability = {
  enabled: true,
  logs: { enabled: true, invocationLogs: true },
  traces: { enabled: true, headSamplingRate: 1 },
} as const;

export const stageHost = (stage: string, sub: string): string =>
  stage === "production" ? `${sub}.tom.so` : `${stage}-${sub}.tom.so`;

export const stageWebHost = (stage: string): string =>
  stage === "production" ? "tom.so" : `${stage}-web.tom.so`;

export const sophieStageHost = (stage: string, sub: string): string =>
  stage === "production" ? `${sub}.sophie.st` : `${stage}-${sub}.sophie.st`;

export const sophieWebHost = (stage: string): string =>
  stage === "production" ? "sophie.st" : `${stage}-sophie.sophie.st`;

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
  const axiomToken = yield* Cloudflare.SecretsStore.Secret("AXIOM_TOKEN", {
    store,
    value: ingestToken.token,
    comment: "wwwtom OTLP ingest token minted by the Axiom provider",
  }).pipe(retain());

  return { traces, logs, ingestToken, axiomToken };
}).pipe(adopt(true));

export const tomSecrets = (source: SecretBundle | Redacted.Redacted<string>) =>
  Effect.gen(function* () {
    const store = yield* secretsStore;

    return yield* Cloudflare.SecretsStore.Secret("TOM_SECRETS", {
      store,
      value: Redacted.isRedacted(source) ? source : source.json,
      comment: "wwwtom secret bundle as a JSON object",
    }).pipe(retain());
  }).pipe(adopt(true));

export default Stack(
  "wwwtom",
  {
    providers: Layer.provideMerge(
      Layer.provideMerge(Cloudflare.providers(), Axiom.providers()),
      Infisical.providers(),
    ),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const stage = yield* Stage;
    const [store, queue, dlq] = yield* Effect.all([secretsStore, tomQueue, tomQueueDlq]);
    const bundle = yield* tomSecretBundle;
    const secrets = yield* tomSecrets(bundle);

    const axiom = stage === "production" ? yield* axiomResources : undefined;

    return {
      secretsStore: store.storeName,
      tomSecrets: secrets.secretName,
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
