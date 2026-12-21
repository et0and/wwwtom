import { Elysia } from "elysia";
import { Schema } from "effect";
import { GuestbookUserSchema } from "@tom/schemas/guestbook";
import { getRequestEnv, logContextFromRequest } from "@tom/utils/worker";
import { guestbookSessionCookieSchema } from "../schemas";
import * as session from "./session";
import { runGuestbook } from "./shared";

export const getMeRoute = new Elysia().get(
  "/guestbook/me",
  async ({ cookie, request }) => {
    const env = getRequestEnv(request);
    const sessionToken = cookie.guestbook_session.value ?? "";
    if (sessionToken === "") return Response.json(null);
    const user = await runGuestbook(
      env,
      session.guestbookUser(sessionToken),
      logContextFromRequest(request, "tom-adapter"),
    );
    return Response.json(user);
  },
  {
    cookie: guestbookSessionCookieSchema,
    response: { 200: Schema.toStandardSchemaV1(Schema.NullOr(GuestbookUserSchema)) },
    detail: {
      description: "Get the signed-in guestbook user from the server-side session",
      tags: ["guestbook"],
    },
  },
);
