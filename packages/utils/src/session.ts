import { Cookies } from "effect/http";

const SESSION_COOKIE_NAMES: ReadonlyArray<string> = [
  "better-auth.session_token",
  "better-auth.session_data",
  "__Secure-better-auth.session_token",
  "__Secure-better-auth.session_data",
];

const BEARER_AUTHORIZATION_PATTERN = /^bearer\s+\S+$/i;

export const hasSessionCredential = (request: Request): boolean => {
  const cookie = request.headers.get("cookie");
  if (cookie !== null) {
    const parsed = Cookies.parseHeader(cookie);
    if (SESSION_COOKIE_NAMES.some((name) => Object.hasOwn(parsed, name))) return true;
  }
  const authorization = request.headers.get("authorization");
  return authorization !== null && BEARER_AUTHORIZATION_PATTERN.test(authorization);
};
