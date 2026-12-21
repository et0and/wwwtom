import * as Cloudflare from "@alchemy.run/cloudflare";
import { Effect } from "effect";
import { Stage } from "alchemy/Stage";

export const sophieD1 = Effect.gen(function* () {
  const stage = yield* Stage;

  return yield* Cloudflare.D1.Database("sophie-cms-d1", {
    ...(stage === "production" ? { name: "sophie-cms-v2" } : undefined),
    migrations: `${import.meta.dirname}/migrations`,
  });
});

export const sophieMediaBucket = Effect.gen(function* () {
  const stage = yield* Stage;

  return yield* Cloudflare.R2.Bucket("sophie-cms-media", {
    ...(stage === "production" ? { name: "sophie-cms-media" } : undefined),
  });
});
