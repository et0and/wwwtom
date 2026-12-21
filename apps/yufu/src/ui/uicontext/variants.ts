import { Schema } from "effect";
import { color } from "./tokens.stylex.ts";

export const Size = Schema.Literals(["sm", "md", "lg"]);
export type Size = typeof Size.Type;

export const Tone = Schema.Literals(["neutral", "accent", "danger", "warning", "success", "info"]);
export type Tone = typeof Tone.Type;

export const Emphasis = Schema.Literals(["solid", "soft", "outline", "ghost"]);
export type Emphasis = typeof Emphasis.Type;

export const toneColor: Record<Tone, string> = {
  neutral: color.muted,
  accent: color.accent,
  danger: color.danger,
  warning: color.warning,
  success: color.success,
  info: color.info,
};
