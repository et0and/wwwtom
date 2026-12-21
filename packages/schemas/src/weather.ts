import { Schema, SchemaGetter } from "effect";

export const WeatherTextSchema = Schema.String.pipe(
  Schema.decodeTo(Schema.String, {
    decode: SchemaGetter.transform((value: string) =>
      value
        .replace(/\s*°\s*([CF])/g, "$1")
        .replace(/[^\x20-\x7E]/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    ),
    encode: SchemaGetter.transform((value: string) => value),
  }),
);

export const WeatherReadingSchema = Schema.Struct({
  condition: WeatherTextSchema,
  temperature: WeatherTextSchema,
}).pipe(
  Schema.check(
    Schema.makeFilter((reading) =>
      reading.condition !== "" || reading.temperature !== "" ? true : "weather reading is empty",
    ),
  ),
);
export type WeatherReading = typeof WeatherReadingSchema.Type;

export const WeatherSchema = Schema.Struct({
  location: Schema.String,
  condition: WeatherTextSchema,
  temperature: WeatherTextSchema,
  observedAt: Schema.String,
});
export type Weather = typeof WeatherSchema.Type;
