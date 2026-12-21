import { Schema } from "effect";

export const OgTemplateSchema = Schema.Literals(["default", "minimal", "sophie"]);
export type OgTemplate = typeof OgTemplateSchema.Type;

export const OgImageQueryParamsSchema = Schema.Struct({
  title: Schema.optional(Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(100))),
  summary: Schema.optional(Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(200))),
  date: Schema.optional(Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(30))),
  template: Schema.optional(OgTemplateSchema),
});

export const commaTolerantString = (maxLength: number) =>
  Schema.Union([
    Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(maxLength)),
    Schema.Array(Schema.String.pipe(Schema.check(Schema.isMaxLength(300)))).pipe(
      Schema.check(Schema.isMaxLength(10)),
    ),
  ]);

export const joinCommaList = (
  value: string | ReadonlyArray<string> | undefined,
): string | undefined => {
  if (value === undefined) return undefined;
  if (Schema.is(Schema.String)(value)) return value;
  return value.join(",");
};
