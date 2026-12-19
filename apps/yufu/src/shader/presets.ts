import { Schema } from "effect";

export const ParamKey = Schema.Literals([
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
]);
export type ParamKey = typeof ParamKey.Type;

export const PresetId = Schema.Literals([
  "ripple",
  "kaleido",
  "rgb",
  "pixel",
  "twirl",
  "glitch",
  "fisheye",
  "halftone",
  "duotone",
  "melt",
  "scan",
  "ascii",
  "bloom",
  "edges",
  "paint",
  "slice",
  "echo",
  "thermal",
  "collapse",
  "sift",
  "custom",
]);
export type PresetId = typeof PresetId.Type;

export const ShaderValues = Schema.Struct({
  intensity: Schema.Number,
  frequency: Schema.Number,
  speed: Schema.Number,
  shift: Schema.Number,
  segments: Schema.Number,
  zoom: Schema.Number,
  rotate: Schema.Number,
  panX: Schema.Number,
  panY: Schema.Number,
  hue: Schema.Number,
  contrast: Schema.Number,
  grain: Schema.Number,
  vignette: Schema.Number,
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
const times = (value: number) => `${value.toFixed(2)}×`;
const degrees = (value: number) => `${Math.round(value)}°`;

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
    format: times,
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
  zoom: {
    key: "zoom",
    label: "Zoom",
    min: 0.5,
    max: 3,
    step: 0.01,
    format: times,
  },
  rotate: {
    key: "rotate",
    label: "Rotate",
    min: -180,
    max: 180,
    step: 1,
    format: degrees,
  },
  panX: {
    key: "panX",
    label: "Pan X",
    min: -0.5,
    max: 0.5,
    step: 0.01,
    format: percent,
  },
  panY: {
    key: "panY",
    label: "Pan Y",
    min: -0.5,
    max: 0.5,
    step: 0.01,
    format: percent,
  },
  hue: {
    key: "hue",
    label: "Hue",
    min: -180,
    max: 180,
    step: 1,
    format: degrees,
  },
  contrast: {
    key: "contrast",
    label: "Contrast",
    min: 0.5,
    max: 2,
    step: 0.01,
    format: times,
  },
  grain: {
    key: "grain",
    label: "Grain",
    min: 0,
    max: 1,
    step: 0.01,
    format: percent,
  },
  vignette: {
    key: "vignette",
    label: "Vignette",
    min: 0,
    max: 1,
    step: 0.01,
    format: percent,
  },
} satisfies Readonly<Record<ParamKey, ParamSpec>>;

export const GEOMETRY_PARAMS: ReadonlyArray<ParamSpec> = [
  PARAMS.zoom,
  PARAMS.rotate,
  PARAMS.panX,
  PARAMS.panY,
];
export const COLOR_PARAMS: ReadonlyArray<ParamSpec> = [
  PARAMS.hue,
  PARAMS.contrast,
  PARAMS.grain,
  PARAMS.vignette,
];
export const GLOBAL_PARAM_KEYS: ReadonlySet<ParamKey> = new Set(
  [...GEOMETRY_PARAMS, ...COLOR_PARAMS].map((spec) => spec.key),
);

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
uniform sampler2D u_glyphs;
uniform vec2 u_resolution;
uniform vec2 u_imageResolution;
uniform float u_time;
uniform float u_intensity;
uniform float u_frequency;
uniform float u_speed;
uniform float u_shift;
uniform float u_segments;
uniform float u_zoom;
uniform float u_rotate;
uniform float u_panX;
uniform float u_panY;
uniform float u_hue;
uniform float u_contrast;
uniform float u_grain;
uniform float u_vignette;
out vec4 fragColor;

mat2 rotate2d(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, -s, s, c);
}

vec2 sceneUv(vec2 uv) {
  vec2 p = uv - 0.5;
  p = rotate2d(u_rotate) * p;
  return p / max(u_zoom, 0.01) + 0.5 + vec2(u_panX, u_panY);
}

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

vec3 hueShift(vec3 color, float angle) {
  const mat3 toYiq = mat3(
    0.299, 0.587, 0.114,
    0.596, -0.274, -0.322,
    0.211, -0.523, 0.312
  );
  const mat3 toRgb = mat3(
    1.0, 0.956, 0.621,
    1.0, -0.272, -0.647,
    1.0, -1.106, 1.703
  );
  vec3 yiq = toYiq * color;
  float c = cos(angle);
  float s = sin(angle);
  yiq = vec3(yiq.x, yiq.y * c - yiq.z * s, yiq.y * s + yiq.z * c);
  return toRgb * yiq;
}

float grainHash(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
}

vec4 finish(vec4 color, vec2 screenUv) {
  vec3 rgb = clamp(color.rgb, 0.0, 1.0);
  rgb = hueShift(rgb, u_hue);
  rgb = (rgb - 0.5) * u_contrast + 0.5;
  float grain = (grainHash(screenUv * u_resolution + u_time * 60.0) - 0.5) * u_grain;
  rgb += grain;
  float vignette = smoothstep(1.0, 0.2, length(screenUv - 0.5) * 1.6);
  rgb *= mix(1.0, vignette, u_vignette);
  return vec4(clamp(rgb, 0.0, 1.0), color.a);
}
`;

const RIPPLE_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  vec2 centered = uv - 0.5;
  float radius = length(centered);
  float angle = atan(centered.y, centered.x);
  float rings = sin(radius * u_frequency * 32.0 - u_time * 2.0 * u_speed);
  float spokes = cos(angle * u_frequency + u_time * 0.7 * u_speed);
  vec2 offset = vec2(rings * spokes, spokes) * u_intensity * 0.04;
  vec4 pixel = source(uv + offset);
  float glow = 0.5 + 0.5 * sin(radius * u_frequency * 40.0 - u_time * 3.0 * u_speed);
  fragColor = finish(vec4(pixel.rgb * (1.0 + u_intensity * glow * 0.2), 1.0), screenUv);
}
`;

const KALEIDO_SOURCE = `${PRELUDE}
void main() {
  const float TAU = 6.28318530718;
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 centered = (uv - 0.5) * vec2(aspect, 1.0);
  float radius = length(centered);
  float angle = atan(centered.y, centered.x) + u_time * 0.2 * u_speed;
  float slice = TAU / max(u_segments, 2.0);
  angle = abs(mod(angle, slice) - slice * 0.5);
  vec2 mirrored = vec2(cos(angle), sin(angle)) * radius;
  mirrored.x /= aspect;
  vec4 pixel = source(mirrored + 0.5);
  float edge = smoothstep(0.35, 0.75, radius);
  fragColor = finish(vec4(mix(pixel.rgb, pixel.rgb * vec3(0.8, 0.9, 1.0), edge * u_intensity), 1.0), screenUv);
}
`;

const RGB_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  float angle = u_time * 0.8 * u_speed + u_frequency;
  vec2 direction = vec2(cos(angle), sin(angle));
  float amount = u_shift * 0.035;
  float red = source(uv + direction * amount).r;
  float green = source(uv).g;
  float blue = source(uv - direction * amount).b;
  fragColor = finish(vec4(red, green, blue, 1.0), screenUv);
}
`;

const PIXEL_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  float cells = mix(320.0, 24.0, clamp(u_intensity, 0.0, 1.0));
  vec2 grid = vec2(cells * u_resolution.x / max(u_resolution.y, 1.0), cells);
  vec2 gridUv = (floor(uv * grid) + 0.5) / grid;
  vec4 pixel = source(gridUv);
  float levels = mix(18.0, 3.0, clamp(u_shift, 0.0, 1.0));
  vec3 posterized = floor(pixel.rgb * levels + 0.5) / levels;
  float scan = 1.0 - 0.15 * step(0.5, fract(uv.y * cells * 0.5 + u_time * u_speed * 0.2));
  fragColor = finish(vec4(posterized * scan, 1.0), screenUv);
}
`;

const TWIRL_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  vec2 centered = uv - 0.5;
  float radius = length(centered);
  float falloff = smoothstep(0.75, 0.0, radius);
  float angle = u_intensity * 6.0 * falloff + u_time * 0.4 * u_speed;
  vec2 rotated = vec2(
    centered.x * cos(angle) - centered.y * sin(angle),
    centered.x * sin(angle) + centered.y * cos(angle)
  ) + 0.5;
  vec4 pixel = source(rotated);
  float glow = falloff * u_intensity * 0.25;
  fragColor = finish(vec4(pixel.rgb + glow, 1.0), screenUv);
}
`;

const GLITCH_SOURCE = `${PRELUDE}
float glitchHash(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  float bands = mix(10.0, 48.0, clamp(u_frequency / 8.0, 0.0, 1.0));
  float band = floor(uv.y * bands);
  float frame = floor(u_time * 10.0 * u_speed);
  float noise = glitchHash(vec2(band, frame));
  float jump = step(0.62, noise) * (noise - 0.5) * u_intensity * 0.18;
  vec2 shifted = vec2(uv.x + jump, uv.y);
  float split = u_shift * 0.02;
  float red = source(shifted + vec2(split, 0.0)).r;
  float green = source(shifted).g;
  float blue = source(shifted - vec2(split, 0.0)).b;
  fragColor = finish(vec4(red, green, blue, 1.0), screenUv);
}
`;

const FISHEYE_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  vec2 center = vec2(0.5) + vec2(
    sin(u_time * u_speed * 0.7),
    cos(u_time * u_speed * 0.9)
  ) * 0.08 * u_intensity;
  vec2 point = uv - center;
  float radius = length(point);
  vec2 warped = point * (1.0 + u_intensity * 3.0 * radius * radius);
  fragColor = finish(source(center + warped), screenUv);
}
`;

const HALFTONE_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  vec4 pixel = source(uv);
  float luma = dot(pixel.rgb, vec3(0.299, 0.587, 0.114));
  float cells = mix(90.0, 240.0, clamp(u_frequency / 8.0, 0.0, 1.0));
  vec2 grid = vec2(cells * u_resolution.x / max(u_resolution.y, 1.0), cells);
  vec2 cell = fract(uv * grid + u_time * u_speed * 0.05) - 0.5;
  float radius = mix(0.12, 0.52, luma) * mix(0.7, 1.0, u_intensity);
  float dotMask = smoothstep(radius, radius - 0.06, length(cell));
  vec3 ink = mix(vec3(0.04, 0.03, 0.02), vec3(0.98, 0.94, 0.84), dotMask);
  fragColor = finish(vec4(ink, 1.0), screenUv);
}
`;

const DUOTONE_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  vec4 pixel = source(uv);
  float luma = dot(pixel.rgb, vec3(0.299, 0.587, 0.114));
  float shift = 0.5 + 0.5 * sin(u_time * u_speed * 0.6);
  vec3 shadow = mix(vec3(0.03, 0.02, 0.10), vec3(0.12, 0.03, 0.02), shift);
  vec3 light = mix(vec3(1.0, 0.72, 0.30), vec3(0.95, 0.55, 0.75), u_shift);
  vec3 duo = mix(shadow, light, smoothstep(0.0, 1.0, luma));
  fragColor = finish(vec4(duo, 1.0), screenUv);
}
`;

const MELT_SOURCE = `${PRELUDE}
float meltHash(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  float columns = mix(18.0, 70.0, clamp(u_frequency / 8.0, 0.0, 1.0));
  float column = floor(uv.x * columns);
  float seed = meltHash(vec2(column, 1.0));
  float drip = seed * u_intensity * 0.12;
  float wobble = sin(u_time * u_speed + seed * 6.28318) * 0.02 * u_intensity;
  vec2 shifted = vec2(uv.x + wobble, uv.y + drip * smoothstep(0.0, 1.0, uv.y));
  fragColor = finish(source(shifted), screenUv);
}
`;

const BLOOM_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  vec4 base = source(uv);
  float radius = mix(1.5, 6.0, u_intensity) * (1.0 + sin(u_time * u_speed) * 0.1);
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float angle = float(i) * 0.785398;
    vec2 offset = vec2(cos(angle), sin(angle)) * radius / u_resolution;
    glow += source(uv + offset).rgb;
  }
  glow /= 8.0;
  float luma = dot(glow, vec3(0.299, 0.587, 0.114));
  vec3 bloom = glow * smoothstep(0.45, 1.0, luma) * mix(0.4, 1.8, u_intensity);
  vec3 color = base.rgb + bloom * mix(0.4, 1.0, u_shift);
  fragColor = finish(vec4(color, 1.0), screenUv);
}
`;

const EDGES_SOURCE = `${PRELUDE}
float edgeLuma(vec3 color) {
  return dot(color, vec3(0.299, 0.587, 0.114));
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  vec2 texel = 1.5 / u_resolution;
  uv += vec2(
    sin(u_time * u_speed * 0.8),
    cos(u_time * u_speed * 0.7)
  ) * texel;
  float tl = edgeLuma(source(uv + vec2(-1.0, 1.0) * texel).rgb);
  float mt = edgeLuma(source(uv + vec2(0.0, 1.0) * texel).rgb);
  float tr = edgeLuma(source(uv + vec2(1.0, 1.0) * texel).rgb);
  float ml = edgeLuma(source(uv + vec2(-1.0, 0.0) * texel).rgb);
  float mr = edgeLuma(source(uv + vec2(1.0, 0.0) * texel).rgb);
  float bl = edgeLuma(source(uv + vec2(-1.0, -1.0) * texel).rgb);
  float mb = edgeLuma(source(uv + vec2(0.0, -1.0) * texel).rgb);
  float br = edgeLuma(source(uv + vec2(1.0, -1.0) * texel).rgb);
  float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
  float gy = -tl - 2.0 * mt - tr + bl + 2.0 * mb + br;
  float edge = clamp(length(vec2(gx, gy)) * mix(1.0, 4.0, u_intensity), 0.0, 1.0);
  vec3 base = source(uv).rgb;
  vec3 color = mix(vec3(0.02), mix(vec3(0.95), base, u_shift), edge);
  fragColor = finish(vec4(color, 1.0), screenUv);
}
`;

const PAINT_SOURCE = `${PRELUDE}
vec3 quadrant(vec2 uv, vec2 direction, out float variance) {
  vec3 a = source(uv).rgb;
  vec3 b = source(uv + direction).rgb;
  vec3 c = source(uv + vec2(direction.x, 0.0)).rgb;
  vec3 d = source(uv + vec2(0.0, direction.y)).rgb;
  vec3 mean = (a + b + c + d) * 0.25;
  variance =
    dot(a - mean, a - mean) +
    dot(b - mean, b - mean) +
    dot(c - mean, c - mean) +
    dot(d - mean, d - mean);
  return mean;
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  float radius = mix(1.0, 5.0, u_intensity);
  vec2 brush = radius / u_resolution;
  uv += vec2(
    sin(u_time * u_speed),
    cos(u_time * u_speed)
  ) * brush * 0.15;
  float v1;
  float v2;
  float v3;
  float v4;
  vec3 c1 = quadrant(uv, vec2(-brush.x, -brush.y), v1);
  vec3 c2 = quadrant(uv, vec2(brush.x, -brush.y), v2);
  vec3 c3 = quadrant(uv, vec2(-brush.x, brush.y), v3);
  vec3 c4 = quadrant(uv, vec2(brush.x, brush.y), v4);
  float best = min(min(v1, v2), min(v3, v4));
  vec3 painted = (v1 == best) ? c1 : (v2 == best) ? c2 : (v3 == best) ? c3 : c4;
  painted = mix(painted, source(uv).rgb, (1.0 - u_shift) * 0.25);
  fragColor = finish(vec4(painted, 1.0), screenUv);
}
`;

const SLICE_SOURCE = `${PRELUDE}
float sliceHash(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  float columns = mix(12.0, 40.0, clamp(u_frequency / 8.0, 0.0, 1.0));
  float band = floor(uv.x * columns);
  float frame = floor(u_time * u_speed * 6.0);
  float noise = sliceHash(vec2(band, frame));
  float jump = step(0.7, noise) * (noise - 0.5) * u_intensity * 0.12;
  vec2 shifted = vec2(uv.x + jump, uv.y);
  float split = u_shift * 0.02;
  float red = source(shifted + vec2(split, 0.0)).r;
  float green = source(shifted).g;
  float blue = source(shifted - vec2(split, 0.0)).b;
  fragColor = finish(vec4(red, green, blue, 1.0), screenUv);
}
`;

const ECHO_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  vec3 color = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 5; i++) {
    float t = float(i) / 4.0;
    float scale = 1.0 + t * u_intensity * 0.3;
    float weight = 1.0 - t * 0.55;
    vec2 offset = (uv - 0.5) * scale + 0.5;
    offset += vec2(
      sin(u_time * u_speed + t * 6.28318),
      cos(u_time * u_speed * 0.8 + t * 6.28318)
    ) * 0.01 * t * u_frequency;
    color += source(offset).rgb * weight;
    total += weight;
  }
  color /= total;
  color = mix(color, color * vec3(1.05, 0.95, 1.1), u_shift);
  fragColor = finish(vec4(color, 1.0), screenUv);
}
`;

const THERMAL_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  vec3 base = source(uv).rgb;
  float luma = dot(base, vec3(0.299, 0.587, 0.114));
  luma = clamp((luma - 0.5) * mix(0.8, 2.0, u_intensity) + 0.5, 0.0, 1.0);
  vec3 heat = mix(vec3(0.02, 0.0, 0.12), vec3(0.25, 0.0, 0.35), smoothstep(0.0, 0.25, luma));
  heat = mix(heat, vec3(0.75, 0.05, 0.15), smoothstep(0.25, 0.55, luma));
  heat = mix(heat, vec3(1.0, 0.45, 0.0), smoothstep(0.55, 0.8, luma));
  heat = mix(heat, vec3(1.0, 0.95, 0.55), smoothstep(0.8, 1.0, luma));
  heat = mix(base, heat, mix(0.7, 1.0, u_shift));
  float scan = smoothstep(0.0, 0.08, abs(fract(uv.y - u_time * u_speed * 0.08) - 0.5));
  heat += vec3(1.0, 0.35, 0.0) * (1.0 - scan) * 0.08;
  fragColor = finish(vec4(heat, 1.0), screenUv);
}
`;

const ASCII_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  uv.y += sin(u_time * u_speed * 0.4) * 0.002;
  float cells = mix(24.0, 90.0, clamp(u_frequency / 8.0, 0.0, 1.0));
  vec2 grid = vec2(cells * u_resolution.x / max(u_resolution.y, 1.0), cells);
  vec2 cell = floor(uv * grid);
  vec2 local = fract(uv * grid);
  vec4 pixel = source((cell + 0.5) / grid);
  float luma = dot(pixel.rgb, vec3(0.299, 0.587, 0.114));
  luma = clamp((luma - 0.5) * mix(0.6, 1.8, u_intensity) + 0.5, 0.0, 1.0);
  float index = floor(luma * 15.0);
  vec2 glyphUv = vec2(
    (index + clamp(local.x, 0.04, 0.96)) / 16.0,
    clamp(local.y, 0.04, 0.96)
  );
  float mask = texture(u_glyphs, glyphUv).a;
  vec3 ink = mix(vec3(0.96), pixel.rgb * 1.15 + 0.05, u_shift);
  fragColor = finish(vec4(mix(vec3(0.02), ink, mask), 1.0), screenUv);
}
`;

const SCAN_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  float split = u_shift * 0.02;
  float red = source(uv + vec2(split, 0.0)).r;
  float green = source(uv).g;
  float blue = source(uv - vec2(split, 0.0)).b;
  float density = mix(30.0, 160.0, clamp(u_frequency / 8.0, 0.0, 1.0));
  float scan = 0.5 + 0.5 * sin((uv.y * density + u_time * u_speed * 4.0) * 6.28318);
  float mask = mix(1.0, 0.55, scan * u_intensity);
  float roll = smoothstep(0.0, 0.08, abs(fract(uv.y - u_time * u_speed * 0.05) - 0.5));
  vec3 color = vec3(red, green, blue) * mask * mix(0.85, 1.0, roll);
  fragColor = finish(vec4(color, 1.0), screenUv);
}
`;

const COLLAPSE_SOURCE = `${PRELUDE}
float collapseHash(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
}

float collapseDetail(vec2 uv, vec2 texel) {
  float left = dot(source(uv - vec2(texel.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
  float right = dot(source(uv + vec2(texel.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
  float up = dot(source(uv + vec2(0.0, texel.y)).rgb, vec3(0.299, 0.587, 0.114));
  float down = dot(source(uv - vec2(0.0, texel.y)).rgb, vec3(0.299, 0.587, 0.114));
  return clamp((abs(left - right) + abs(up - down)) * 8.0, 0.0, 1.0);
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  float cells = mix(16.0, 44.0, clamp(u_frequency / 8.0, 0.0, 1.0));
  vec2 grid = vec2(cells * aspect, cells);
  vec2 id = floor(uv * grid);
  vec2 local = fract(uv * grid) - 0.5;
  vec2 home = (id + 0.5) / grid;
  vec2 texel = 1.0 / grid;
  vec2 direction = home - 0.5;
  float radius = length(direction);

  float cycle = fract(0.5 + u_time * 0.08 * u_speed);
  float pull = cycle < 0.44
    ? smoothstep(0.0, 1.0, cycle / 0.44)
    : cycle < 0.6
      ? 1.0
      : smoothstep(0.0, 1.0, (1.0 - cycle) / 0.4);

  float delay = collapseHash(id) * 0.3;
  float cellPull = smoothstep(delay, 1.0, pull);
  float alive = step(cellPull * 0.85, collapseDetail(home, texel) + 0.18);

  // Ranked tiles stream inward in a square lattice; detail-rich tiles survive
  // longest, so the image collapses into a small, broken clump.
  float reach = radius * (1.0 + cellPull * (0.6 + u_intensity * 2.4));
  vec2 radial = radius > 0.0001 ? direction / radius : vec2(1.0, 0.0);
  vec2 pulled = 0.5 + rotate2d(cellPull * 0.4) * radial * reach;
  vec2 jitter =
    (vec2(collapseHash(id + 4.7), collapseHash(id + 9.1)) - 0.5) * cellPull * 1.6 / grid;
  vec2 sampleUv = pulled + local / grid + jitter;
  vec4 pixel = source(sampleUv);
  vec2 inside = step(vec2(0.0), sampleUv) * step(sampleUv, vec2(1.0));
  float keeps = inside.x * inside.y * alive;
  vec3 color = mix(vec3(0.02, 0.02, 0.025), pixel.rgb, keeps);
  color += vec3(0.62, 0.56, 0.46) * exp(-radius * mix(16.0, 7.0, cellPull)) * cellPull * 0.06;
  fragColor = finish(vec4(color, 1.0), screenUv);
}
`;

const SIFT_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);
  float layers = floor(mix(4.0, 24.0, clamp(u_intensity, 0.0, 1.0)));
  float angle = u_shift * 6.2831853 + u_time * u_speed * 0.3;
  vec2 direction = vec2(cos(angle), sin(angle));
  float spread = mix(0.01, 0.16, clamp(u_frequency / 8.0, 0.0, 1.0));

  // Split the image into luminance layers, offset each one further along the
  // direction and add them back, so the channels sift into interference bands.
  vec3 color = vec3(0.0);
  for (int i = 0; i < 24; i++) {
    if (float(i) >= layers) break;
    float offset = (float(i) / max(layers - 1.0, 1.0)) - 0.5;
    vec3 pixel = clamp(source(uv + direction * spread * offset).rgb, 0.0, 1.0);
    vec3 band = floor(pixel * layers);
    color += step(vec3(float(i) + 1.0), band) / layers;
  }
  fragColor = finish(vec4(color * 1.08, 1.0), screenUv);
}
`;

export const CUSTOM_SOURCE = `${PRELUDE}
void main() {
  vec2 screenUv = gl_FragCoord.xy / u_resolution;
  vec2 uv = sceneUv(screenUv);

  // u_intensity: 0..1 strength, u_frequency: 0.5..8 waves,
  // u_shift: 0..1 tint, u_segments: 2..16 slices.
  // u_zoom, u_rotate, u_panX and u_panY change the frame; u_hue, u_contrast,
  // u_grain and u_vignette grade the result. u_time advances while the
  // animation runs, and u_speed scales that clock.
  float wave = sin(uv.y * u_frequency * 6.28318 + u_time * 2.0 * u_speed);
  uv.x += wave * u_intensity * 0.03;

  // Sample the painting. coverUv keeps its aspect ratio; source() clamps it.
  vec4 pixel = source(uv);

  // Edit this mix, then press Apply. finish() applies the global controls.
  fragColor = finish(
    vec4(mix(pixel.rgb, pixel.rgb * vec3(1.08, 0.95, 0.82), u_shift), 1.0),
    screenUv
  );
}
`;

export const BASE_VALUES: ShaderValues = {
  intensity: 0.5,
  frequency: 3,
  speed: 0.8,
  shift: 0.35,
  segments: 8,
  zoom: 1,
  rotate: 0,
  panX: 0,
  panY: 0,
  hue: 0,
  contrast: 1,
  grain: 0,
  vignette: 0,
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
  params: ["intensity", "shift", "speed"],
  defaults: { intensity: 0.6, shift: 0.5, speed: 0.7 },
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

const fisheye: Preset = {
  id: "fisheye",
  label: "Fisheye",
  source: FISHEYE_SOURCE,
  params: ["intensity", "speed"],
  defaults: { intensity: 0.5, speed: 0.8 },
};

const halftone: Preset = {
  id: "halftone",
  label: "Halftone",
  source: HALFTONE_SOURCE,
  params: ["intensity", "frequency", "speed"],
  defaults: { intensity: 0.7, frequency: 4, speed: 0.6 },
};

const duotone: Preset = {
  id: "duotone",
  label: "Duotone",
  source: DUOTONE_SOURCE,
  params: ["shift", "speed"],
  defaults: { shift: 0.55, speed: 0.5 },
};

const melt: Preset = {
  id: "melt",
  label: "Melt",
  source: MELT_SOURCE,
  params: ["intensity", "frequency", "speed"],
  defaults: { intensity: 0.6, frequency: 3.5, speed: 0.7 },
};

const scan: Preset = {
  id: "scan",
  label: "Scan",
  source: SCAN_SOURCE,
  params: ["intensity", "frequency", "shift", "speed"],
  defaults: { intensity: 0.65, frequency: 5, shift: 0.4, speed: 0.9 },
};

const ascii: Preset = {
  id: "ascii",
  label: "ASCII",
  source: ASCII_SOURCE,
  params: ["intensity", "frequency", "shift", "speed"],
  defaults: { intensity: 0.65, frequency: 2.2, shift: 0.25, speed: 0.5 },
};

const bloom: Preset = {
  id: "bloom",
  label: "Bloom",
  source: BLOOM_SOURCE,
  params: ["intensity", "shift", "speed"],
  defaults: { intensity: 0.6, shift: 0.5, speed: 0.6 },
};

const edges: Preset = {
  id: "edges",
  label: "Edges",
  source: EDGES_SOURCE,
  params: ["intensity", "shift", "speed"],
  defaults: { intensity: 0.6, shift: 0.2, speed: 0.5 },
};

const paint: Preset = {
  id: "paint",
  label: "Paint",
  source: PAINT_SOURCE,
  params: ["intensity", "shift", "speed"],
  defaults: { intensity: 0.6, shift: 0.45, speed: 0.35 },
};

const slice: Preset = {
  id: "slice",
  label: "Slice",
  source: SLICE_SOURCE,
  params: ["intensity", "frequency", "shift", "speed"],
  defaults: { intensity: 0.5, frequency: 4, shift: 0.5, speed: 0.9 },
};

const echo: Preset = {
  id: "echo",
  label: "Echo",
  source: ECHO_SOURCE,
  params: ["intensity", "frequency", "shift", "speed"],
  defaults: { intensity: 0.55, frequency: 2.5, shift: 0.35, speed: 0.6 },
};

const thermal: Preset = {
  id: "thermal",
  label: "Thermal",
  source: THERMAL_SOURCE,
  params: ["intensity", "shift", "speed"],
  defaults: { intensity: 0.7, shift: 0.8, speed: 0.5 },
};

const collapse: Preset = {
  id: "collapse",
  label: "Collapse",
  source: COLLAPSE_SOURCE,
  params: ["intensity", "frequency", "speed"],
  defaults: { intensity: 0.7, frequency: 4.5, speed: 0.7 },
};

const sift: Preset = {
  id: "sift",
  label: "Sift",
  source: SIFT_SOURCE,
  params: ["intensity", "frequency", "shift", "speed"],
  defaults: { intensity: 0.7, frequency: 4, shift: 0.6, speed: 0.5 },
};

export const PRESETS: ReadonlyArray<Preset> = [
  ripple,
  kaleido,
  rgb,
  pixel,
  twirl,
  glitch,
  fisheye,
  halftone,
  duotone,
  melt,
  scan,
  ascii,
  bloom,
  edges,
  paint,
  slice,
  echo,
  thermal,
  collapse,
  sift,
];

const custom: Preset = {
  id: "custom",
  label: "Custom",
  source: CUSTOM_SOURCE,
  params: [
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
  ],
  defaults: {},
};

const presetIndex = {
  ripple,
  kaleido,
  rgb,
  pixel,
  twirl,
  glitch,
  fisheye,
  halftone,
  duotone,
  melt,
  scan,
  ascii,
  bloom,
  edges,
  paint,
  slice,
  echo,
  thermal,
  collapse,
  sift,
  custom,
} satisfies Readonly<Record<PresetId, Preset>>;

export const presetById = (id: PresetId): Preset => presetIndex[id];

export const defaultsFor = (id: PresetId): ShaderValues => ({
  ...BASE_VALUES,
  ...presetById(id).defaults,
});

export const activeParams = (preset: PresetId): ReadonlyArray<ParamSpec> =>
  preset === "custom" ? Object.values(PARAMS) : presetById(preset).params.map((key) => PARAMS[key]);
