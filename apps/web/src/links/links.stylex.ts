import * as stylex from "@stylexjs/stylex";
import { colors } from "@tom/ui/colors.stylex";

const STACK = "@media (max-width: 640px)";

/** Layout for the bookmark manager. Content sits inside PageLayout's 750px
 * main, so 686px is the text column it already renders at. */
export const styles = stylex.create({
  manager: {
    display: "flex",
    maxWidth: "686px",
    flexDirection: "column",
    gap: "1.5rem",
  },
  stack: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  sessionRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "1rem",
  },
  header: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "0.75rem",
  },
  headerCount: {
    display: "flex",
    alignItems: "baseline",
    gap: "0.5rem",
  },
  controls: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.75rem",
  },
  control: {
    display: "flex",
    minWidth: "8rem",
    flex: { default: "1 1 8rem", [STACK]: "1 1 100%" },
  },
  archivedControl: {
    display: "flex",
    alignItems: "center",
    flex: { default: "0 0 auto", [STACK]: "1 1 100%" },
  },
  list: {
    display: "flex",
    flexDirection: "column",
  },
  row: {
    display: "flex",
    flexDirection: { default: "row", [STACK]: "column" },
    alignItems: "flex-start",
    gap: { default: "1rem", [STACK]: "0.5rem" },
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
  rowTags: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.25rem",
    paddingTop: "0.25rem",
  },
  rowMeta: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: "0.75rem",
  },
  rowActions: {
    display: "flex",
    flexShrink: 0,
    flexWrap: "wrap",
    gap: "0.5rem",
    width: { default: "auto", [STACK]: "100%" },
  },
  dialog: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
    paddingInline: "1.25rem",
    paddingBlock: "1rem",
  },
  dialogActions: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: "0.5rem",
  },
  field: {
    display: "flex",
    width: "100%",
    flexDirection: "column",
    gap: "0.375rem",
  },
  textarea: {
    width: "100%",
    minHeight: "5rem",
    paddingBlock: "0.5rem",
    paddingInline: "0.75rem",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors["--color-tomui-line"],
    borderRadius: "0.5rem",
    backgroundColor: colors["--color-tomui-control"],
    color: "inherit",
    fontFamily: "inherit",
    fontSize: "0.875rem",
    lineHeight: 1.5,
    resize: "vertical",
  },
  previewRow: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "0.5rem",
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
