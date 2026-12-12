import { Effect, Schema } from "effect";
import { HttpStatus } from "@tom/constants/http";
import { LOCAL_SERVICE_URLS } from "@tom/constants/service-urls";
import { isAdminEmail, parseAdminEmails, timingSafeEqual } from "@tom/utils/auth";
import { type ResolvedCloudflareEnv } from "@tom/utils/config";
import { Env } from "@tom/utils/env";
import { getRequestEnv } from "@tom/utils/worker";
import { forwardHeaders } from "../auth/forward";
import { AdapterError } from "../runtime";

const SESSION_TIMEOUT_MS = 5000;

const SessionSchema = Schema.Struct({
  user: Schema.Struct({ email: Schema.String }),
});

export const readFrameEnv = (
  request: Request,
): Effect.Effect<ResolvedCloudflareEnv, AdapterError> =>
  Env.make(getRequestEnv(request)).pipe(
    Effect.mapError(
      () =>
        new AdapterError({
          status: HttpStatus.InternalServerError,
          message: "Failed to read frame configuration",
        }),
    ),
  );

/** Bearer token the desk frame presents; fail closed when unset. */
export const requireDeviceToken = (
  request: Request,
  env: ResolvedCloudflareEnv,
): Effect.Effect<void, AdapterError> => {
  const expected = env.FRAME_DEVICE_TOKEN;
  const header = request.headers.get("authorization");
  const prefix = "Bearer ";
  const token = header?.startsWith(prefix) === true ? header.slice(prefix.length) : "";
  if (expected === undefined || expected === "" || !timingSafeEqual(token, expected)) {
    return Effect.fail(
      new AdapterError({ status: HttpStatus.Unauthorized, message: "Unauthorized" }),
    );
  }
  return Effect.void;
};

/**
 * Validate the browser session through the API's Better Auth instance. The
 * adapter has no database binding, so the API stays the single session
 * authority; the browser cookie rides the internal-token hop.
 */
export const requireAdminSession = (
  request: Request,
  env: ResolvedCloudflareEnv,
): Effect.Effect<void, AdapterError> =>
  Effect.gen(function* () {
    const apiUrl = env.API_URL ?? LOCAL_SERVICE_URLS.api;
    const response = yield* Effect.tryPromise({
      try: () =>
        fetch(`${apiUrl}/auth/get-session`, {
          headers: forwardHeaders(request.headers, env.INTERNAL_API_TOKEN),
          signal: AbortSignal.timeout(SESSION_TIMEOUT_MS),
        }),
      catch: () =>
        new AdapterError({
          status: HttpStatus.BadGateway,
          message: "Session check failed",
        }),
    });
    if (response.status === HttpStatus.Unauthorized || response.status === HttpStatus.Forbidden) {
      return yield* new AdapterError({
        status: HttpStatus.Unauthorized,
        message: "Unauthorized",
      });
    }
    if (!response.ok) {
      return yield* new AdapterError({
        status: HttpStatus.BadGateway,
        message: "Session check failed",
      });
    }
    const json = yield* Effect.tryPromise({
      try: () => response.json(),
      catch: () =>
        new AdapterError({
          status: HttpStatus.BadGateway,
          message: "Session check failed",
        }),
    });
    const session = yield* Schema.decodeUnknownEffect(Schema.NullOr(SessionSchema))(json).pipe(
      Effect.mapError(
        () => new AdapterError({ status: HttpStatus.Unauthorized, message: "Unauthorized" }),
      ),
    );
    if (session === null) {
      return yield* new AdapterError({
        status: HttpStatus.Unauthorized,
        message: "Unauthorized",
      });
    }
    const allowlist = parseAdminEmails(env.CMS_ADMIN_EMAILS);
    if (!isAdminEmail(session.user.email, allowlist)) {
      return yield* new AdapterError({
        status: HttpStatus.Forbidden,
        message: "Forbidden",
      });
    }
  });
