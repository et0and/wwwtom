import { Effect } from "effect";
import { HttpStatus } from "@tom/constants/http";
import type { LogContext } from "@tom/utils/logging";
import { AdapterError, runAdapter } from "./runtime";
import { forwardHeaders, toProxiedResponse } from "./auth/forward";

type BodyMode = "none" | "buffer" | "text";

export type ProxyUpstreamOptions = {
  readonly request: Request;
  readonly apiUrl: string;
  readonly path: string;
  readonly token: string | undefined;
  readonly bodyMode: BodyMode;
  readonly unavailableMessage: string;
  readonly context: LogContext;
  readonly gate?: Effect.Effect<void, AdapterError>;
  readonly bodyReader?: (request: Request) => Effect.Effect<BodyInit | undefined, AdapterError>;
};

const readBody = (
  request: Request,
  mode: BodyMode,
  message: string,
): Effect.Effect<BodyInit | undefined, AdapterError> => {
  if (mode === "none") return Effect.succeed(undefined);

  const failure = () => new AdapterError({ status: HttpStatus.BadRequest, message });

  return mode === "buffer"
    ? Effect.tryPromise({ try: () => request.arrayBuffer(), catch: failure })
    : Effect.tryPromise({ try: () => request.text(), catch: failure });
};

export const proxyUpstream = (options: ProxyUpstreamOptions): Promise<Response> => {
  const url = new URL(options.request.url);

  return runAdapter(
    Effect.gen(function* () {
      if (options.gate !== undefined) yield* options.gate;

      const body =
        options.bodyReader !== undefined
          ? yield* options.bodyReader(options.request)
          : yield* readBody(options.request, options.bodyMode, "Unreadable request body");

      const upstream = yield* Effect.tryPromise({
        try: () =>
          fetch(`${options.apiUrl}${options.path}${url.search}`, {
            method: options.request.method,
            headers: forwardHeaders(options.request.headers, options.token),
            ...(body !== undefined && { body }),
            redirect: "manual",
          }),
        catch: () =>
          new AdapterError({
            status: HttpStatus.BadGateway,
            message: options.unavailableMessage,
          }),
      });

      return toProxiedResponse(upstream);
    }),
    (error) => error,
    options.context,
  );
};
