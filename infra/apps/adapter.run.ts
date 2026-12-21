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

const TENANT_BUNDLE_KEYS = [
  "TOM_BETTER_AUTH_SECRET",
  "SOPHIE_BETTER_AUTH_SECRET",
  "TOM_INTERNAL_API_TOKEN",
  "SOPHIE_INTERNAL_API_TOKEN",
  "TOM_CMS_ADMIN_EMAILS",
  "SOPHIE_CMS_ADMIN_EMAILS",
];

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

const stripKeys = (
  secrets: Record<string, string>,
  keys: ReadonlyArray<string>,
): Record<string, string> =>
  Object.fromEntries(Object.entries(secrets).filter(([key]) => !keys.includes(key)));

const devSecretOverride = (name: string, value: string | undefined): Record<string, string> =>
  value === undefined ? {} : { [name]: value };

export const adapter = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;

  const source = yield* resolveTomSecrets;
  const deployBundle = source.secrets;
  const sharedSecrets = isAlchemyDev ? undefined : yield* tomSecrets(source.json);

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

  const axiomToken =
    stage === "production" && !isAlchemyDev
      ? yield* Cloudflare.SecretsStore.Secret.ref("AXIOM_TOKEN", { stack: "wwwtom" })
      : undefined;

  const apiWorker = isAlchemyDev
    ? undefined
    : yield* Cloudflare.Worker.ref("wwwtom-api", { stack: "wwwtom-api" });

  const worker = yield* Cloudflare.Worker("wwwtom-adapter", {
    main: `${rootDir}/apps/adapter/src/index.ts`,
    compatibility: { date: "2025-12-10", flags: ["nodejs_compat"] },
    workersDev: false,
    dev: {
      port: 8788,
    },
    observability: workerObservability,
    ...(stage === "production"
      ? { name: "wwwtom-adapter", domain: stageHost(stage, "adapter") }
      : { name: `wwwtom-adapter-${stage}`, domain: stageHost(stage, "adapter") }),
    env: {
      NODE_ENV: isAlchemyDev ? "development" : "production",
      TOM_STAGE: stage,
      TENANT: "tom",
      ...adapterDevSecrets,
      WORK_QUEUE: tomQueue.pipe(retain()),
      FRAME_KV: frameKv,
      ...(apiWorker && { API: apiWorker }),
      ...(isAlchemyDev
        ? undefined
        : {
            ...(sharedSecrets && { TOM_SECRETS: sharedSecrets }),
            HYPERDRIVE: webHyperdrive,
          }),
      ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
      ...(isAlchemyDev
        ? {
            ADAPTER_URL: "http://localhost:8788",
            API_URL: "http://localhost:8787",
            GUESTBOOK_RETURN_URL: "http://localhost:3000/guestbook",
          }
        : {
            ADAPTER_URL: `https://${stageHost(stage, "adapter")}`,
            API_URL: `https://${stageHost(stage, "api")}`,
            GUESTBOOK_RETURN_URL: `https://${stageWebHost(stage)}/guestbook`,
          }),
    },
  });

  const sophieWorker = yield* Cloudflare.Worker("sophie-adapter", {
    main: `${rootDir}/apps/adapter/src/index.ts`,
    compatibility: { date: "2025-12-10", flags: ["nodejs_compat"] },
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
