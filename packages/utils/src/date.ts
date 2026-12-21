import { DateTime, Option, Schema } from "effect";

const DISPLAY_TIME_ZONE = "Pacific/Auckland";

const dayFormatter = new Intl.DateTimeFormat("en-NZ", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: DISPLAY_TIME_ZONE,
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-NZ", {
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: DISPLAY_TIME_ZONE,
});

const WireTimestamp = Schema.DateTimeUtcFromString;

const format = (formatter: Intl.DateTimeFormat, value: string | null): string => {
  const decoded = Option.getOrUndefined(Schema.decodeUnknownOption(WireTimestamp)(value));
  return decoded === undefined ? "" : DateTime.formatIntl(decoded, formatter);
};

export const formatDate = (value: string | null): string => format(dayFormatter, value);

export const formatDateTime = (value: string | null): string => format(dateTimeFormatter, value);
