import * as stylex from "@stylexjs/stylex";
import { colors } from "@tom/ui/colors.stylex";

const STACK = "@media (max-width: 640px)";

/** Layout for the public bookmark library. Content sits inside PageLayout's
 * 750px main, so 686px is the text column it already renders at. */
export const styles = stylex.create({
  library: {
    display: "flex",
    maxWidth: "686px",
    flexDirection: "column",
    gap: "1.5rem",
  },
  controls: {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  search: { width: "100%" },
  tagRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.375rem",
  },
  list: {
    display: "flex",
    flexDirection: "column",
  },
  row: {
    display: "flex",
    flexDirection: { default: "row", [STACK]: "column" },
    alignItems: "flex-start",
    gap: { default: "1rem", [STACK]: "0.25rem" },
    paddingBlock: "1rem",
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: colors["--color-tomui-line"],
  },
  rowBody: {
    display: "flex",
    minWidth: 0,
    flex: "1 1 0%",
    flexDirection: "column",
    gap: "0.25rem",
  },
  rowHeader: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: "0.5rem",
  },
  rowDate: {
    flexShrink: 0,
    textAlign: { default: "right", [STACK]: "left" },
  },
  rowTags: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.25rem",
    paddingTop: "0.25rem",
  },
  empty: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: "0.5rem",
    paddingBlock: "1rem",
  },
  truncated: { paddingTop: "0.5rem" },
});
