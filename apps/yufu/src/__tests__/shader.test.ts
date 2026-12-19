import { expect, test } from "vitest";

import { activeParams, CUSTOM_SOURCE, PARAMS, PRESETS } from "../shader/presets";

const SHARED_UNIFORMS = [
  "uniform sampler2D u_image;",
  "uniform sampler2D u_glyphs;",
  "uniform vec2 u_resolution;",
  "uniform vec2 u_imageResolution;",
  "uniform float u_time;",
  "uniform float u_intensity;",
  "uniform float u_frequency;",
  "uniform float u_speed;",
  "uniform float u_shift;",
  "uniform float u_segments;",
  "uniform float u_zoom;",
  "uniform float u_rotate;",
  "uniform float u_panX;",
  "uniform float u_panY;",
  "uniform float u_hue;",
  "uniform float u_contrast;",
  "uniform float u_grain;",
  "uniform float u_vignette;",
  "out vec4 fragColor;",
];

test("every source is a complete fragment shader with the shared prelude", () => {
  const sources = [...PRESETS.map((preset) => preset.source), CUSTOM_SOURCE];
  for (const source of sources) {
    expect(source.startsWith("#version 300 es")).toBe(true);
    for (const declaration of SHARED_UNIFORMS) {
      expect(source).toContain(declaration);
    }
    expect(source).toContain("void main");
  }
});

test("every preset names known params and keeps its defaults in range", () => {
  for (const preset of PRESETS) {
    for (const key of preset.params) {
      expect(Object.hasOwn(PARAMS, key)).toBe(true);
      const value = preset.defaults[key];
      if (value === undefined) continue;
      const spec = PARAMS[key];
      expect(value).toBeGreaterThanOrEqual(spec.min);
      expect(value).toBeLessThanOrEqual(spec.max);
    }
  }
});

test("custom edits use every parameter", () => {
  const keys = activeParams("custom").map((spec) => spec.key);
  expect(keys).toHaveLength(13);
  for (const key of [
    "intensity",
    "frequency",
    "speed",
    "shift",
    "segments",
    "zoom",
    "rotate",
    "panX",
    "panY",
    "hue",
    "contrast",
    "grain",
    "vignette",
  ]) {
    expect(keys).toContain(key);
  }
});

test("the custom source starts with the GLSL version", () => {
  expect(CUSTOM_SOURCE.startsWith("#version 300 es")).toBe(true);
});
