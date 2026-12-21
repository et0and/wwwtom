import type { ApiApp } from "@tom/api";
import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";
import { makeTreatyClient } from "@tom/utils/treaty";

export type ApiClientOptions = {
  readonly token?: string | undefined;
  readonly fetcher?: typeof globalThis.fetch | undefined;
  readonly headers?: Record<string, string> | undefined;
};

export const callApi = (apiUrl: string, options: ApiClientOptions = {}) => {
  const tokenHeaders = (token: string | undefined): Record<string, string> =>
    token === undefined ? {} : { [INTERNAL_TOKEN_HEADER]: token };
  const headers = { ...tokenHeaders(options.token), ...options.headers };
  return makeTreatyClient<ApiApp>(apiUrl, {
    fetch: { redirect: "manual" },
    ...(Object.keys(headers).length > 0 && { headers }),
    ...(options.fetcher && { fetcher: options.fetcher }),
  });
};
