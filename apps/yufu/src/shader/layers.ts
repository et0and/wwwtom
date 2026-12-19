import { Schema } from "effect";

export const BlendMode = Schema.Literals([
  "normal",
  "multiply",
  "screen",
  "overlay",
  "add",
  "difference",
]);
export type BlendMode = typeof BlendMode.Type;

export const BLEND_MODES: ReadonlyArray<{ readonly id: BlendMode; readonly label: string }> = [
  { id: "normal", label: "Normal" },
  { id: "multiply", label: "Multiply" },
  { id: "screen", label: "Screen" },
  { id: "overlay", label: "Overlay" },
  { id: "add", label: "Add" },
  { id: "difference", label: "Difference" },
];

export const MAX_LAYERS = 6;

/** The CSS blend mode for a layer canvas. */
export const blendCss = {
  normal: "normal",
  multiply: "multiply",
  screen: "screen",
  overlay: "overlay",
  add: "plus-lighter",
  difference: "difference",
} satisfies Readonly<Record<BlendMode, string>>;

/** The 2D context operation used when a layer is composited into the PNG. */
export const blendOperation = {
  normal: "source-over",
  multiply: "multiply",
  screen: "screen",
  overlay: "overlay",
  add: "lighter",
  difference: "difference",
} satisfies Readonly<Record<BlendMode, GlobalCompositeOperation>>;
