import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";
import { Stage } from "alchemy/Stage";

export const frameKv = Effect.gen(function* () {
  const stage = yield* Stage;

  return yield* Cloudflare.KV.Namespace("wwwtom-frame-kv", {
    ...(stage === "production" ? { title: "TOM_FRAME_KV" } : undefined),
  });
});
