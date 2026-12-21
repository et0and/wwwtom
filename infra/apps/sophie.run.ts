import * as Cloudflare from "@alchemy.run/cloudflare";
import { ALCHEMY_DEV } from "alchemy";
import { Effect } from "effect";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { sophieStageHost, sophieWebHost, workerObservability } from "../shared.run.ts";

const rootDir = `${import.meta.dirname}/../..`;

export const sophieWeb = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;
  const adapterHost = sophieStageHost(stage, "adapter");

  const axiomToken =
    stage === "production" && !isAlchemyDev
      ? yield* Cloudflare.SecretsStore.Secret.ref("AXIOM_TOKEN", { stack: "wwwtom" })
      : undefined;

  return yield* Cloudflare.Website.Vite("sophie-web", {
    rootDir: `${rootDir}/apps/sophie`,
    compatibility: { flags: ["nodejs_compat"] },
    workersDev: false,
    observability: workerObservability,
    ...(stage === "production"
      ? { name: "sophie-web", domain: sophieWebHost(stage) }
      : { name: `sophie-web-${stage}`, domain: sophieWebHost(stage) }),
    env: {
      NODE_ENV: "production",
      ...(axiomToken && { AXIOM_TOKEN: axiomToken }),
      VITE_ADAPTER_URL: isAlchemyDev ? "http://localhost:8790" : `https://${adapterHost}`,
      ADAPTER_URL: isAlchemyDev ? "http://localhost:8790" : `https://${adapterHost}`,
    },
  });
});

export const sophieEditor = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;
  const adapterHost = stage.startsWith("pr-")
    ? sophieStageHost("dev", "adapter")
    : sophieStageHost(stage, "adapter");

  return yield* Cloudflare.Website.Vite("sophie-editor", {
    rootDir: `${rootDir}/apps/editor`,
    compatibility: { flags: ["nodejs_compat"] },
    workersDev: false,
    ...(stage === "production"
      ? { name: "sophie-editor", domain: sophieStageHost(stage, "cms") }
      : { name: `sophie-editor-${stage}`, domain: sophieStageHost(stage, "cms") }),
    env: {
      NODE_ENV: "production",
      VITE_ADAPTER_URL: isAlchemyDev ? "http://localhost:8790" : `https://${adapterHost}`,
      VITE_AUTH_PROVIDER: "google",
      VITE_SOPHIE: "true",
    },
  });
});

export default Stack(
  "sophie",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const web = yield* sophieWeb;
    const editor = yield* sophieEditor;

    return {
      url: web.url,
      editorUrl: editor.url,
    };
  }),
);
