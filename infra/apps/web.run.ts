import * as Cloudflare from "@alchemy.run/cloudflare";
import { ALCHEMY_DEV } from "alchemy";
import { Effect } from "effect";
import { ConfigError } from "effect/Config";
import { SourceError } from "effect/ConfigProvider";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import {
  releaseVersion,
  stageHost,
  stageWebHost,
  tomSecrets,
  workerObservability,
} from "../shared.run.ts";
import { resolveTomSecrets } from "../secrets/tom-secrets.ts";

const rootDir = `${import.meta.dirname}/../../apps/web`;

export const web = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;
  const adapterHost = stageHost(stage, "adapter");
  const appVersion = yield* releaseVersion();
  const source = yield* resolveTomSecrets;
  const secrets = yield* tomSecrets(source.json);

  const axiomToken =
    stage === "production" && !isAlchemyDev
      ? yield* Cloudflare.SecretsStore.Secret.ref("AXIOM_TOKEN", { stack: "wwwtom" })
      : undefined;

  return yield* Cloudflare.Website.Vite("wwwtom-web", {
    rootDir,
    compatibility: { flags: ["nodejs_compat"] },
    workersDev: false,
    observability: workerObservability,
    ...(stage === "production"
      ? { name: "wwwtom", domain: stageWebHost(stage) }
      : { name: `wwwtom-${stage}`, domain: stageWebHost(stage) }),
    env: {
      NODE_ENV: "production",
      VITE_APP_VERSION: appVersion,
      TOM_SECRETS: secrets,
      ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
      ADAPTER_URL: isAlchemyDev ? "http://localhost:8788" : `https://${adapterHost}`,
      ...(isAlchemyDev ? undefined : { VITE_ADAPTER_URL: `https://${adapterHost}` }),
    },
  });
});

export default Stack(
  "wwwtom-web",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const app = yield* web;

    return {
      url: app.url,
    };
  }).pipe(
    Effect.mapError(
      (error) => new ConfigError(new SourceError({ message: error.message, cause: error })),
    ),
  ),
);
