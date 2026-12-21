import type { CloudflareEnv } from "./config";
import type { RequestWithEnv } from "./worker";

export const requestWithEnv = (url: string, env: CloudflareEnv, init?: RequestInit): Request => {
  const request = new Request(url, init);
  (request as RequestWithEnv).env = env;
  return request;
};

export const makeTestEnv =
  (defaults: Partial<CloudflareEnv> = {}) =>
  (overrides: Partial<CloudflareEnv> = {}): CloudflareEnv => ({
    NODE_ENV: "test",
    ...defaults,
    ...overrides,
  });

export const jsonResponse = <T>(body: T, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
