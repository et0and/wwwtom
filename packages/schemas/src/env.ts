import { Option, Schema, SchemaGetter } from "effect";

export const CommaSeparated = Schema.String.pipe(
  Schema.decodeTo(Schema.Array(Schema.String), {
    decode: SchemaGetter.transform((value: string) =>
      value
        .split(",")
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0),
    ),
    encode: SchemaGetter.transform((entries: readonly string[]) => entries.join(",")),
  }),
);

export const parseCommaSeparated = (value: string | undefined): readonly string[] =>
  Option.getOrElse(Schema.decodeOption(CommaSeparated)(value ?? ""), () => []);

export const PortNumber = Schema.Trim.pipe(
  Schema.check(Schema.isMinLength(1)),
  Schema.decodeTo(Schema.Finite, {
    decode: SchemaGetter.transform(Number),
    encode: SchemaGetter.transform(String),
  }),
  Schema.check(Schema.isBetween({ minimum: 1, maximum: 65535 })),
);

export const TenantTag = Schema.Literals(["tom", "sophie"]);
export type TenantTag = typeof TenantTag.Type;

export const TENANT_PREFIXES = {
  tom: "TOM_",
  sophie: "SOPHIE_",
} as const satisfies Record<TenantTag, string>;

export type TenantPrefix = (typeof TENANT_PREFIXES)[TenantTag];

export const tenantTagFrom = (value: string | undefined): TenantTag | undefined =>
  Option.getOrUndefined(Schema.decodeUnknownOption(TenantTag)(value));

export const tenantPrefixFor = (value: string | undefined): TenantPrefix | undefined =>
  Option.match(Option.fromNullishOr(tenantTagFrom(value)), {
    onNone: () => undefined,
    onSome: (tag) => TENANT_PREFIXES[tag],
  });
