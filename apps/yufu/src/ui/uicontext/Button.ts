import type { Html } from "@effect/ui/html";
import * as stylex from "@stylexjs/stylex";
import { type Style, sx } from "./Sx.ts";
import { buttonPrimary, buttonTone } from "./button.stylex.ts";
import { color, corner, density, elevation, font, motion, space, stroke } from "./tokens.stylex.ts";
import type { Emphasis, Size, Tone } from "./variants.ts";

const styles = stylex.create({
  base: {
    display: "inline-flex",
    textDecoration: "none",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    flexShrink: 0,
    minInlineSize: { default: null, "@media (pointer: coarse)": density.control },
    borderWidth: stroke.hairline,
    borderStyle: "solid",
    borderColor: "transparent",
    borderRadius: corner.control,
    fontFamily: "inherit",
    fontWeight: 500,
    lineHeight: 1,
    whiteSpace: "nowrap",
    cursor: { default: "pointer", ":disabled": "not-allowed" },
    opacity: { default: 1, ":disabled": 0.5 },
    letterSpacing: "-0.005em",
    transitionProperty: "background-color, border-color, color, box-shadow, transform",
    transitionDuration: motion.fast,
    transitionTimingFunction: motion.easeOut,
    transform: { default: null, ":active:not(:disabled)": `scale(${motion.press})` },
    outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
    outlineOffset: 2,
  },
  sm: {
    height: {
      default: `calc(${density.control} - 4px)`,
      "@media (pointer: coarse)": density.control,
    },
    paddingInline: space.md,
    gap: space.xs,
    fontSize: font.sm,
  },
  md: { height: density.control, paddingInline: space.lg, fontSize: font.sm },
  lg: {
    height: { default: `calc(${density.control} + 8px)`, "@media (pointer: coarse)": 44 },
    paddingInline: space.xl,
    borderRadius: `calc(${corner.control} + 4px)`,
    fontSize: font.base,
  },
  iconOnly: { paddingInline: 0, aspectRatio: "1" },
  solid: {
    backgroundColor: {
      default: buttonTone.tone,
      ":hover:not(:disabled)": {
        default: null,
        "@media (hover: hover) and (pointer: fine)": `color-mix(in srgb, ${buttonTone.tone} 88%, black)`,
      },
    },
    color: buttonTone.onTone,
  },
  soft: {
    backgroundColor: {
      default: `color-mix(in srgb, ${buttonTone.tone} 14%, ${color.panel})`,
      ":hover:not(:disabled)": {
        default: null,
        "@media (hover: hover) and (pointer: fine)": `color-mix(in srgb, ${buttonTone.tone} 22%, ${color.panel})`,
      },
    },
    color: `color-mix(in srgb, ${buttonTone.toneText} 80%, ${color.fg})`,
  },
  outline: {
    backgroundColor: {
      default: "transparent",
      ":hover:not(:disabled)": {
        default: null,
        "@media (hover: hover) and (pointer: fine)": color.hover,
      },
    },
    borderColor: `color-mix(in srgb, ${buttonTone.tone} 55%, ${color.lineStrong})`,
    color: buttonTone.toneText,
  },
  neutralOutline: {
    borderColor: color.lineStrong,
    backgroundColor: {
      default: color.panel,
      ":hover:not(:disabled)": {
        default: null,
        "@media (hover: hover) and (pointer: fine)": color.hover,
      },
    },
    boxShadow: elevation.control,
  },
  ghost: {
    backgroundColor: {
      default: "transparent",
      ":hover:not(:disabled)": {
        default: null,
        "@media (hover: hover) and (pointer: fine)": color.hover,
      },
    },
    color: buttonTone.toneText,
  },
});

const neutralTone = stylex.createTheme(buttonTone, {
  tone: color.fg,
  onTone: color.panel,
  toneText: color.fg,
});
const accentTone = stylex.createTheme(buttonTone, {
  tone: color.accent,
  onTone: color.accentFg,
  toneText: color.accent,
});
const dangerTone = stylex.createTheme(buttonTone, {
  tone: color.danger,
  onTone: color.accentFg,
  toneText: color.danger,
});
const warningTone = stylex.createTheme(buttonTone, {
  tone: color.warning,
  onTone: color.accentFg,
  toneText: color.warning,
});
const successTone = stylex.createTheme(buttonTone, {
  tone: color.success,
  onTone: color.accentFg,
  toneText: color.success,
});
const infoTone = stylex.createTheme(buttonTone, {
  tone: color.info,
  onTone: color.accentFg,
  toneText: color.info,
});

const primaryTone = stylex.createTheme(buttonTone, {
  tone: buttonPrimary.tone,
  onTone: buttonPrimary.onTone,
  toneText: buttonPrimary.toneText,
});

const tones = {
  neutral: neutralTone,
  accent: accentTone,
  danger: dangerTone,
  warning: warningTone,
  success: successTone,
  info: infoTone,
  primary: primaryTone,
};

export const inkPrimary = stylex.createTheme(buttonPrimary, {
  tone: color.fg,
  onTone: color.panel,
  toneText: color.fg,
});

export interface ButtonOptions {
  readonly size?: Size;
  readonly tone?: Tone | "primary";
  readonly emphasis?: Emphasis;
  readonly iconOnly?: boolean;
  readonly type?: "button" | "submit" | "reset";
  readonly style?: Style;
}

export const buttonStyle = (options: ButtonOptions = {}): ReadonlyArray<Style> => {
  const tone = options.tone ?? "neutral";
  const emphasis = options.emphasis ?? (tone === "neutral" ? "outline" : "solid");
  return [
    styles.base,
    styles[options.size ?? "md"],
    tones[tone],
    styles[emphasis],
    emphasis === "outline" && tone === "neutral" && styles.neutralOutline,
    options.iconOnly && styles.iconOnly,
    options.style,
  ];
};

export const Button = <M>(h: Html.H<M>, options: ButtonOptions = {}) =>
  h.button.attrs({ type: options.type ?? "button", ...sx(...buttonStyle(options)) });

export const ButtonLink = <M>(
  h: Html.H<M>,
  href: string,
  options: Omit<ButtonOptions, "type"> = {},
) => h.a.attrs({ href, ...sx(...buttonStyle(options)) });
