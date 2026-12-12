import { vi } from "vitest";
import { makeTestEnv } from "@tom/utils/testing";

export const fetchMock = vi.fn();

export const stubFetch = (): void => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
};

export const unstubFetch = (): void => {
  vi.unstubAllGlobals();
};

import {
  jsonResponse as sharedJsonResponse,
  requestWithEnv as sharedRequestWithEnv,
} from "@tom/utils/testing";

export const jsonResponse = sharedJsonResponse;
export const requestWithEnv = sharedRequestWithEnv;

export const testEnv = makeTestEnv({ DATABASE_URL: "postgres://test" });
