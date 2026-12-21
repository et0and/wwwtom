import * as stylex from "@stylexjs/stylex";
import { color } from "./tokens.stylex.ts";

export const buttonTone = stylex.defineVars({
  tone: color.fg,
  onTone: color.panel,
  toneText: color.fg,
});

export const buttonPrimary = stylex.defineVars({
  tone: color.accent,
  onTone: color.accentFg,
  toneText: color.accent,
});
