import * as stylex from "@stylexjs/stylex";

export const touchArea = stylex.defineVars({
  reach: { default: "0px", "@media (pointer: coarse)": "min(0px, calc(50% - 22px))" },
  content: { default: "none", "@media (pointer: coarse)": '""' },
});
