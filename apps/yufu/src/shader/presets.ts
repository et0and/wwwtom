import { Schema } from "effect";

export const ParamKey = Schema.Literals(["intensity", "frequency", "speed", "shift", "segments"]);
export type ParamKey = typeof ParamKey.Type;

export const PresetId = Schema.Literals([
  "ripple",
  "kaleido",
  "rgb",
  "pixel",
  "twirl",
  "glitch",
  "custom",
]);
export type PresetId = typeof PresetId.Type;

export const ShaderValues = Schema.Struct({
  intensity: Schema.Number,
  frequency: Schema.Number,
  speed: Schema.Number,
  shift: Schema.Number,
  segments: Schema.Number,
});
export type ShaderValues = typeof ShaderValues.Type;

export interface ParamSpec {
  readonly key: ParamKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly format: (value: number) => string;
}

const percent = (value: number) => `${Math.round(value * 100)}%`;

export const PARAMS = {
  intensity: {
    key: "intensity",
    label: "Intensity",
    min: 0,
    max: 1,
    step: 0.01,
    format: percent,
  },
  frequency: {
    key: "frequency",
    label: "Frequency",
    min: 0.5,
    max: 8,
    step: 0.1,
    format: (value) => `${value.toFixed(1)}×`,
  },
  speed: {
    key: "speed",
    label: "Speed",
    min: 0,
    max: 3,
    step: 0.05,
    format: (value) => `${value.toFixed(2)}×`,
  },
  shift: {
    key: "shift",
    label: "Shift",
    min: 0,
    max: 1,
    step: 0.01,
    format: percent,
  },
  segments: {
    key: "segments",
    label: "Segments",
    min: 2,
    max: 16,
    step: 1,
    format: (value) => String(Math.round(value)),
  },
} satisfies Readonly<Record<ParamKey, ParamSpec>>;

export interface Preset {
  readonly id: PresetId;
  readonly label: string;
  readonly source: string;
  readonly params: ReadonlyArray<ParamKey>;
  readonly defaults: Partial<ShaderValues>;
}

const PRELUDE = `#version 300 es
precision highp float;

uniform sampler2D u_image;
uniform vec2 u_resolution;
uniform vec2 u_imageResolution;
uniform float u_time;
uniform float u_intensity;
uniform float u_frequency;
uniform float u_speed;
uniform float u_shift;
uniform float u_segments;
out vec4 fragColor;

vec2 coverUv(vec2 uv) {
  float screen = u_resolution.x / max(u_resolution.y, 1.0);
  float image = u_imageResolution.x / max(u_imageResolution.y, 1.0);
  vec2 scale = screen > image
    ? vec2(1.0, image / screen)
    : vec2(screen / image, 1.0);
  return (uv - 0.5) * scale + 0.5;
}

vec4 source(vec2 uv) {
  return texture(u_image, clamp(coverUv(uv), 0.0, 1.0));
}
`;

const RIPPLE_SOURCE = `${PRELUDE}
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 centered = uv - 0.5;
  float radius = length(centered);
  float angle = atan(centered.y, centered.x);
  float rings = sin(radius * u_frequency * 32.0 - u_time * 2.0);
  float spokes = cos(angle * u_frequency + u_time * 0.7);
  vec2 offset = vec2(rings * spokes, spokes) * u_intensity * 0.04;
  vec4 pixel = source(uv + offset);
  float glow = 0.5 + 0.5 * sin(radius * u_frequency * 40.0 - u_time * 3.0);
  fragColor = vec4(pixel.rgb * (1.0 + u_intensity * glow * 0.2), 1.0);
}
`;

const KALEIDO_SOURCE = `${PRELUDE}
void main() {
  const float TAU = 6.28318530718;
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 centered = (uv - 0.5) * vec2(aspect, 1.0);
  float radius = length(centered);
  float angle = atan(centered.y, centered.x) + u_time * 0.2;
  float slice = TAU / max(u_segments, 2.0);
  angle = abs(mod(angle, slice) - slice * 0.5);
  vec2 mirrored = vec2(cos(angle), sin(angle)) * radius;
  mirrored.x /= aspect;
  vec4 pixel = source(mirrored + 0.5);
  float edge = smoothstep(0.35, 0.75, radius);
  fragColor = vec4(mix(pixel.rgb, pixel.rgb * vec3(0.8, 0.9, 1.0), edge * u_intensity), 1.0);
}
`;

const RGB_SOURCE = `${PRELUDE}
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float angle = u_time * 0.8 + u_frequency;
  vec2 direction = vec2(cos(angle), sin(angle));
  float amount = u_shift * 0.035;
  float red = source(uv + direction * amount).r;
  float green = source(uv).g;
  float blue = source(uv - direction * amount).b;
  fragColor = vec4(red, green, blue, 1.0);
}
`;

const PIXEL_SOURCE = `${PRELUDE}
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float cells = mix(320.0, 24.0, clamp(u_intensity, 0.0, 1.0));
  vec2 grid = vec2(cells * u_resolution.x / max(u_resolution.y, 1.0), cells);
  vec2 gridUv = (floor(uv * grid) + 0.5) / grid;
  vec4 pixel = source(gridUv);
  float levels = mix(18.0, 3.0, clamp(u_shift, 0.0, 1.0));
  vec3 posterized = floor(pixel.rgb * levels + 0.5) / levels;
  float scan = 1.0 - 0.15 * step(0.5, fract(uv.y * cells * 0.5));
  fragColor = vec4(posterized * scan, 1.0);
}
`;

const TWIRL_SOURCE = `${PRELUDE}
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 centered = uv - 0.5;
  float radius = length(centered);
  float falloff = smoothstep(0.75, 0.0, radius);
  float angle = u_intensity * 6.0 * falloff + u_time * 0.4;
  vec2 rotated = vec2(
    centered.x * cos(angle) - centered.y * sin(angle),
    centered.x * sin(angle) + centered.y * cos(angle)
  ) + 0.5;
  vec4 pixel = source(rotated);
  float glow = falloff * u_intensity * 0.25;
  fragColor = vec4(pixel.rgb + glow, 1.0);
}
`;

const GLITCH_SOURCE = `${PRELUDE}
float hash(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float bands = mix(10.0, 48.0, clamp(u_frequency / 8.0, 0.0, 1.0));
  float band = floor(uv.y * bands);
  float frame = floor(u_time * 10.0);
  float noise = hash(vec2(band, frame));
  float jump = step(0.62, noise) * (noise - 0.5) * u_intensity * 0.18;
  vec2 shifted = vec2(uv.x + jump, uv.y);
  float split = u_shift * 0.02;
  float red = source(shifted + vec2(split, 0.0)).r;
  float green = source(shifted).g;
  float blue = source(shifted - vec2(split, 0.0)).b;
  fragColor = vec4(red, green, blue, 1.0);
}
`;

export const CUSTOM_SOURCE = `${PRELUDE}
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;

  // u_intensity: 0..1 strength, u_frequency: 0.5..8 waves,
  // u_shift: 0..1 tint, u_segments: 2..16 slices.
  // u_time advances while the animation runs; u_speed scales that clock.
  float wave = sin(uv.y * u_frequency * 6.28318 + u_time * 2.0);
  uv.x += wave * u_intensity * 0.03;

  // Sample the image. coverUv keeps its aspect ratio; source() clamps it.
  vec4 pixel = source(uv);

  // Edit this mix for the starting color treatment.
  fragColor = vec4(mix(pixel.rgb, pixel.rgb * vec3(1.08, 0.95, 0.82), u_shift), 1.0);
}
`;

export const BASE_VALUES: ShaderValues = {
  intensity: 0.5,
  frequency: 3,
  speed: 0.8,
  shift: 0.35,
  segments: 8,
};

const ripple: Preset = {
  id: "ripple",
  label: "Ripple",
  source: RIPPLE_SOURCE,
  params: ["intensity", "frequency", "speed"],
  defaults: { intensity: 0.55, frequency: 2.4, speed: 0.7 },
};

const kaleido: Preset = {
  id: "kaleido",
  label: "Mirror",
  source: KALEIDO_SOURCE,
  params: ["segments", "speed"],
  defaults: { segments: 8, speed: 0.5 },
};

const rgb: Preset = {
  id: "rgb",
  label: "RGB",
  source: RGB_SOURCE,
  params: ["shift", "speed"],
  defaults: { shift: 0.4, speed: 0.8 },
};

const pixel: Preset = {
  id: "pixel",
  label: "Pixel",
  source: PIXEL_SOURCE,
  params: ["intensity", "shift"],
  defaults: { intensity: 0.6, shift: 0.5 },
};

const twirl: Preset = {
  id: "twirl",
  label: "Twirl",
  source: TWIRL_SOURCE,
  params: ["intensity", "speed"],
  defaults: { intensity: 0.65, speed: 0.6 },
};

const glitch: Preset = {
  id: "glitch",
  label: "Glitch",
  source: GLITCH_SOURCE,
  params: ["intensity", "shift", "speed"],
  defaults: { intensity: 0.45, shift: 0.6, speed: 1.1 },
};

export const PRESETS: ReadonlyArray<Preset> = [ripple, kaleido, rgb, pixel, twirl, glitch];

const custom: Preset = {
  id: "custom",
  label: "Custom",
  source: CUSTOM_SOURCE,
  params: ["intensity", "frequency", "speed", "shift", "segments"],
  defaults: {},
};

const presetIndex = {
  ripple,
  kaleido,
  rgb,
  pixel,
  twirl,
  glitch,
  custom,
} satisfies Readonly<Record<PresetId, Preset>>;

export const presetById = (id: PresetId): Preset => presetIndex[id];

export const defaultsFor = (id: PresetId): ShaderValues => ({
  ...BASE_VALUES,
  ...presetById(id).defaults,
});

export const activeParams = (preset: PresetId): ReadonlyArray<ParamSpec> =>
  preset === "custom" ? Object.values(PARAMS) : presetById(preset).params.map((key) => PARAMS[key]);
