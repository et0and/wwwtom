import { Schema } from "effect";

export const TomWorkMessage = Schema.Struct({
  kind: Schema.Literal("guestbook-sign"),
  entryId: Schema.Finite,
  fediverseUsername: Schema.String,
  displayName: Schema.String,
  message: Schema.String,
});

export type TomWorkMessage = Schema.Schema.Type<typeof TomWorkMessage>;

export type TomWorkMessageEncoded = Schema.Codec.Encoded<typeof TomWorkMessage>;
