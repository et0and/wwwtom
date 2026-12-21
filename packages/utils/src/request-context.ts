import { getRequestEnv } from "./worker";
import { otelConfigFromEnv } from "./logging";
import type { OtelConfig } from "./logging";
import type { CloudflareEnv } from "./config";

export type RequestBootstrap = {
  readonly requestId: string;
  readonly env: CloudflareEnv;
  readonly otel: OtelConfig | undefined;
};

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
