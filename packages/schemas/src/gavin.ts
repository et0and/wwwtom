import { Schema } from "effect";

export const GavinMoodSchema = Schema.Literals([
  "idle",
  "listening",
  "thinking",
  "speaking",
  "happy",
  "sleepy",
  "surprised",
]);
export type GavinMood = typeof GavinMoodSchema.Type;

const TRANSIENT_GAVIN_MOODS: ReadonlySet<GavinMood> = new Set([
  "listening",
  "thinking",
  "speaking",
]);

export const settledGavinMood = (mood: GavinMood): GavinMood =>
  TRANSIENT_GAVIN_MOODS.has(mood) ? "idle" : mood;

export const GavinRequestSchema = Schema.Struct({
  transcript: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(2000)),
});
export type GavinRequest = typeof GavinRequestSchema.Type;

export const GavinReplySchema = Schema.Struct({
  reply: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(1000)),
  mood: GavinMoodSchema,
});
export type GavinReply = typeof GavinReplySchema.Type;

export const GavinMoodUpdateSchema = Schema.Struct({ mood: GavinMoodSchema });

export const OpenCodeResponseItemSchema = Schema.Struct({
  type: Schema.optional(Schema.String),
  content: Schema.optional(
    Schema.Array(
      Schema.Struct({
        type: Schema.optional(Schema.String),
        text: Schema.optional(Schema.String),
      }),
    ),
  ),
});

export const OpenCodeResponsesSchema = Schema.Struct({
  output_text: Schema.optional(Schema.String),
  output: Schema.Array(OpenCodeResponseItemSchema),
});
