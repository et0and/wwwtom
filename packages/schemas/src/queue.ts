import { Schema } from "effect";
import { BookmarkId } from "./bookmarks";

/**
 * Messages that can be enqueued on the tom work queue. Two producers: the
 * guestbook sign route enqueues an alert after the entry is stored, and the
 * bookmark resolve redirect enqueues an open to be counted.
 *
 * This schema is the contract at both boundaries: producers send the encoded
 * form to the queue service, and the consumer parses the incoming `unknown`
 * body with it.
 */
export const GuestbookSignMessage = Schema.Struct({
  kind: Schema.Literal("guestbook-sign"),
  entryId: Schema.Finite,
  fediverseUsername: Schema.String,
  displayName: Schema.String,
  message: Schema.String,
});
export type GuestbookSignMessage = typeof GuestbookSignMessage.Type;

export const BookmarkOpenMessage = Schema.Struct({
  kind: Schema.Literal("bookmark-open"),
  id: BookmarkId,
});
export type BookmarkOpenMessage = typeof BookmarkOpenMessage.Type;

export const TomWorkMessage = Schema.Union([GuestbookSignMessage, BookmarkOpenMessage]);
export type TomWorkMessage = typeof TomWorkMessage.Type;

/**
 * The wire form: plain JSON. Producers send this; consumers decode the body
 * with `TomWorkMessage` to get the typed form.
 */
export type TomWorkMessageEncoded = Schema.Codec.Encoded<typeof TomWorkMessage>;
