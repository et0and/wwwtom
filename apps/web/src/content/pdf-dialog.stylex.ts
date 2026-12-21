import * as stylex from "@stylexjs/stylex";

export const pdfDialogStyles = stylex.create({
  panel: { display: "flex", flexDirection: "column" },

  title: { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" },
  close: {
    cursor: "pointer",
    borderWidth: 0,
    backgroundColor: "transparent",
    padding: 0,
  },
});
