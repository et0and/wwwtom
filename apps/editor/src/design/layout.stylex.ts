import * as stylex from "@stylexjs/stylex";

export const layoutStyles = stylex.create({
  justifySelfStart: { justifySelf: "start" },
  marginLeftAuto: { marginInlineStart: "auto" },
  fullWidth: { width: "100%" },
  flexWrap: { flexWrap: "wrap" },
  itemsCenter: { alignItems: "center" },
  justifyBetween: { justifyContent: "space-between" },
  grid: { display: "grid" },
});
