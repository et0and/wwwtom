import { Schema } from "effect";
import { ArenaBlockId, ArenaImageSchema } from "./arena-content";

export const ARENA_FRAME_WIDTH = 240;
export const ARENA_FRAME_HEIGHT = 135;
export const ARENA_FRAME_FORMAT = "rgb565be";

export const ArenaFrameBlockSchema = Schema.Struct({
  id: ArenaBlockId,
  title: Schema.NullOr(Schema.String),
  imageUrl: Schema.String,
});
export type ArenaFrameBlock = typeof ArenaFrameBlockSchema.Type;

export const ArenaFrameSchema = Schema.Struct({
  channel: Schema.String,
  page: Schema.Finite,
  hasMore: Schema.Boolean,
  width: Schema.Literal(ARENA_FRAME_WIDTH),
  height: Schema.Literal(ARENA_FRAME_HEIGHT),
  format: Schema.Literal(ARENA_FRAME_FORMAT),
  blocks: Schema.Array(ArenaFrameBlockSchema),
});
export type ArenaFrame = typeof ArenaFrameSchema.Type;

export const ArenaFrameImageSourceSchema = Schema.Struct({
  image: Schema.optional(Schema.NullOr(ArenaImageSchema)),
});
export type ArenaFrameImageSource = typeof ArenaFrameImageSourceSchema.Type;
