import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles, Theme, VarGroup } from "@stylexjs/stylex";

/**
 * What `sx` takes: styles, themes and dynamic styles, `false`, `null` or `undefined`, and lists of
 * them, nested. `cond && styles.x` needs `cond` to be a boolean: `""` or `0` would leak through.
 */
export type Style =
  | StyleInput
  | StyleXStyles
  | Theme<VarGroup<Record<never, never>>>
  | ReadonlyArray<Style>;

type StyleInput = Parameters<typeof stylex.attrs>[number];

export type SxAttrs = { readonly class: string | undefined; readonly style: string | undefined };

/** The custom property behind a StyleX var, for a mount that writes it: `var(--x1a2b)` → `--x1a2b`. */
export const varName = (variable: string) => /var\((--[^,)\s]+)/u.exec(variable)?.[1] ?? variable;

/** Apply StyleX styles and themes to Effect UI's HTML builder. Later styles take precedence. */
export const sx = (...styles: ReadonlyArray<Style>): SxAttrs => {
  // every Style is a StyleInput at run time; the types differ only in how themes are written
  const { class: className, style } = stylex.attrs(...(styles as ReadonlyArray<StyleInput>));
  return { class: className, style };
};

/**
 * A status region stays in the page while it has nothing to say, so a screen reader hears its first
 * message too. Put this first in its `sx`: empty, the region takes no room and leaves no gap.
 *
 *   h.p.attrs({ role: "status", ...sx(liveRegion.quiet, styles.saved) }).children(saved ? t(h, "form.saved") : null)
 */
export const liveRegion = stylex.create({
  quiet: {
    position: { default: null, ":empty": "absolute" },
    clipPath: { default: null, ":empty": "inset(50%)" },
  },
});
