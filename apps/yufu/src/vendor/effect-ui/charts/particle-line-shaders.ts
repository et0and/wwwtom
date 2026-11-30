/* @license Derived from Bklit UI 76299da. MIT. See NOTICE. */
const HOT = 'u_hot'

const PALETTE_GLSL = `
uniform vec3 u_hot;
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
vec3 palette(float t) {
  t = clamp(t, 0.0, 1.0) * 3.0;
  vec3 c = mix(u_c0, u_c1, clamp(t, 0.0, 1.0));
  c = mix(c, u_c2, clamp(t - 1.0, 0.0, 1.0));
  return mix(c, u_c3, clamp(t - 2.0, 0.0, 1.0));
}`

/** The line itself: a ribbon that is only lit behind the reveal front. */
export const RIBBON_VS = `
attribute vec2 a_pos;
attribute float a_s;
attribute float a_side;
attribute float a_cx;
uniform vec2 u_res;
varying float v_s;
varying float v_side;
varying float v_cx;
void main() {
  v_s = a_s;
  v_side = a_side;
  // The fragment's own x — SVG gradients and the hover mask key off pixel x.
  v_cx = a_pos.x;
  vec2 clip = (a_pos / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`

/**
 * One stroke pass into an offscreen texture, drawn on a narrow ribbon with
 * MAX blending so overlapping triangles on tight bends can't double-paint.
 * Used twice: the line itself (radius = strokeWidth / 2, with reveal heat)
 * and the glow source (radius = glow width / 2, no heat).
 */
export const STROKE_FS = `
precision highp float;
varying float v_s;
varying float v_side;
varying float v_cx;
uniform float u_front;
uniform float u_total;
uniform float u_trail;
uniform float u_heat;
uniform float u_heatMix;
uniform float u_radius;
uniform float u_halfW;
uniform float u_dpr;
uniform float u_xStart;
uniform float u_xSpan;
${PALETTE_GLSL}
void main() {
  // Distance to the drawn centreline segment [0, end] — round caps at both
  // ends and at the moving tip fall out of the same measure.
  float end = min(u_front, u_total);
  float across = abs(v_side) * u_halfW;
  float along = v_s < 0.0 ? -v_s : max(v_s - end, 0.0);
  float dist = length(vec2(along, across));
  // Same coverage ramp as a rasterised SVG stroke: 1 device px wide.
  float cov = clamp((u_radius - dist) * u_dpr + 0.5, 0.0, 1.0);

  // Reveal-only: white-hot trail and metallic sheen, zero once cooled.
  float heat = exp(-max(end - v_s, 0.0) / u_trail) * u_heat * u_heatMix;
  float h = clamp(heat, 0.0, 1.0);
  float sheen = mix(1.0, 0.85 + 0.25 * (-v_side), h);
  float t = clamp((v_cx - u_xStart) / u_xSpan, 0.0, 1.0);
  vec3 col = mix(palette(t), ${HOT}, h * 0.75) * sheen;
  gl_FragColor = vec4(col * cov, cov);
}`

/** Reveal-only additive bloom around the freshly drawn stretch (wide ribbon). */
export const BLOOM_FS = `
precision highp float;
varying float v_s;
varying float v_side;
uniform float u_front;
uniform float u_total;
uniform float u_trail;
uniform float u_heat;
uniform float u_halfW;
${PALETTE_GLSL}
void main() {
  float end = min(u_front, u_total);
  float across = abs(v_side) * u_halfW;
  float along = v_s < 0.0 ? -v_s : max(v_s - end, 0.0);
  float dist = length(vec2(along, across));
  float heat = exp(-max(end - v_s, 0.0) / u_trail) * u_heat;
  float b = exp(-(dist * dist) / (u_halfW * u_halfW * 0.06)) * heat;
  gl_FragColor = vec4(${HOT} * b, b);
}`

/** Full-canvas quad for the blur and composite passes. */
export const QUAD_VS = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`

/** One direction of a separable Gaussian — what feGaussianBlur computes. */
export const BLUR_FS = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_tex;
uniform vec2 u_step;
uniform float u_sigma;
void main() {
  float reach = ceil(u_sigma * 3.0);
  vec4 sum = vec4(0.0);
  float total = 0.0;
  for (int i = -48; i <= 48; i++) {
    float fi = float(i);
    if (abs(fi) > reach) {
      continue;
    }
    float w = exp(-0.5 * fi * fi / (u_sigma * u_sigma));
    sum += texture2D(u_tex, v_uv + u_step * fi) * w;
    total += w;
  }
  gl_FragColor = sum / total;
}`

/**
 * Stroke over glow, then hover — the same stack the SVG hand-off draws:
 * SeriesHoverDim(opacity) > [glow path, stroke path] + HighlightSegment.
 */
export const COMPOSITE_FS = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_core;
uniform sampler2D u_glow;
uniform vec2 u_res;
uniform float u_glowOpacity;
uniform float u_hover;
uniform vec2 u_seg;
uniform float u_segFade;
uniform float u_dim;
void main() {
  vec4 core = texture2D(u_core, v_uv);
  vec4 glow = texture2D(u_glow, v_uv) * u_glowOpacity * (1.0 - u_hover);
  vec4 line = core + glow * (1.0 - core.a);
  float x = v_uv.x * u_res.x;
  float inSegment =
    clamp((x - u_seg.x) / u_segFade, 0.0, 1.0) *
    clamp((u_seg.y - x) / u_segFade, 0.0, 1.0);
  gl_FragColor = line * mix(1.0, mix(u_dim, 1.0, inSegment), u_hover);
}`

/**
 * Stateless particles: each knows its spot on the line (`a_target`) and when
 * the front passes it (`a_s`), so position is a pure function of time.
 * Mode 0 flies in and lands there; mode 1 is born there and flies off.
 */
export const PARTICLE_VS = `
attribute vec2 a_target;
attribute float a_s;
attribute vec2 a_tan;
attribute vec4 a_rand;
attribute float a_when;
uniform vec2 u_res;
uniform float u_time;
uniform float u_delay;
uniform float u_duration;
uniform float u_spread;
uniform float u_dpr;
uniform float u_mode;
uniform vec2 u_life;
uniform vec2 u_speed;
uniform vec2 u_size;
uniform float u_backward;
uniform float u_gravity;
uniform float u_drag;
uniform float u_twinkle;
uniform float u_cooling;
varying float v_alpha;
varying float v_heat;
varying float v_s;

vec2 rotate(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

void hide() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 0.0;
}

void main() {
  float pass = u_delay + a_when * u_duration;
  float t = u_time - pass;
  float life = mix(u_life.x, u_life.y, a_rand.y);
  float twinkle = 1.0 - u_twinkle * (0.5 + 0.5 * sin(u_time * 18.0 + a_rand.w * 60.0));
  vec2 pos;

  if (u_mode < 0.5) {
    // Assemble: fly in from up-right, swirl, land, glow briefly.
    float flight = mix(0.55, 1.5, a_rand.x);
    if (t < -flight || t > life) { hide(); return; }
    float k = clamp((t + flight) / flight, 0.0, 1.0);
    float e = 1.0 - pow(1.0 - k, 3.0);
    vec2 offset = vec2(
      mix(0.15, 1.0, a_rand.z) * u_spread,
      -mix(-0.35, 1.0, a_rand.w) * u_spread * 0.85
    );
    offset = rotate(offset, (1.0 - e) * mix(-2.2, 2.2, a_rand.x));
    pos = a_target + offset * (1.0 - e);
    pos += vec2(
      sin(u_time * 3.1 + a_rand.y * 40.0),
      cos(u_time * 2.6 + a_rand.z * 40.0)
    ) * 7.0 * (1.0 - e);
    float landed = step(0.0, t);
    float afterglow = 1.0 - clamp(t / life, 0.0, 1.0);
    v_alpha = smoothstep(0.0, 0.3, k) * mix(1.0, afterglow, landed) * twinkle;
    v_heat = mix(e * e, afterglow, landed);
  } else {
    // Emit: born at the head, thrown off, cooling as it trails away.
    if (t < 0.0 || t > life) { hide(); return; }
    float angle = a_rand.z * 6.2831853;
    vec2 dir = normalize(mix(vec2(cos(angle), sin(angle)), -a_tan, u_backward) + 1e-4);
    float speed = mix(u_speed.x, u_speed.y, a_rand.x * a_rand.x) * (u_spread / 150.0);
    float travel = u_drag > 0.0 ? (1.0 - exp(-u_drag * t)) / u_drag : t;
    pos = a_target + dir * speed * travel + vec2(0.0, 0.5 * u_gravity * t * t);
    float fade = 1.0 - t / life;
    v_alpha = fade * fade * twinkle;
    v_heat = exp(-t * u_cooling);
  }

  v_s = a_s;
  gl_PointSize = mix(u_size.x, u_size.y, a_rand.w * a_rand.z) * (0.7 + 0.6 * v_heat) * u_dpr;
  vec2 clip = (pos / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`

export const PARTICLE_FS = `
precision highp float;
varying float v_alpha;
varying float v_heat;
varying float v_s;
${PALETTE_GLSL}
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv) * 2.0;
  float a = exp(-d * d * 3.5) * v_alpha;
  vec3 col = mix(palette(v_s), ${HOT}, v_heat * 0.6);
  gl_FragColor = vec4(col * a, a);
}`

/** The wand tip: a hot core, soft halo and a four-point glint. */
export const FLARE_VS = `
attribute vec2 a_pos;
uniform vec2 u_res;
uniform float u_size;
uniform float u_dpr;
void main() {
  vec2 clip = (a_pos / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = u_size * u_dpr;
}`

export const FLARE_FS = `
precision highp float;
uniform float u_alpha;
uniform float u_time;
uniform float u_tint;
${PALETTE_GLSL}
void main() {
  vec2 uv = (gl_PointCoord - 0.5) * 2.0;
  float d = length(uv);
  float core = exp(-d * d * 40.0);
  float halo = exp(-d * d * 5.0) * 0.55;
  float flicker = 0.85 + 0.15 * sin(u_time * 40.0);
  float rays = (exp(-abs(uv.y) * 28.0) + exp(-abs(uv.x) * 28.0)) * max(0.0, 1.0 - d) * 0.7;
  float a = clamp((core + halo + rays) * u_alpha * flicker, 0.0, 1.0);
  vec3 col = mix(palette(u_tint), ${HOT}, clamp(core * 2.0 + 0.4, 0.0, 1.0));
  gl_FragColor = vec4(col * a, a);
}`

/* -------------------------------------------------------------------------- */
/* WebGL helpers                                                              */
/* -------------------------------------------------------------------------- */
