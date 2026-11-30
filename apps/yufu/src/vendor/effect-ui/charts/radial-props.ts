import { Schema } from 'effect'

const number = Schema.optionalKey(Schema.Finite)
const string = Schema.optionalKey(Schema.String)
const boolean = Schema.optionalKey(Schema.Boolean)
const axis = Schema.Struct({
  showCircle: boolean,
  showTicks: boolean,
  valueTicks: Schema.optionalKey(Schema.Union([Schema.Natural, Schema.Array(Schema.Finite)])),
  valueTickFormat: Schema.optionalKey(
    Schema.Literals(['number', 'compact', 'percent', 'temperature']),
  ),
  tickStep: number,
  labelOrientation: Schema.optionalKey(Schema.Literals(['horizontal', 'radial', 'tangential'])),
})
export const RadialDotPattern = Schema.Struct({
  preset: Schema.optionalKey(Schema.Literals(['diagonal-up', 'diagonal-down', 'cross', 'dots'])),
  stroke: string,
  strokeWidth: number,
})
const dotBar = Schema.Struct({
  ghostDataKey: string,
  ghostColor: string,
  ghostOpacity: number,
  maxValue: number,
  layout: Schema.optionalKey(Schema.Literals(['grid', 'columns'])),
  rows: Schema.optionalKey(Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 60 }))),
  dotSize: number,
  ghostDotSize: number,
  rampExtent: number,
  fadedOpacity: number,
  patterns: Schema.optionalKey(Schema.Record(Schema.String, RadialDotPattern)),
  annotations: Schema.optionalKey(
    Schema.Array(
      Schema.Struct({
        index: Schema.Natural,
        label: Schema.String,
        color: string,
      }),
    ),
  ),
})
const bar = Schema.Struct({
  maxValue: number,
  fadedOpacity: number,
  gap: number,
  cornerRadius: number,
})
const ringBar = Schema.Struct({ cornerRadius: number, segmentGap: number, fadedOpacity: number })
const line = Schema.Struct({
  dataKey: Schema.String,
  maxValue: number,
  stroke: string,
  strokeOpacity: number,
  strokeWidth: number,
  dash: boolean,
  showMarkers: boolean,
  showNowMarker: boolean,
})
const area = Schema.Struct({
  dataKey: Schema.String,
  lowerDataKey: string,
  maxValue: number,
  fill: string,
  fillOpacity: number,
  curve: Schema.optionalKey(Schema.Literals(['catmullRom', 'basis', 'linear'])),
  ghostDataKey: string,
  stroke: string,
  strokeWidth: number,
})
const scrubber = Schema.Struct({
  variant: Schema.optionalKey(Schema.Literals(['solid', 'dashed', 'gradient'])),
  color: string,
})
export const RadialLayer = Schema.Union([
  Schema.Struct({ kind: Schema.Literal('axis'), props: axis }),
  Schema.Struct({ kind: Schema.Literal('dot-bar'), props: dotBar }),
  Schema.Struct({ kind: Schema.Literal('bar'), props: bar }),
  Schema.Struct({ kind: Schema.Literal('ring-bar'), props: ringBar }),
  Schema.Struct({ kind: Schema.Literal('line'), props: line }),
  Schema.Struct({ kind: Schema.Literal('area'), props: area }),
  Schema.Struct({ kind: Schema.Literal('scrubber'), props: scrubber }),
])
export const RadialAxis = (props: typeof axis.Type = {}) => ({ kind: 'axis', props }) as const
export const RadialDotBar = (props: typeof dotBar.Type = {}) =>
  ({ kind: 'dot-bar', props }) as const
export const RadialBar = (props: typeof bar.Type = {}) => ({ kind: 'bar', props }) as const
export const RadialRingBar = (props: typeof ringBar.Type = {}) =>
  ({ kind: 'ring-bar', props }) as const
export const RadialLine = (props: typeof line.Type) => ({ kind: 'line', props }) as const
export const RadialArea = (props: typeof area.Type) => ({ kind: 'area', props }) as const
export const RadialScrubber = (props: typeof scrubber.Type = {}) =>
  ({ kind: 'scrubber', props }) as const

export const RadialSeries = Schema.Struct({
  dataKey: Schema.String,
  label: string,
  color: string,
  opacity: number,
  rampFrom: number,
  emphasize: boolean,
})
const RadialCenter = Schema.Struct({
  dataKey: string,
  comparisonDataKey: string,
  comparisonLabel: string,
  labelDataKey: string,
  hoverLabelPrefix: string,
  hoverLabelSuffix: string,
  value: number,
  defaultLabel: string,
  prefix: string,
  suffix: string,
  unit: Schema.optionalKey(Schema.Literals(['number', 'compact', 'percent', 'temperature'])),
  detail: string,
  detailValueKey: string,
  detailTotalKey: string,
  detailSuffix: string,
})
export const RadialChartProps = Schema.Struct({
  id: Schema.String,
  ariaLabel: Schema.String,
  data: Schema.Array(
    Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Finite, Schema.Null])),
  ),
  series: Schema.Array(RadialSeries),
  layers: Schema.Array(RadialLayer),
  xDataKey: string,
  angleType: Schema.optionalKey(Schema.Literals(['clock', 'time', 'band'])),
  orientation: Schema.optionalKey(Schema.Literals(['radial', 'angular'])),
  startAngle: number,
  endAngle: number,
  fitArc: boolean,
  trackNow: boolean,
  nowIndex: Schema.optionalKey(Schema.Natural),
  maxValue: Schema.optionalKey(Schema.Union([Schema.Finite, Schema.Literals(['auto', 'stacked'])])),
  minValue: Schema.optionalKey(Schema.Union([Schema.Finite, Schema.Literal('auto')])),
  valueKeys: Schema.optionalKey(Schema.Array(Schema.String)),
  niceValues: boolean,
  ringGap: number,
  maxWidth: number,
  animate: boolean,
  hoveredIndex: Schema.optionalKey(Schema.NullOr(Schema.Natural)),
  layout: Schema.optionalKey(
    Schema.Struct({
      center: number,
      tickInner: number,
      tickMinorOuter: number,
      tickMajorOuter: number,
      bandInner: number,
      bandOuter: number,
      scrubberOuter: number,
      axisLabel: number,
    }),
  ),
  center: Schema.optionalKey(RadialCenter),
  legend: Schema.optionalKey(Schema.Struct({ showValues: boolean, suffix: string })),
})
export type RadialChartProps = typeof RadialChartProps.Type
export type RadialLayer = typeof RadialLayer.Type
export type RadialSeries = typeof RadialSeries.Type
