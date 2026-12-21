import { QueryClient } from "@tanstack/solid-query";
import { getRequestEvent, isServer } from "@solidjs/web";
import { RequestScopeMissingError } from "@tom/types/errors";

const DEFAULT_OPTIONS = {
  queries: {
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
  },
} as const;

export const queryClient = new QueryClient({ defaultOptions: DEFAULT_OPTIONS });

export const createRequestQueryClient = (): QueryClient =>
  new QueryClient({ defaultOptions: DEFAULT_OPTIONS });

export const getQueryClient = (): QueryClient => {
  const client = getRequestEvent()?.locals.queryClient as QueryClient | undefined;
  if (client) return client;
  if (isServer) {
    throw new RequestScopeMissingError({
      message: "getQueryClient() ran outside a request scope on the server",
    });
  }
  return queryClient;
};
