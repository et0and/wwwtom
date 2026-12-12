import { memoryAdapter } from "better-auth/adapters/memory";
import { makeTestEnv } from "@tom/utils/testing";

export type MemorySeedRow = Record<string, string | number | boolean | Date | null>;

/** In-memory database for tests (same Better Auth behavior, no D1). */
export const memoryDatabase = (
  seed: Record<string, Array<MemorySeedRow>> = {},
): ReturnType<typeof memoryAdapter> => memoryAdapter(seed);

import {
  jsonResponse as sharedJsonResponse,
  requestWithEnv as sharedRequestWithEnv,
} from "@tom/utils/testing";

export const jsonResponse = sharedJsonResponse;
export const requestWithEnv = sharedRequestWithEnv;

export const testEnv = makeTestEnv({ INTERNAL_API_TOKEN: "test-internal-token" });
