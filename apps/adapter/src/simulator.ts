import type { CloudflareEnv } from "@tom/utils/config";

export const SIMULATOR_HEADER = "x-use-simulator";

export const isSimulatorRequest = (request: Request): boolean => {
  const value = request.headers.get(SIMULATOR_HEADER);
  return value !== null && value !== "";
};

export const simulatorEnv = (env: CloudflareEnv, request: Request): CloudflareEnv => {
  const simulatorUrl = env.SIMULATOR_URL;
  if (!isSimulatorRequest(request) || !simulatorUrl) return env;
  const rest = { ...env };
  delete rest.API;
  return { ...rest, API_URL: simulatorUrl };
};
