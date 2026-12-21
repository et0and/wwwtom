import { Effect, Schema } from "effect";
import { createSignal, onSettled } from "solid-js";
import { CmsError } from "@tom/types/errors";
import { HttpStatus } from "@tom/constants/http";
import { decodeResponse, requestJson, requestVoid } from "../data/api";
import { runClient } from "@tom/utils/http";

export const EditorSessionSchema = Schema.Struct({
  session: Schema.Struct({ id: Schema.String }),
  user: Schema.Struct({
    id: Schema.String,
    email: Schema.String,
    name: Schema.optional(Schema.NullOr(Schema.String)),
    image: Schema.optional(Schema.NullOr(Schema.String)),
  }),
});
export type EditorSession = typeof EditorSessionSchema.Type;

const SessionResponseSchema = Schema.NullOr(EditorSessionSchema);

export const loadSession: Effect.Effect<EditorSession | null, CmsError> = requestJson(
  "/auth/get-session",
  {},
  "load_session",
).pipe(Effect.flatMap((json) => decodeResponse(SessionResponseSchema, json, "load_session")));

export const signOut: Effect.Effect<void, CmsError> = requestVoid(
  "/auth/sign-out",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  },
  "sign_out",
);

const SignInRedirectSchema = Schema.Struct({
  url: Schema.String,
  redirect: Schema.Boolean,
});

export const editorOrigin = (): string =>
  import.meta.env.VITE_EDITOR_ORIGIN ?? window.location.origin;

export type AuthProvider = "github" | "google";

export const authProvider = (): AuthProvider =>
  import.meta.env.VITE_AUTH_PROVIDER === "google" ? "google" : "github";

export const siteLabel = (hostname: string): string =>
  hostname === "sophie.st" || hostname.endsWith(".sophie.st") ? "sophie.st" : "tom.so";

export const documentTitle = (): string => `Camus — ${siteLabel(window.location.hostname)}`;

const AUTHORIZE_HOSTS = {
  github: "github.com",
  google: "accounts.google.com",
} as const satisfies Record<AuthProvider, string>;

const assertAuthorizeUrl = (url: string, provider: AuthProvider): Effect.Effect<string, CmsError> =>
  Effect.try({
    try: () => new URL(url),
    catch: () =>
      new CmsError({
        message: "Invalid sign-in URL",
        status: HttpStatus.InternalServerError,
        operation: "sign_in",
      }),
  }).pipe(
    Effect.flatMap((parsed) =>
      parsed.protocol === "https:" && parsed.hostname === AUTHORIZE_HOSTS[provider]
        ? Effect.succeed(url)
        : Effect.fail(
            new CmsError({
              message: "Invalid sign-in URL",
              status: HttpStatus.InternalServerError,
              operation: "sign_in",
            }),
          ),
    ),
  );

export const startSocialSignIn = (
  provider: AuthProvider = authProvider(),
): Effect.Effect<string, CmsError> => {
  const effective: AuthProvider = import.meta.env.VITE_SOPHIE === "true" ? "google" : provider;
  return requestJson(
    "/auth/sign-in/social",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: effective,
        callbackURL: editorOrigin(),
        disableRedirect: true,
      }),
    },
    "sign_in",
  ).pipe(
    Effect.flatMap((json) => decodeResponse(SignInRedirectSchema, json, "sign_in")),
    Effect.map((result) => result.url),
    Effect.flatMap((url) => assertAuthorizeUrl(url, effective)),
  );
};

export const createSession = () => {
  const [session, setSession] = createSignal<EditorSession | null | undefined>(undefined);
  const fetchSession = (): void => {
    void runClient(
      loadSession.pipe(
        Effect.tap((current) => Effect.sync(() => setSession(current))),
        Effect.catch(() => Effect.sync(() => setSession(null))),
      ),
    );
  };
  onSettled(fetchSession);
  return { session, reloadSession: fetchSession };
};
