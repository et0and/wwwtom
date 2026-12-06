import * as stylex from "@stylexjs/stylex";

const DARK = "@media (prefers-color-scheme: dark)";

const muted = { default: "#6f6f74", [DARK]: "#9b9b9f" };

const blink = stylex.keyframes({
  "0%, 50%": { opacity: 1 },
  "51%, 100%": { opacity: 0 },
});

export const styles = stylex.create({
  root: {
    color: { default: "#0e0e0f", [DARK]: "#e8e8e8" },
    fontFamily:
      "'BerkeleyMono', ui-monospace, 'SF Mono', 'SFMono-Regular', Menlo, Monaco, 'Cascadia Mono', Consolas, 'Liberation Mono', monospace",
    fontSize: 14,
    lineHeight: "24px",
    minHeight: "100dvh",
    boxSizing: "border-box",
    maxWidth: 560,
    padding: {
      default: "72px 48px 96px",
      "@media (max-width: 600px)": "40px 24px 64px",
    },
    WebkitFontSmoothing: "antialiased",
    MozOsxFontSmoothing: "grayscale",
  },
  header: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  wordmark: {
    margin: 0,
    fontSize: 14,
    fontWeight: 400,
    lineHeight: "24px",
    letterSpacing: "0.08em",
  },
  tagline: {
    margin: 0,
    color: muted,
    fontSize: 11,
    letterSpacing: "0.16em",
  },
  cursor: {
    animationName: blink,
    animationDuration: "1s",
    animationIterationCount: "infinite",
  },
  rule: {
    margin: 0,
    border: "none",
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: muted,
    opacity: 0.3,
  },
  section: {
    marginTop: 56,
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
  colophon: {
    margin: 0,
    color: muted,
    fontSize: 12,
    letterSpacing: "0.04em",
  },
  year: {
    margin: 0,
    color: muted,
    fontSize: 11,
    letterSpacing: "0.16em",
  },
});
