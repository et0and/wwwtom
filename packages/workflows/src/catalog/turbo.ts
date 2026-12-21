import type { Env } from "../model";
import { secret } from "./secrets";

export const turboTasks = ["build", "dev", "lint", "typecheck", "test"] as const;

export type TurboTask = (typeof turboTasks)[number];

export const turboTask = (task: TurboTask): string => `pnpm turbo run ${task}`;

export const turboEnv = (): Env => ({
  TURBO_API: "https://turbo.infra.tom.so",
  TURBO_TOKEN: secret("TURBO_CACHE_TOKEN"),
  TURBO_TEAM: "wwwtom",
  TURBO_REMOTE_CACHE_SIGNATURE_KEY: secret("TURBO_CACHE_SIGNATURE_KEY"),
});
