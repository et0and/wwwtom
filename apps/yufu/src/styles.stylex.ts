import * as stylex from "@stylexjs/stylex";

export const styles = stylex.create({
  wordmark: {
    margin: 0,
    width: "100%",
    aspectRatio: "204.40625 / 19",
    fontFamily:
      "'Offgrid Sans Bold', 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', sans-serif",
    fontWeight: 700,
    fontSize: "11.74132cqw",
    lineHeight: "80%",
    letterSpacing: "-0.01em",
    fontFeatureSettings: "'ss01' on",
    whiteSpace: "pre",
    overflow: "visible",
  },
  kanji: {
    fontFamily:
      "'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', 'Yu Gothic', sans-serif",
    fontWeight: 700,
    fontSize: "1em",
    letterSpacing: "0",
  },
});
