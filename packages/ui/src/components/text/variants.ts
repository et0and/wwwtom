import * as stylex from "@stylexjs/stylex";
import { textColors } from "../../styles/tokens.stylex";
import {
  fontSizeBase,
  fontSizeLg,
  fontSizeSm,
  fontSizeXl,
  fontSizeXs,
} from "../../styles/typography.stylex";

export const textStyles = stylex.create({
  heading: {
    fontSize: fontSizeLg.fontSize,
    lineHeight: "inherit",
    fontWeight: 600,
  },
  body: { color: textColors["--text-color-tomui-default"] },
  secondary: { color: textColors["--text-color-tomui-subtle"] },
  success: { color: textColors["--text-color-tomui-link"] },
  error: { color: textColors["--text-color-tomui-danger"] },
  mono: { fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" },
  "mono-secondary": {
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    color: textColors["--text-color-tomui-subtle"],
  },

  sizeXs: { fontSize: fontSizeXs.fontSize, lineHeight: "inherit" },
  sizeSm: { fontSize: fontSizeSm.fontSize, lineHeight: "inherit" },
  sizeBase: { fontSize: fontSizeBase.fontSize, lineHeight: "inherit" },
  sizeLg: { fontSize: fontSizeLg.fontSize, lineHeight: "inherit" },
  sizeXl: { fontSize: fontSizeXl.fontSize, lineHeight: "inherit" },

  bold: { fontWeight: 500 },
  truncate: { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" },
  none: {},
});

export const TOMUI_TEXT_DEFAULT_VARIANTS = {
  variant: "body",
  size: "base",
} as const;

export type TomuiTextVariant =
  | "heading"
  | "body"
  | "secondary"
  | "success"
  | "error"
  | "mono"
  | "mono-secondary";
export type TomuiTextSize = "xs" | "sm" | "base" | "lg";

export type TextElement =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "p"
  | "span"
  | "label"
  | "dt"
  | "dd"
  | "li"
  | "figcaption"
  | "legend"
  | "pre"
  | "code"
  | "em"
  | "strong"
  | "small"
  | "abbr"
  | "time";

export const DEFAULT_ELEMENT_BY_VARIANT = {
  heading: "span",
  body: "p",
  secondary: "p",
  success: "p",
  error: "p",
  mono: "span",
  "mono-secondary": "span",
} as const satisfies Record<TomuiTextVariant, TextElement>;

export const BOLDABLE_VARIANTS: ReadonlySet<TomuiTextVariant> = new Set([
  "body",
  "secondary",
  "success",
  "error",
]);

const MONO_VARIANTS: ReadonlySet<TomuiTextVariant> = new Set(["mono", "mono-secondary"]);

export function resolveTextSizeStyle(
  variant: TomuiTextVariant,
  size: TomuiTextSize,
): stylex.StyleXStyles {
  if (variant === "heading") {
    return size === "lg" ? textStyles.sizeXl : textStyles.none;
  }

  if (MONO_VARIANTS.has(variant)) {
    return size === "lg" ? textStyles.sizeBase : textStyles.sizeSm;
  }

  if (size === "xs") return textStyles.sizeXs;
  if (size === "sm") return textStyles.sizeSm;
  if (size === "lg") return textStyles.sizeLg;
  return textStyles.sizeBase;
}
