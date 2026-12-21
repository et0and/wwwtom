import { Schema } from "effect";

const numberFormats = new Map<string, Intl.NumberFormat>();
const pluralRules = new Map<string, Intl.PluralRules>();
const listFormats = new Map<string, Intl.ListFormat>();
const english = new Intl.PluralRules("en");

const cached = <F>(cache: Map<string, F>, key: string, make: () => F): F => {
  let format = cache.get(key);
  if (format === undefined) {
    format = make();
    cache.set(key, format);
  }
  return format;
};

export const formatNumber = (
  n: number,
  locale?: string,
  options?: Intl.NumberFormatOptions,
): string => {
  if (!Number.isFinite(n)) return "—";
  const key = `${locale ?? ""}|${options === undefined ? "" : JSON.stringify(options)}`;
  return cached(numberFormats, key, () => new Intl.NumberFormat(locale, options)).format(n);
};

export const formatMoney = (
  n: number,
  currency = "USD",
  options: Intl.NumberFormatOptions = {},
  locale?: string,
): string => formatNumber(n, locale, { style: "currency", currency, ...options });

export const formatPercent = (
  fraction: number,
  digits = 0,
  options: Intl.NumberFormatOptions = {},
  locale?: string,
): string =>
  formatNumber(fraction, locale, { style: "percent", maximumFractionDigits: digits, ...options });

export const pluralOf = (n: number, locale?: string): Intl.LDMLPluralRule =>
  cached(pluralRules, locale ?? "", () => new Intl.PluralRules(locale)).select(n);

export const formatList = (
  items: ReadonlyArray<string>,
  locale?: string,
  type: "conjunction" | "disjunction" = "conjunction",
): string =>
  cached(
    listFormats,
    `${locale ?? ""}|${type}`,
    () => new Intl.ListFormat(locale, { type }),
  ).format(items);

export const formatCount = (n: number, one: string, other = `${one}s`, locale?: string): string =>
  `${formatNumber(n, locale)} ${english.select(n) === "one" ? one : other}`;

const SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv", "v", "phd", "md", "esq"]);
const graphemes =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : undefined;

const firstGrapheme = (word: string) => {
  if (graphemes === undefined) return Array.from(word)[0] ?? "";
  for (const { segment } of graphemes.segment(word)) return segment;
  return "";
};

export const initials = (name: string): string => {
  const words = name
    .trim()
    .split(/\s+/u)
    .filter((w) => w !== "" && !SUFFIXES.has(w.toLowerCase().replaceAll(/[.,]/gu, "")));
  const lettered = words.filter((w) => /^\p{L}/u.test(firstGrapheme(w)));
  const picked =
    lettered.length === 0
      ? words.slice(0, 1)
      : lettered.length === 1
        ? lettered
        : [lettered[0]!, lettered.at(-1)!];
  return picked.map((w) => firstGrapheme(w).toLocaleUpperCase()).join("");
};

export const middleTruncate = (text: string, max: number): string => {
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  const dot = text.lastIndexOf(".");
  const extension = dot > 0 && text.length - dot <= 8 ? Array.from(text.slice(dot)).length : 0;
  const tail = Math.max(extension + 4, Math.floor((max - 1) / 3));
  const head = Math.max(1, max - 1 - tail);
  return `${chars.slice(0, head).join("").trimEnd()}…${chars
    .slice(chars.length - tail)
    .join("")
    .trimStart()}`;
};

export const Amount = Schema.Union([
  Schema.Struct({ value: Schema.Number, unit: Schema.String }),
  Schema.Struct({ value: Schema.Number, currency: Schema.String }),
]);
export type Amount = typeof Amount.Type;

export const formatAmount = (amount: Amount, locale?: string) =>
  "currency" in amount
    ? formatMoney(amount.value, amount.currency, { maximumFractionDigits: 4 }, locale)
    : `${formatNumber(amount.value, locale)} ${amount.unit}`;
