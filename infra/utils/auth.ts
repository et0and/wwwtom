import { Effect } from "effect";

/** Constant-time byte comparison of two same-length buffers (WebCrypto has no timingSafeEqual). */
const constantTimeEqual = (a: ArrayBuffer, b: ArrayBuffer): boolean => {
  const left = new Uint8Array(a);
  const right = new Uint8Array(b);
  if (left.length !== right.length) return false;
  const diff = Array.from(left, (byte, index) => byte ^ (right[index] ?? 0)).reduce(
    (acc, code) => acc | code,
    0,
  );
  return diff === 0;
};

const digestSha256 = (value: string): Promise<ArrayBuffer> =>
  crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));

const secureEqual = (provided: string, expected: string): Promise<boolean> =>
  Promise.all([digestSha256(provided), digestSha256(expected)]).then(([left, right]) =>
    constantTimeEqual(left, right),
  );

const bearerToken = (request: Request): string => {
  const authorization = request.headers.get("Authorization") ?? "";
  return authorization.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : "";
};

/**
 * Check the request's bearer token against a shared secret. Secrets shorter
 * than 32 characters are refused so a misconfigured env cannot authenticate.
 */
export const authenticateBearer = <E>(
  request: Request,
  expectedToken: string,
  onError: (cause: unknown) => E,
): Effect.Effect<boolean, E> => {
  if (expectedToken.length < 32) return Effect.succeed(false);
  return Effect.tryPromise({
    try: () => secureEqual(bearerToken(request), expectedToken),
    catch: onError,
  });
};
