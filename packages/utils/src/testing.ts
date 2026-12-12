import type { CloudflareEnv } from "./config";
import type { RequestWithEnv } from "./worker";

/**
 * Build a Request with the Cloudflare env attached the same way the worker's
 * fetch wrapper does, so Elysia's getRequestEnv can read it back.
 */
export const requestWithEnv = (url: string, env: CloudflareEnv, init?: RequestInit): Request => {
  const request = new Request(url, init);
  (request as RequestWithEnv).env = env;
  return request;
};

/**
 * Per-app test env with shared defaults. Each app passes the bindings its
 * routes expect; the overrides still win.
 */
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
