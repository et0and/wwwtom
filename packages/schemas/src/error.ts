import { Schema } from "effect";

const ProblemErrorSchema = Schema.Struct({
  detail: Schema.String,
  pointer: Schema.optional(Schema.String),
});

const ProblemDetailsSchema = Schema.Struct({
  type: Schema.String,
  status: Schema.Finite,
  title: Schema.String,
  detail: Schema.optional(Schema.String),
  instance: Schema.optional(Schema.String),
  errors: Schema.optional(Schema.Array(ProblemErrorSchema)),
});

export const problemDetailsSchema = ProblemDetailsSchema;

export type ProblemDetails = Schema.Schema.Type<typeof ProblemDetailsSchema>;
