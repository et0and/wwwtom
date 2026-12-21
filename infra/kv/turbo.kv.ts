import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";
import { Stage } from "alchemy/Stage";

export const turboKv = Effect.gen(function* () {
  const stage = yield* Stage;

  return yield* Cloudflare.KV.Namespace("wwwtom-turbo-kv", {
    ...(stage === "production" ? { title: "wwwtom-turbo" } : undefined),
  });
});
