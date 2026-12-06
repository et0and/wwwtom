import { HttpStatus } from "@tom/constants/http";
import { HttpError } from "@tom/types/errors";
import { Option, Schema } from "effect";
import { decodeOrThrow, fetchJson, fetchVoid, problemFor, request } from "./adapter-json";

export const SESSION_QUERY_KEY = ["session"] as const;

const SessionSchema = Schema.Struct({
  user: Schema.Struct({
    email: Schema.String,
    name: Schema.optional(Schema.NullOr(Schema.String)),
  }),
});
export type Session = typeof SessionSchema.Type;

const SignInResponseSchema = Schema.Struct({ url: Schema.String });

/** The current session, or null when signed out. A 401 is signed out; any
 * other failure stays an error so a broken adapter never reads as absent. */
export const loadSession = async (): Promise<Session | null> => {
  const response = await request("/auth/get-session");
  if (response.status === HttpStatus.Unauthorized) return null;
  if (!response.ok) throw await problemFor(response);
  const json: unknown = await response.json();
  return decodeOrThrow(
    Schema.NullOr(SessionSchema),
    json,
    "The adapter returned an invalid session",
  );
};

/** Start GitHub sign-in, returning to a local path after the handshake. */
export const startSignIn = async (callbackPath: string): Promise<void> => {
  if (!callbackPath.startsWith("/")) {
    throw new HttpError({
      message: "The sign-in callback must be a local path",
      status: HttpStatus.BadRequest,
    });
  }
  const result = await fetchJson(
    "/auth/sign-in/social",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: "github",
        callbackURL: `${window.location.origin}${callbackPath}`,
        disableRedirect: true,
      }),
    },
    SignInResponseSchema,
    "The adapter returned an invalid sign-in response",
  );
  const url = Option.getOrNull(Schema.decodeUnknownOption(Schema.URLFromString)(result.url));
  if (url === null || url.protocol !== "https:" || url.hostname !== "github.com") {
    throw new HttpError({
      message: "The adapter returned an untrusted sign-in URL",
      status: HttpStatus.BadGateway,
    });
  }
  window.location.assign(url.href);
};

export const signOut = (): Promise<void> =>
  fetchVoid("/auth/sign-out", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
