import { Schema } from "effect";
import type { StandardSchemaV1 } from "@standard-schema/spec";

type JsonSchemaGetters = {
  readonly jsonSchema: {
    readonly input: () => unknown;
    readonly output: () => unknown;
  };
};

/**
 * Standard Schema plus JSON Schema, plus the output type Elysia reads from
 * `~standard.types`. Without the type Elysia infers every body as `unknown`,
 * even though it validated the value against this schema.
 */
type OpenApiSchema<S extends Schema.ConstraintDecoder<unknown>> = StandardSchemaV1<
  unknown,
  S["Type"]
> & {
  readonly "~standard": StandardSchemaV1<unknown, S["Type"]>["~standard"] & JsonSchemaGetters;
};

/**
 * Wrap an Effect schema as a standard schema that also exposes JSON Schema,
 * so @elysiajs/openapi can render parameters, responses, and components.
 * Without the jsonSchema getters the plugin silently skips the schema.
 */
export const toOpenApiSchema = <const S extends Schema.ConstraintDecoder<unknown>>(
  schema: S,
): OpenApiSchema<S> => {
  const jsonSchema = () => Schema.toJsonSchemaDocument(schema).schema;
  const standard = Schema.toStandardSchemaV1(schema);
  return {
    ...standard,
    "~standard": {
      ...standard["~standard"],
      // Type-only: Elysia's `StandardSchemaV1Like` reads these to infer the
      // handler input. The runtime values are never read.
      types: {
        input: undefined,
        output: undefined as never,
      },
      jsonSchema: { input: jsonSchema, output: jsonSchema },
    },
  };
};
