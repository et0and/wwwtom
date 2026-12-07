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
    maxWidth: 560,
    marginInline: 0,
    padding: {
      default: "40px 48px 96px",
      "@media (max-width: 600px)": "32px 24px 64px",
    },
  },
  section: {
    marginTop: {
      default: 56,
      ":first-child": 0,
    },
  },
  heading: {
    margin: "0 0 16px",
    fontSize: 13,
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    "::before": {
      content: "'# '",
      opacity: 0.4,
    },
  },
  subheading: {
    margin: "24px 0 6px",
    fontSize: 13,
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    "::before": {
      content: "'## '",
      opacity: 0.4,
    },
  },
  body: {
    margin: "0 0 14px",
    maxWidth: "60ch",
  },
  footer: {
    marginTop: 72,
    display: "flex",
    flexDirection: "column",
    gap: 16,
  },
  rule: {
    margin: 0,
    border: "none",
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: color.lineStrong,
    opacity: 0.6,
  },
  colophon: {
    margin: 0,
    color: color.muted,
    fontSize: 12,
    letterSpacing: "0.04em",
  },
  year: {
    margin: 0,
    color: color.muted,
    fontSize: 11,
    letterSpacing: "0.16em",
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
