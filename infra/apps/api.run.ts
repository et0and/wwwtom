import * as Cloudflare from "@alchemy.run/cloudflare";
import { ALCHEMY_DEV } from "alchemy";
import { Effect } from "effect";
import { ConfigError } from "effect/Config";
import { SourceError } from "effect/ConfigProvider";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { retain } from "alchemy/RemovalPolicy";
import { resolveDeploySecrets } from "./api.secrets.ts";
import {
  sophieStageHost,
  sophieWebHost,
  stageHost,
  stageWebHost,
  tomSecrets,
  workerObservability,
} from "../shared.run.ts";
import { resolveTomSecrets } from "../secrets/tom-secrets.ts";
import { tomQueue, tomQueueDlq } from "../queues/tom.queue.ts";
import { cmsD1 } from "../cms/cms.storage.ts";
import { sophieD1, sophieMediaBucket } from "../cms/sophie.storage.ts";

const rootDir = `${import.meta.dirname}/../..`;

const stageWebUrl = (
  stage: string,
  isAlchemyDev: boolean,
  devUrl: string,
  host: (stageName: string) => string,
): string => (isAlchemyDev ? devUrl : `https://${host(stage)}`);

export const api = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;
  const source = yield* resolveTomSecrets;
  const {
    tomDevSecrets,
    sophieDevSecrets,
    tomAdminEmails,
    sophieAdminEmails,
    sophieGoogleClientId,
    sophieGoogleClientSecret,
  } = yield* resolveDeploySecrets(isAlchemyDev, source.secrets);
  const sharedSecrets = isAlchemyDev ? undefined : yield* tomSecrets(source.json);

  const axiomToken =
    stage === "production" && !isAlchemyDev
      ? yield* Cloudflare.SecretsStore.Secret.ref("AXIOM_TOKEN", { stack: "wwwtom" })
      : undefined;

  const queue = yield* tomQueue.pipe(retain());
  const dlq = yield* tomQueueDlq.pipe(retain());

  const tomD1 = yield* stage === "production" ? cmsD1.pipe(retain()) : cmsD1;

  const worker = yield* Cloudflare.Worker("wwwtom-api", {
    main: `${rootDir}/apps/api/src/index.ts`,
    compatibility: { date: "2025-12-10" },
    workersDev: false,
    assets: { directory: `${rootDir}/apps/api/public` },
    dev: {
      port: 8787,
    },
    observability: workerObservability,
    ...(stage === "production"
      ? { name: "apitom", domain: stageHost(stage, "api") }
      : { name: `wwwtom-api-${stage}`, domain: stageHost(stage, "api") }),
    env: {
      NODE_ENV: "production",
      TOM_STAGE: stage,
      TENANT: "tom",
      CMS_AUTH_PROVIDERS: "github",
      ...tomDevSecrets,
      ...(sharedSecrets && { TOM_SECRETS: sharedSecrets }),
      ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
      CMS_ADMIN_EMAILS: tomAdminEmails,
      CMS_D1: tomD1,
      ADAPTER_URL: isAlchemyDev
        ? "http://localhost:8788"
        : `https://${stageHost(stage, "adapter")}`,
      EDITOR_URL: isAlchemyDev ? "http://localhost:5173" : `https://${stageHost(stage, "cms")}`,
      WEB_URL: stageWebUrl(stage, isAlchemyDev, "http://localhost:3000", stageWebHost),
    },
  });

  yield* Cloudflare.Queues.Consumer("tom-work-consumer", {
    queueId: queue.queueId,
    scriptName: worker.workerName,
    deadLetterQueue: dlq.queueName,
    settings: { batchSize: 10, maxRetries: 3, maxWaitTimeMs: 5000 },
  });

  const sophieDb = yield* stage === "production" ? sophieD1.pipe(retain()) : sophieD1;
  const sophieMedia = yield* stage === "production"
    ? sophieMediaBucket.pipe(retain())
    : sophieMediaBucket;

  const sophieWorker = yield* Cloudflare.Worker("sophie-api", {
    main: `${rootDir}/apps/api/src/index.ts`,
    compatibility: { date: "2025-12-10" },
    workersDev: false,
    assets: { directory: `${rootDir}/apps/api/public` },
    dev: {
      port: 8789,
    },
    observability: workerObservability,
    ...(stage === "production"
      ? { name: "sophie-api", domain: sophieStageHost(stage, "api") }
      : { name: `sophie-api-${stage}`, domain: sophieStageHost(stage, "api") }),
    env: {
      NODE_ENV: "production",
      TOM_STAGE: stage,
      TENANT: "sophie",
      CMS_AUTH_PROVIDERS: "google",
      ...sophieDevSecrets,
      ...(sharedSecrets && { TOM_SECRETS: sharedSecrets }),
      ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
      CMS_D1: sophieDb,
      CMS_MEDIA: sophieMedia,
      CMS_ADMIN_EMAILS: sophieAdminEmails,
      GOOGLE_CLIENT_ID: sophieGoogleClientId,
      GOOGLE_CLIENT_SECRET: sophieGoogleClientSecret,
      ADAPTER_URL: isAlchemyDev
        ? "http://localhost:8790"
        : `https://${sophieStageHost(stage, "adapter")}`,
      EDITOR_URL: isAlchemyDev
        ? "http://localhost:5174"
        : `https://${sophieStageHost(stage, "cms")}`,
      WEB_URL: stageWebUrl(stage, isAlchemyDev, "http://localhost:3001", sophieWebHost),
    },
  });

  return { worker, sophieWorker };
});

export default Stack(
  "wwwtom-api",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const { worker, sophieWorker } = yield* api;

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
