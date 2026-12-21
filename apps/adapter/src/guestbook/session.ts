import { Effect } from "effect";
import { DatabaseService, type GuestbookSession } from "@tom/db/service";
import type { GuestbookUser } from "@tom/schemas/guestbook";
import { AuthenticationError } from "@tom/types/errors";

const toUser = (session: GuestbookSession): GuestbookUser => ({
  username: session.fediverse_username.split("@")[0] ?? session.fediverse_username,
  instance: session.fediverse_instance,
  display_name: session.display_name ?? "",
  avatar_url: session.avatar_url ?? "",
});

export const guestbookUser = Effect.fn("guestbookUser")(function* (sessionToken: string) {
  if (sessionToken === "") return null;
  const db = yield* DatabaseService;
  const session = yield* db.getGuestbookSession(sessionToken);
  return session === null ? null : toUser(session);
});

export const signGuestbook = Effect.fn("signGuestbook")(function* (params: {
  sessionToken: string;
  message: string;
}) {
  const db = yield* DatabaseService;
  const session = yield* db.getGuestbookSession(params.sessionToken);
  if (session === null) {
    return yield* new AuthenticationError({ message: "Not authenticated" });
  }
  const entry = yield* db
    .createGuestbookEntry({
      fediverse_username: session.fediverse_username,
      fediverse_instance: session.fediverse_instance,
      display_name: session.display_name,
      avatar_url: session.avatar_url,
      message: params.message,
    })
    .pipe(Effect.annotateLogs({ userId: session.fediverse_username }));
  return entry;
});

export const endGuestbookSession = Effect.fn("endGuestbookSession")(function* (
  sessionToken: string,
) {
  if (sessionToken === "") return;
  const db = yield* DatabaseService;
  yield* db.deleteGuestbookSession(sessionToken);
});
