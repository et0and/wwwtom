import { Schema } from "effect";
import type { StandardSchemaV1 } from "@standard-schema/spec";

type JsonSchemaGetters = {
  readonly jsonSchema: {
    readonly input: () => unknown;
    readonly output: () => unknown;
  };
};

type OpenApiSchema<S extends Schema.ConstraintDecoder<unknown>> = StandardSchemaV1<
  unknown,
  S["Type"]
> & {
  readonly "~standard": StandardSchemaV1<unknown, S["Type"]>["~standard"] & JsonSchemaGetters;
};

export const toOpenApiSchema = <const S extends Schema.ConstraintDecoder<unknown>>(
  schema: S,
): OpenApiSchema<S> => {
  const jsonSchema = () => Schema.toJsonSchemaDocument(schema).schema;
  const standard = Schema.toStandardSchemaV1(schema);
  return {
    ...standard,
    "~standard": {
      ...standard["~standard"],
      types: {
        input: undefined,
        output: undefined as never,
      },
      jsonSchema: { input: jsonSchema, output: jsonSchema },
    },
  };
};
