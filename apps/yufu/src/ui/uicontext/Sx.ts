import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles, Theme, VarGroup } from "@stylexjs/stylex";

export type Style =
  | StyleInput
  | StyleXStyles
  | Theme<VarGroup<Record<never, never>>>
  | ReadonlyArray<Style>;

type StyleInput = Parameters<typeof stylex.attrs>[number];

export type SxAttrs = { readonly class: string | undefined; readonly style: string | undefined };

export const varName = (variable: string) => /var\((--[^,)\s]+)/u.exec(variable)?.[1] ?? variable;

export const sx = (...styles: ReadonlyArray<Style>): SxAttrs => {
  const { class: className, style } = stylex.attrs(...(styles as ReadonlyArray<StyleInput>));
  return { class: className, style };
};

export const liveRegion = stylex.create({
  quiet: {
    position: { default: null, ":empty": "absolute" },
    clipPath: { default: null, ":empty": "inset(50%)" },
  },
});
