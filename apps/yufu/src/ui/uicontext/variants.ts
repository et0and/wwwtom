import { Schema } from "effect";
import { color } from "./tokens.stylex.ts";

// One variant vocabulary for every component: the same names and values everywhere.

/** How big: control height, padding and type step. */
export const Size = Schema.Literals(["sm", "md", "lg"]);
export type Size = typeof Size.Type;

/** What it means: the color role it takes. */
export const Tone = Schema.Literals(["neutral", "accent", "danger", "warning", "success", "info"]);
export type Tone = typeof Tone.Type;

/** How loud: filled, tinted, outlined, or bare. */
export const Emphasis = Schema.Literals(["solid", "soft", "outline", "ghost"]);
export type Emphasis = typeof Emphasis.Type;

/** The color token for each tone. */
export const toneColor: Record<Tone, string> = {
  neutral: color.muted,
  accent: color.accent,
  danger: color.danger,
  warning: color.warning,
  success: color.success,
  info: color.info,
};
