import * as stylex from "@stylexjs/stylex";

export const layoutStyles = stylex.create({
  mt2: { marginTop: "0.5rem" },
  mt1: { marginTop: "0.25rem" },
  mb1: { marginBottom: "0.25rem" },
  mb2: { marginBottom: "0.5rem" },
  mb3: { marginBottom: "0.75rem" },
  mb4: { marginBottom: "1rem" },
  block: { display: "block" },
  text2xl: { fontSize: "1.5rem", lineHeight: "2rem" },
  itemHeight: (height: string) => ({ height }),
  srOnly: {
    position: "absolute",
    width: "1px",
    height: "1px",
    padding: 0,
    margin: "-1px",
    overflow: "hidden",
    clip: "rect(0, 0, 0, 0)",
    whiteSpace: "nowrap",
    borderWidth: 0,
  },
  noUnderlineHover: {
    textDecorationLine: "none",
    ":hover": { textDecorationLine: "underline" },
  },
  flexOne: { flex: "1 1 0%" },
  minHeightScreen: { minHeight: "100vh" },
  heightScreen: { height: "100vh" },
});

export const bannerTitleStyles = stylex.create({
  bannerTitle: {
    fontSize: "0.875rem",
    fontWeight: 600,
    letterSpacing: "-0.05em",
    backgroundColor: {
      default: "rgb(230, 216, 226)",
      "@media (prefers-color-scheme: dark)": "rgb(75, 60, 70)",
    },
    padding: "0.25rem 0.5rem",
    flexShrink: 0,
  },
  guestbookMessage: {
    color: {
      default: "#374151",
      "@media (prefers-color-scheme: dark)": "#d1d5db",
    },
  },
  notFound: { textAlign: "center", margin: "0 auto", padding: "1rem" },
});
