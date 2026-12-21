import { Schema } from "effect";
import { GavinMoodSchema } from "./gavin";

export const FrameModeSchema = Schema.Literals(["deck", "clock", "gavin", "off"]);
export type FrameMode = typeof FrameModeSchema.Type;

const FrameChannelSchema = Schema.NullOr(Schema.NonEmptyString);

const frameStateFields = {
  channel: FrameChannelSchema,
  updatedAt: Schema.String,
};

export const GavinFrameStateSchema = Schema.Struct({
  ...frameStateFields,
  mode: Schema.Literal("gavin"),
  gavinMood: GavinMoodSchema,
});
export type GavinFrameState = typeof GavinFrameStateSchema.Type;

export const FrameStateSchema = Schema.Union([
  GavinFrameStateSchema,
  Schema.Struct({
    ...frameStateFields,
    mode: Schema.Literals(["deck", "clock", "off"]),
  }),
]);
export type FrameState = typeof FrameStateSchema.Type;

export const FrameStateUpdateSchema = Schema.Struct({
  mode: FrameModeSchema,
  channel: FrameChannelSchema,
});
export type FrameStateUpdate = typeof FrameStateUpdateSchema.Type;

export const defaultFrameState = (updatedAt: string): FrameState => ({
  mode: "deck",
  channel: null,
  updatedAt,
});
