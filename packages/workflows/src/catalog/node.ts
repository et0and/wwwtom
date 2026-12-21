import type { Env } from "../model";

export const nodeHeapEnv = (): Env => ({
  NODE_OPTIONS: "--max-old-space-size=4096",
});
