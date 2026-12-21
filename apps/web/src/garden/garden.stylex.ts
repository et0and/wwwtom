import * as stylex from "@stylexjs/stylex";

export const gardenVars = stylex.defineVars({
  accent: {
    default: "#cc0081",
    "@media (prefers-color-scheme: dark)": "#ff4da6",
  },
});
