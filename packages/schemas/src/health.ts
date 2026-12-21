import { Schema } from "effect";

export const healthResponseSchema = Schema.Struct({
  status: Schema.Literal("healthy"),
  timestamp: Schema.Finite,
});
