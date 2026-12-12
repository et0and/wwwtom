import { getRequestEnv } from "./worker";
import { otelConfigFromEnv } from "./logging";
import type { OtelConfig } from "./logging";
import type { CloudflareEnv } from "./config";

export type RequestBootstrap = {
  readonly requestId: string;
  readonly env: CloudflareEnv;
  readonly otel: OtelConfig | undefined;
};

/**
 * Start a request the same way in every worker: mint an id, echo it on the
 * response, read the env, and resolve OTEL once. The adapter adds its visitor
 * session on top; the api needs nothing else.
 */
export const beginRequest = async (
  request: Request,
  set: { headers: Record<string, string | number> },
): Promise<RequestBootstrap> => {
  const requestId = crypto.randomUUID();
  set.headers["x-request-id"] = requestId;
  const env = getRequestEnv(request);
  const otel = await otelConfigFromEnv(env);
  return { requestId, env, otel };
};
