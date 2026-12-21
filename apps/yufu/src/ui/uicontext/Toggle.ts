import type { Html } from "@effect/ui/html";
import * as stylex from "@stylexjs/stylex";
import { type ButtonOptions, buttonStyle } from "./Button.ts";
import { sx } from "./Sx.ts";
import { color } from "./tokens.stylex.ts";

const styles = stylex.create({
  pressed: { backgroundColor: color.selected, color: color.fg },
});

export interface ToggleOptions extends Omit<ButtonOptions, "type"> {
  readonly pressed: boolean;
}

export const Toggle = <M>(h: Html.H<M>, options: ToggleOptions) =>
  h.button.attrs({
    type: "button",
    "aria-pressed": options.pressed ? "true" : "false",
    ...sx(...buttonStyle({ emphasis: "ghost", ...options }), options.pressed && styles.pressed),
  });
