import * as stylex from "@stylexjs/stylex";

import { color, family, space, stroke } from "./ui/uicontext/tokens.stylex";

const blink = stylex.keyframes({
  "0%, 50%": { opacity: 1 },
  "51%, 100%": { opacity: 0 },
});

export const styles = stylex.create({
  shell: {
    backgroundColor: color.app,
    color: color.fg,
    fontFamily: family.mono,
    fontSize: 14,
    lineHeight: "24px",
    minHeight: "100dvh",
    boxSizing: "border-box",
    WebkitFontSmoothing: "antialiased",
    MozOsxFontSmoothing: "grayscale",
  },
  siteHeader: {
    boxSizing: "border-box",
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.lg,
    maxWidth: 1120,
    marginInline: "auto",
    padding: {
      default: "22px 48px",
      "@media (max-width: 600px)": "18px 20px",
    },
    borderBottomWidth: stroke.hairline,
    borderBottomStyle: "solid",
    borderBottomColor: color.line,
  },
  siteHeaderWide: {
    maxWidth: 1440,
  },
  wordmark: {
    margin: 0,
    fontSize: 14,
    fontWeight: 400,
    lineHeight: "24px",
    letterSpacing: "0.08em",
  },
  wordmarkLink: {
    color: "inherit",
    textDecoration: "none",
    ":hover": {
      color: color.fg,
    },
  },
  cursor: {
    animationName: blink,
    animationDuration: "1s",
    animationIterationCount: "infinite",
  },
  nav: {
    display: "flex",
    alignItems: "center",
    gap: space.xl,
  },
  navLink: {
    color: color.muted,
    textDecoration: "none",
    fontFamily: family.mono,
    fontSize: 12,
    letterSpacing: "0.04em",
    paddingBlock: 4,
    borderBottomWidth: stroke.hairline,
    borderBottomStyle: "solid",
    borderBottomColor: "transparent",
    ":hover": {
      color: color.fg,
    },
  },
  navLinkCurrent: {
    color: color.fg,
    borderBottomColor: color.fg,
  },
  main: {
    maxWidth: 1120,
    marginInline: "auto",
  },
  mainWide: {
    maxWidth: 1440,
  },
  home: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    minBlockSize: "calc(100dvh - 69px)",
    padding: {
      default: "0 48px",
      "@media (max-width: 600px)": "0 20px",
    },
  },
  quote: {
    margin: 0,
    color: "light-dark(#000000, #fafafa)",
    fontFamily:
      '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif',
    fontWeight: 900,
    lineHeight: 0.94,
    letterSpacing: "-0.04em",
    fontFeatureSettings: '"palt" 1',
    whiteSpace: "pre-line",
    textWrap: "balance",
  },
  quoteFour: {
    fontSize: "clamp(88px, 18vw, 240px)",
  },
  quoteShort: {
    fontSize: "clamp(62px, 13vw, 170px)",
  },
  quoteMedium: {
    fontSize: "clamp(52px, 9.5vw, 124px)",
  },
  body: {
    margin: "0 0 14px",
    maxWidth: "60ch",
  },
  colophon: {
    margin: 0,
    color: color.muted,
    fontSize: 12,
    letterSpacing: "0.04em",
  },
  notFound: {
    boxSizing: "border-box",
    maxWidth: 560,
    marginInline: 0,
    padding: {
      default: "56px 48px 96px",
      "@media (max-width: 600px)": "40px 24px 64px",
    },
  },
  notFoundTitle: {
    margin: "0 0 16px",
    fontSize: 20,
    fontWeight: 700,
    letterSpacing: "0.02em",
  },
  backLink: {
    color: color.fg,
    textDecoration: "underline",
    textUnderlineOffset: 4,
    ":hover": {
      color: color.muted,
    },
  },
});
