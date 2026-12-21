import { INTERNAL_TOKEN_HEADER } from "@tom/constants/headers";

const STRIPPED_HEADERS = new Set([
  "content-length",
  "content-encoding",
  "transfer-encoding",
  "connection",
]);

export const forwardHeaders = (incoming: Headers, token: string | undefined): Headers => {
  const headers = new Headers(incoming);
  if (token) headers.set(INTERNAL_TOKEN_HEADER, token);
  return headers;
};

export const toProxiedResponse = (upstream: Response): Response =>
  new Response(upstream.body, {
    status: upstream.status,
    headers: new Headers(
      Array.from(upstream.headers).filter(([key]) => !STRIPPED_HEADERS.has(key.toLowerCase())),
    ),
  });

export const sessionHeaders = (request: Request) =>
  Object.fromEntries(
    ["cookie", "authorization"].flatMap((name) => {
      const value = request.headers.get(name);
      return value === null ? [] : [[name, value] as const];
    }),
  );
