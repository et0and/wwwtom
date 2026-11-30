/* @license Derived from Bklit UI 76299da. MIT. See NOTICE. */
export const PARTICLE_STRIDE = 10
export const RIBBON_STRIDE = 5
const MAX_PARTICLES = 14_000

function seededRandom(seed: number) {
  let state = seed
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296
    return state / 4_294_967_296
  }
}

export type Bezier = readonly [number, number, number, number]

/** The universal chart reveal — `DEFAULT_CHART_ENTER_TRANSITION`. */
export const DEFAULT_EASE: Bezier = [0.85, 0, 0.15, 1]

function bezierAxis(p1: number, p2: number, t: number): number {
  const u = 1 - t
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t
}

/** Solve `axis(t) = value` by bisection (both axes are monotonic for valid easings). */
function solveBezier(p1: number, p2: number, value: number): number {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2
    if (bezierAxis(p1, p2, mid) < value) {
      lo = mid
    } else {
      hi = mid
    }
  }
  return (lo + hi) / 2
}

/** Eased progress (fraction of line drawn) at a time fraction. */
export function easeAt([x1, y1, x2, y2]: Bezier, time: number): number {
  return bezierAxis(y1, y2, solveBezier(x1, x2, time))
}

/** Time fraction at which the eased front reaches `progress`. */
export function timeAtProgress([x1, y1, x2, y2]: Bezier, progress: number): number {
  return bezierAxis(x1, x2, solveBezier(y1, y2, progress))
}

/* -------------------------------------------------------------------------- */
/* Geometry                                                                   */
/* -------------------------------------------------------------------------- */

export interface LineSamples {
  /** Interleaved x, y pairs in canvas px (1px steps along the path). */
  points: Float32Array
  /** Arc length at each sample. */
  lengths: Float32Array
  total: number
  /** Plot left / right edges in canvas px — the reveal sweeps between them. */
  xStart: number
  xEnd: number
}

export function sampleLine(
  path: SVGPathElement,
  xStart: number,
  plotWidth: number,
  matrix: DOMMatrix | null,
): LineSamples | null {
  const total = path.getTotalLength()
  if (!(total > 1)) {
    return null
  }
  const count = Math.ceil(total) + 1
  const points = new Float32Array(count * 2)
  const lengths = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const at = Math.min(i, total)
    const p = path.getPointAtLength(at)
    points[i * 2] = matrix === null ? p.x : matrix.a * p.x + matrix.c * p.y + matrix.e
    points[i * 2 + 1] = matrix === null ? p.y : matrix.b * p.x + matrix.d * p.y + matrix.f
    lengths[i] = at
  }
  return {
    points,
    lengths,
    total,
    xStart,
    xEnd: xStart + Math.max(plotWidth, 1),
  }
}

export function pointAt(samples: LineSamples, length: number): [number, number] {
  const last = samples.lengths.length - 1
  const i = Math.min(last, Math.max(0, Math.round(length)))
  return [samples.points[i * 2] ?? 0, samples.points[i * 2 + 1] ?? 0]
}

/** 0–1 position of sample `i` across the plot width. */
function xFraction(samples: LineSamples, i: number): number {
  const x = samples.points[i * 2] ?? samples.xStart
  const span = samples.xEnd - samples.xStart
  return Math.min(Math.max((x - samples.xStart) / span, 0), 1)
}

/**
 * Arc length where the line crosses `fraction` of the plot width, so every
 * series reaches each date at the same moment — like the chart's clip reveal.
 */
export function lengthAtXFraction(samples: LineSamples, fraction: number): number {
  const target = samples.xStart + fraction * (samples.xEnd - samples.xStart)
  let lo = 0
  let hi = samples.lengths.length - 1
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if ((samples.points[mid * 2] ?? 0) < target) {
      lo = mid + 1
    } else {
      hi = mid
    }
  }
  return samples.lengths[lo] ?? samples.total
}

function tangentAt(samples: LineSamples, i: number): [number, number] {
  const n = samples.lengths.length
  const a = Math.max(0, i - 2)
  const b = Math.min(n - 1, i + 2)
  const dx = (samples.points[b * 2] ?? 0) - (samples.points[a * 2] ?? 0)
  const dy = (samples.points[b * 2 + 1] ?? 0) - (samples.points[a * 2 + 1] ?? 0)
  const len = Math.hypot(dx, dy) || 1
  return [dx / len, dy / len]
}

/**
 * Triangle strip: two vertices per sample — [x, y, s, side, centreline x] — plus one
 * extension at each end (s < 0, s > total) for the fragment shader's round caps.
 */
export function buildRibbon(samples: LineSamples, halfWidth: number): Float32Array {
  const n = samples.lengths.length
  const out = new Float32Array((n + 2) * 2 * RIBBON_STRIDE)
  const write = (slot: number, x: number, y: number, [tx, ty]: [number, number], s: number) => {
    for (const [j, side] of [
      [0, -1],
      [1, 1],
    ] as const) {
      const o = (slot * 2 + j) * RIBBON_STRIDE
      out[o] = x - ty * side * halfWidth
      out[o + 1] = y + tx * side * halfWidth
      out[o + 2] = s
      out[o + 3] = side
      out[o + 4] = x
    }
  }
  const first = tangentAt(samples, 0)
  const last = tangentAt(samples, n - 1)
  const x0 = samples.points[0] ?? 0
  const y0 = samples.points[1] ?? 0
  write(0, x0 - first[0] * halfWidth, y0 - first[1] * halfWidth, first, -halfWidth)
  for (let i = 0; i < n; i++) {
    write(
      i + 1,
      samples.points[i * 2] ?? 0,
      samples.points[i * 2 + 1] ?? 0,
      tangentAt(samples, i),
      samples.lengths[i] ?? 0,
    )
  }
  const xn = samples.points[(n - 1) * 2] ?? 0
  const yn = samples.points[(n - 1) * 2 + 1] ?? 0
  write(n + 1, xn + last[0] * halfWidth, yn + last[1] * halfWidth, last, samples.total + halfWidth)
  return out
}

export function buildParticles(
  samples: LineSamples,
  density: number,
  strokeWidth: number,
  timeAt: (progress: number) => number,
): Float32Array {
  const count = Math.min(MAX_PARTICLES, Math.max(1, Math.round(samples.total * density)))
  const random = seededRandom(73_313)
  const out = new Float32Array(count * PARTICLE_STRIDE)
  const last = samples.lengths.length - 1
  for (let p = 0; p < count; p++) {
    const s = random()
    const i = Math.min(last, Math.round(s * last))
    const [tx, ty] = tangentAt(samples, i)
    const across = (random() - 0.5) * strokeWidth * 1.6
    const o = p * PARTICLE_STRIDE
    out[o] = (samples.points[i * 2] ?? 0) - ty * across
    out[o + 1] = (samples.points[i * 2 + 1] ?? 0) + tx * across
    // Colour position — x across the plot, matching the line's gradient.
    out[o + 2] = xFraction(samples, i)
    out[o + 3] = tx
    out[o + 4] = ty
    out[o + 5] = random()
    out[o + 6] = random()
    out[o + 7] = random()
    out[o + 8] = random()
    // When the eased front reaches this particle's x, as a fraction of the reveal.
    out[o + 9] = timeAt(xFraction(samples, i))
  }
  return out
}
