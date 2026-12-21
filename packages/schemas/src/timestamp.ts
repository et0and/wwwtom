import { Schema } from "effect";

export const Timestamp = Schema.DateTimeUtcFromString;
export type Timestamp = typeof Timestamp.Type;

export const NullableTimestamp = Schema.NullOr(Timestamp);
