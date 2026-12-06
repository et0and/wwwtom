import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";
import { Stage } from "alchemy/Stage";

export const bookmarksKv = Effect.gen(function* () {
  const stage = yield* Stage;

  return yield* Cloudflare.KV.Namespace("wwwtom-bookmarks-kv", {
    // Adopt the existing production namespace; other stages get their own.
    ...(stage === "production" ? { title: "TOM_BOOKMARKS_KV" } : undefined),
  });
});
