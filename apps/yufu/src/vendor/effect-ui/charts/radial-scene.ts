import { arc, areaRadial, curveBasis, curveCatmullRom, curveLinear, lineRadial } from 'd3-shape'
import {
  createRadialScale,
  defaultRadialLayout,
  degreesToRadians,
  isFullArc,
  niceRadialDomain,
  polarToCartesian,
  radialArcBounds,
  radialNumberAt,
  radialTimeOf,
  TAU,
} from './radial-geometry'
import {
  computeRadialDotGrid,
  createRadialRowScale,
  stackRadialRows,
} from './radial-dot-bar-layout'
import type { RadialChartProps, RadialDotPattern, RadialLayer, RadialSeries } from './radial-props'

export const radialSeriesColor = (series: RadialSeries, index: number) =>
  series.color ?? `var(--chart-${(index % 5) + 1})`

export function radialScene(props: RadialChartProps) {
  const radius = Math.max(1, (props.maxWidth ?? 640) / 2)
  const layout = { ...defaultRadialLayout, ...props.layout }
  const start = degreesToRadians(props.startAngle ?? 0)
  const end = props.endAngle === undefined ? start + TAU : degreesToRadians(props.endAngle)
  const span = Math.max(-TAU, Math.min(TAU, end - start))
  const actualEnd = start + span
  const count = props.data.length
  const step = span / Math.max(1, count)
  const full = isFullArc(start, actualEnd)
  const inner = radius * layout.bandInner
  const outer = radius * layout.bandOuter
  const angular = props.orientation === 'angular'
  const category = props.xDataKey ?? 'time'
  const track = props.trackNow ?? (props.angleType ?? 'clock') === 'clock'
  const future = props.data.map(
    (row) => track && props.series.every((item) => radialNumberAt(row, item.dataKey) === null),
  )
  const now = Math.min(
    count - 1,
    props.nowIndex ?? props.data.findLastIndex((_, index) => !future[index]),
  )
  const keys = [
    ...new Set([...props.series.map(({ dataKey }) => dataKey), ...(props.valueKeys ?? [])]),
  ]
  const summaries = props.data.map((row) => keys.flatMap((key) => radialNumberAt(row, key) ?? []))
  const values = summaries.flat()
  const lower = props.minValue === 'auto' ? Math.min(...values) : (props.minValue ?? 0)
  const automaticMax = typeof props.maxValue !== 'number'
  const upper =
    typeof props.maxValue === 'number'
      ? props.maxValue
      : props.maxValue === 'auto'
        ? Math.max(...values)
        : Math.max(...summaries.map((list) => list.reduce((a, b) => a + Math.max(0, b), 0)))
  const min = Number.isFinite(lower) ? lower : 0
  const max = Number.isFinite(upper) && upper > min ? upper : min + 1
  const domain: [number, number] =
    automaticMax && props.niceValues !== false ? niceRadialDomain([min, max]) : [min, max]
  const valueScale = createRadialScale({
    innerRadius: inner,
    outerRadius: outer,
    minValue: domain[0],
    maxValue: domain[1],
  })
  const valueToAngle = (value: number) =>
    start + Math.max(0, Math.min(1, (value - domain[0]) / (domain[1] - domain[0]))) * span
  const ringStep = (outer - inner) / Math.max(1, count)
  const ringGap = ringStep * Math.max(0, Math.min(0.95, props.ringGap ?? 0.3))
  const ringBand = (index: number) => {
    const low = inner + index * ringStep + ringGap / 2
    const high = inner + (index + 1) * ringStep - ringGap / 2
    return { inner: low, outer: high, center: (low + high) / 2 }
  }
  const bounds =
    props.fitArc !== false && !full
      ? radialArcBounds(start, actualEnd)
      : { minX: -1, minY: -1, maxX: 1, maxY: 1 }
  const viewBox = {
    x: bounds.minX * radius,
    y: bounds.minY * radius,
    width: Math.max(1, (bounds.maxX - bounds.minX) * radius),
    height: Math.max(1, (bounds.maxY - bounds.minY) * radius),
  }
  const label = (index: number) => {
    const value = props.data[index]?.[category]
    const date = props.angleType === 'time' ? radialTimeOf(value) : null
    return date === null
      ? String(value ?? '')
      : new Intl.DateTimeFormat('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        }).format(date)
  }
  const totals = Object.fromEntries(
    props.series.map(({ dataKey }) => [
      dataKey,
      props.data.reduce(
        (sum, row, index) => sum + (future[index] ? 0 : (radialNumberAt(row, dataKey) ?? 0)),
        0,
      ),
    ]),
  )
  return {
    props,
    radius,
    layout,
    start,
    end: actualEnd,
    domain,
    span,
    count,
    step,
    full,
    inner,
    outer,
    angular,
    future,
    now,
    totals,
    viewBox,
    valueScale,
    valueToAngle,
    ringBand,
    label,
    binStart: (index: number) => start + step * index,
    binAngle: (index: number) => start + step * (index + 0.5),
  }
}

export type RadialScene = ReturnType<typeof radialScene>

interface Mark {
  readonly key: string
  readonly color: string
  readonly bin?: number
  readonly series?: number
  readonly opacity: number
}
export type RadialMark =
  | (Mark & { kind: 'path'; d: string; stroke?: string; strokeWidth?: number; dash?: string })
  | (Mark & {
      kind: 'dot'
      x: number
      y: number
      r: number
      pattern?: typeof RadialDotPattern.Type
    })
  | (Mark & { kind: 'label'; x: number; y: number; text: string })
  | (Mark & { kind: 'cursor'; radii: ReadonlyArray<number | null> })

type Layer<Kind extends RadialLayer['kind']> = Extract<RadialLayer, { kind: Kind }>['props']
const arcPath = arc<{
  innerRadius: number
  outerRadius: number
  startAngle: number
  endAngle: number
}>()
const wedge = (
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number,
  corner = 0,
) => arcPath.cornerRadius(corner)({ innerRadius, outerRadius, startAngle, endAngle }) ?? ''

function stackedValue(scene: RadialScene, index: number) {
  return scene.props.series.reduce(
    (sum, item) => sum + Math.max(0, radialNumberAt(scene.props.data[index], item.dataKey) ?? 0),
    0,
  )
}

function bandScale(scene: RadialScene, maximum: number | undefined) {
  if (maximum === undefined) return scene.valueScale
  return createRadialScale({
    innerRadius: scene.inner,
    outerRadius: scene.outer,
    minValue: scene.domain[0],
    maxValue: maximum,
  })
}

export function radialBars(
  scene: RadialScene,
  layer: Layer<'bar'> | Layer<'ring-bar'>,
  angular: boolean,
): RadialMark[] {
  const output: RadialMark[] = []
  const bar = 'maxValue' in layer ? layer : undefined
  const ring = 'segmentGap' in layer ? layer : undefined
  const scale = bandScale(scene, bar?.maxValue)
  scene.props.data.forEach((row, bin) => {
    let total = scene.domain[0]
    const band = scene.ringBand(bin)
    if (angular)
      output.push({
        kind: 'path',
        key: `track-${bin}`,
        color: 'var(--muted)',
        opacity: 0.45,
        bin,
        d: wedge(band.inner, band.outer, scene.start, scene.end, layer.cornerRadius ?? 3),
      })
    scene.props.series.forEach((series, index) => {
      const value = radialNumberAt(row, series.dataKey) ?? 0
      if (value <= 0) return
      const previous = total
      total += value
      const gap = (Math.abs(scene.step) * (bar?.gap ?? 0.12)) / 2
      const sign = Math.sign(scene.span)
      const start = scene.binStart(bin) + gap * sign
      const end = scene.binStart(bin + 1) - gap * sign
      const angularGap = (sign * (ring?.segmentGap ?? 0)) / Math.max(1, band.center) / 2
      output.push({
        kind: 'path',
        key: `bar-${bin}-${index}`,
        bin,
        series: index,
        color: radialSeriesColor(series, index),
        opacity: series.opacity ?? 1,
        d: angular
          ? wedge(
              band.inner,
              band.outer,
              scene.valueToAngle(previous) + angularGap,
              scene.valueToAngle(total) - angularGap,
              layer.cornerRadius ?? 0,
            )
          : wedge(scale(previous), scale(total), start, end, layer.cornerRadius ?? 1),
      })
    })
  })
  return output
}

export function radialDots(scene: RadialScene, layer: Layer<'dot-bar'>): RadialMark[] {
  const rows = layer.rows ?? 14
  const spacing = (scene.outer - scene.inner) / Math.max(1, rows)
  if (spacing <= 0) return []
  const slots = computeRadialDotGrid({
    binCount: scene.count,
    baseRadius: scene.inner,
    spacing,
    rows,
    layout: layer.layout ?? 'grid',
  })
  const ghost = (index: number) =>
    layer.ghostDataKey === undefined
      ? 0
      : (radialNumberAt(scene.props.data[index], layer.ghostDataKey) ?? 0)
  const max =
    layer.maxValue ??
    scene.props.data.reduce(
      (maximum, _, index) =>
        Math.max(maximum, scene.future[index] ? ghost(index) : stackedValue(scene, index)),
      1,
    )
  const toRows = createRadialRowScale({ maxValue: max, baseRadius: scene.inner, spacing, rows })
  const output: RadialMark[] = slots.flatMap((dots, bin) => {
    const raw = scene.props.series.map(
      (entry) => radialNumberAt(scene.props.data[bin], entry.dataKey) ?? 0,
    )
    const ends = stackRadialRows(raw, toRows, rows)
    const last = ends.at(-1) ?? 0
    const ghostCount = scene.future[bin] ? toRows(ghost(bin)) : 0
    return dots.flatMap((dot, index) => {
      const seriesIndex = dot.row >= last ? -1 : ends.findIndex((end) => dot.row < end)
      const series = scene.props.series[seriesIndex]
      if (series === undefined && dot.row >= ghostCount) return []
      const angle = scene.start + (dot.angle * scene.span) / TAU
      const { x, y } = polarToCartesian(angle, dot.radius)
      const ramp = series?.rampFrom ?? 1
      const pattern = layer.patterns?.[series?.dataKey ?? 'ghost']
      const diameter =
        spacing * (series === undefined ? (layer.ghostDotSize ?? 0.26) : (layer.dotSize ?? 0.44))
      const progress = Math.min(1, dot.row / Math.max(1, rows * (layer.rampExtent ?? 0.5)))
      return [
        {
          kind: 'dot' as const,
          key: `dot-${bin}-${index}`,
          bin,
          ...(series === undefined ? {} : { series: seriesIndex }),
          x,
          y,
          r: Math.max(0, diameter / 2 - (pattern && pattern.stroke !== 'none' ? 0.5 : 0)),
          color:
            series === undefined
              ? (layer.ghostColor ?? 'var(--foreground)')
              : radialSeriesColor(series, seriesIndex),
          opacity:
            series === undefined
              ? (layer.ghostOpacity ?? 0.22)
              : (series.opacity ?? 1) * (ramp + (1 - ramp) * progress),
          ...(pattern === undefined ? {} : { pattern }),
        },
      ]
    })
  })
  for (const annotation of layer.annotations ?? []) {
    const angle = scene.binAngle(annotation.index)
    const point = polarToCartesian(angle, scene.radius * 0.89)
    output.push({
      kind: 'label',
      key: `annotation-${annotation.index}`,
      text: annotation.label,
      x: point.x,
      y: point.y,
      color: annotation.color ?? 'var(--chart-label)',
      opacity: 1,
    })
  }
  return output
}

const curves = { catmullRom: curveCatmullRom, basis: curveBasis, linear: curveLinear }

export function radialSeriesMarks(
  scene: RadialScene,
  layerSpec: Extract<RadialLayer, { kind: 'area' | 'line' }>,
): RadialMark[] {
  const layer = layerSpec.props
  const series = scene.props.series.findIndex((item) => item.dataKey === layer.dataKey)
  const own = scene.props.series[series]
  const defaultColor =
    own === undefined ? 'var(--chart-foreground-muted)' : radialSeriesColor(own, series)
  const scale = bandScale(scene, layer.maxValue)
  const data = scene.props.data.map((row, index) => {
    let value = radialNumberAt(row, layer.dataKey)
    let lower = scene.domain[0]
    if ('lowerDataKey' in layer && layer.lowerDataKey !== undefined)
      lower = radialNumberAt(row, layer.lowerDataKey) ?? lower
    if (value === null && 'ghostDataKey' in layer && layer.ghostDataKey !== undefined)
      value = radialNumberAt(row, layer.ghostDataKey)
    return { angle: scene.binAngle(index), value, lower }
  })
  const first = data[0]
  const wraps = scene.full && first !== undefined && data.every((point) => point.value !== null)
  if (wraps) data.push({ ...first, angle: first.angle + scene.span })
  if (layerSpec.kind === 'area') {
    const layer = layerSpec.props
    const curve = layer.curve ?? 'catmullRom'
    const area = areaRadial<(typeof data)[number]>()
      .angle((point) => point.angle)
      .defined((point) => point.value !== null)
      .innerRadius((point) => scale(point.lower))
      .outerRadius((point) => scale(point.value ?? 0))
      .curve(curves[curve])(data)
    return [
      {
        kind: 'path',
        key: 'area',
        d: area ?? '',
        color: layer.fill ?? defaultColor,
        opacity: layer.fillOpacity ?? 0.22,
        ...(layer.stroke === undefined
          ? {}
          : { stroke: layer.stroke, strokeWidth: layer.strokeWidth ?? 1 }),
        ...(series < 0 ? {} : { series }),
      },
    ]
  }
  const lineProps = layerSpec.props
  const line = lineRadial<(typeof data)[number]>()
    .angle((point) => point.angle)
    .defined((point) => point.value !== null)
    .radius((point) => scale(point.value ?? 0))
    .curve(curveCatmullRom)(data)
  const result: RadialMark[] = [
    {
      kind: 'path',
      key: 'line',
      d: line ?? '',
      color: 'none',
      opacity: lineProps.strokeOpacity ?? 1,
      stroke: lineProps.stroke ?? defaultColor,
      strokeWidth: lineProps.strokeWidth ?? 2,
      ...(lineProps.dash ? { dash: '4 4' } : {}),
      ...(series < 0 ? {} : { series }),
    },
  ]
  if (lineProps.showMarkers !== false)
    result.push({
      kind: 'cursor',
      key: 'cursor',
      color: lineProps.stroke ?? defaultColor,
      opacity: 1,
      radii: data.slice(0, scene.count).map(({ value }) => (value === null ? null : scale(value))),
    })
  const current = data[scene.now]
  if ((lineProps.showNowMarker ?? !wraps) && current?.value != null) {
    const point = polarToCartesian(current.angle, scale(current.value))
    result.push({ kind: 'dot', key: 'current', ...point, r: 3, opacity: 1, color: defaultColor })
  }
  return result
}
