import { Array as Arr, Cause, Formatter, Option, Predicate, Schema, String as Str } from "effect";

const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

/** Render an unknown nested cause for logs and serialized persistence errors. */
export const describeCause = (cause: unknown): string | undefined => {
  if (cause == null) return undefined;
  if (cause instanceof Error) return cause.stack ?? cause.message;
  if (Predicate.isString(cause)) return cause;
  return encodeJson(cause).pipe(Option.getOrElse(() => Formatter.format(cause)));
};

const MAX_CAUSE_CHARS = 500;

const cap = (message: string): string =>
  message.length <= MAX_CAUSE_CHARS
    ? message
    : `${Str.slice(0, MAX_CAUSE_CHARS)(message)}…[truncated]`;

export const summarizeCause = (cause: Cause.Cause<unknown>): string => {
  const errors = Cause.prettyErrors(cause);
  if (errors.length === 0) return "empty cause";
  return cap(
    Arr.join(
      Arr.map(errors, (error) => `${error.name}: ${error.message}`),
      "; ",
    ),
  );
};