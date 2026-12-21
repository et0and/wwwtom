import type { AdapterApp } from "@tom/adapter";
import { getRequestEvent, isServer } from "@solidjs/web";
import { Effect } from "effect";
import { LOCAL_SERVICE_URLS } from "@tom/constants/service-urls";
import { HttpStatus } from "@tom/constants/http";
import { HttpError } from "@tom/types/errors";
import { adapterRequest as sharedAdapterRequest } from "@tom/utils/http";
import type { EdenResult } from "@tom/utils/http";
import { withLogging } from "@tom/utils/logging";
import type { LogContext } from "@tom/utils/logging";
import { makeTreatyClient } from "@tom/utils/treaty";

const DEV_ADAPTER_URL = LOCAL_SERVICE_URLS.sophieAdapter;
const PROD_ADAPTER_URL = "https://adapter.sophie.st";

export const getAdapterBaseUrl = (): string => {
  const buildUrl = import.meta.env.VITE_ADAPTER_URL as string | undefined;
  if (isServer) return process.env.ADAPTER_URL ?? buildUrl ?? DEV_ADAPTER_URL;
  if (buildUrl) return buildUrl;
  return import.meta.env.PROD ? PROD_ADAPTER_URL : DEV_ADAPTER_URL;
};

export const callSophie = () => makeTreatyClient<AdapterApp>(getAdapterBaseUrl());

const SOPHIE_REQUEST_MESSAGES = {
  failed: "Sophie request failed",
  timedOut: "Sophie request timed out",
};

export const adapterRequest = <T>(
  request: () => Promise<EdenResult<T>>,
): Effect.Effect<T, HttpError> => sharedAdapterRequest(request, SOPHIE_REQUEST_MESSAGES);

const getServerLogContext = (): LogContext => {
  if (!isServer) return { serviceName: "sophie-web" };
  const event = getRequestEvent();
  return event?.locals.logContext ?? { serviceName: "sophie-web" };
};

export const runSophieRequest = <T, E>(
  effect: Effect.Effect<T, E>,
  operation: string,
): Promise<T> =>
  Effect.runPromise(withLogging(effect.pipe(Effect.withSpan(operation)), getServerLogContext()));

export const runSophieRequestOrNull = <T>(
  effect: Effect.Effect<T, HttpError>,
  operation: string,
): Promise<T | null> =>
  runSophieRequest(
    effect.pipe(
      Effect.catchTag("HttpError", (error) =>
        error.status === HttpStatus.NotFound ? Effect.succeed(null) : Effect.fail(error),
      ),
    ),
    operation,
  );
