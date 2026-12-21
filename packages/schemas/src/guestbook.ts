import { Schema } from "effect";

export const GuestbookUserSchema = Schema.Struct({
  username: Schema.String,
  instance: Schema.String,
  display_name: Schema.String,
  avatar_url: Schema.String,
});
export type GuestbookUser = Schema.Schema.Type<typeof GuestbookUserSchema>;

export const GuestbookEntrySchema = Schema.Struct({
  id: Schema.Finite,
  fediverse_username: Schema.String,
  fediverse_instance: Schema.String,
  display_name: Schema.NullOr(Schema.String),
  avatar_url: Schema.NullOr(Schema.String),
  message: Schema.String,
  created_at: Schema.String,
  updated_at: Schema.String,
});
export type GuestbookEntry = Schema.Schema.Type<typeof GuestbookEntrySchema>;
