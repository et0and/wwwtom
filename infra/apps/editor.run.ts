import * as Cloudflare from "@alchemy.run/cloudflare";
import { ALCHEMY_DEV } from "alchemy";
import { Effect } from "effect";
import { Stack } from "alchemy/Stack";
import { Stage } from "alchemy/Stage";
import { stageHost } from "../shared.run.ts";

const rootDir = `${import.meta.dirname}/../../apps/editor`;

export const editor = Effect.gen(function* () {
  const stage = yield* Stage;
  const isAlchemyDev = yield* ALCHEMY_DEV;
  const adapterHost = stage.startsWith("pr-")
    ? stageHost("dev", "adapter")
    : stageHost(stage, "adapter");

  return yield* Cloudflare.Website.Vite("wwwtom-editor", {
    rootDir,
    compatibility: { flags: ["nodejs_compat"] },
    workersDev: false,
    ...(stage === "production"
      ? { name: "wwwtom-editor", domain: stageHost(stage, "cms") }
      : { name: `wwwtom-editor-${stage}`, domain: stageHost(stage, "cms") }),
    env: {
      NODE_ENV: "production",
      VITE_ADAPTER_URL: isAlchemyDev ? "http://localhost:8788" : `https://${adapterHost}`,
      VITE_AUTH_PROVIDER: "github",
      VITE_SOPHIE: "false",
    },
  });
});

export default Stack(
  "wwwtom-editor",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const app = yield* editor;

    return {
      url: app.url,
    };
  }),
);
