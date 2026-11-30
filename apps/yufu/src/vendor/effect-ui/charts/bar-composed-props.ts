import { Band, Weekends, Deadline, TrendLine } from './guide-props'
import { Schema } from 'effect'
import { TimeSeriesReferenceArea, TimeSeriesTooltipRow, TimeSeriesUnit } from './time-series-props'

const optionalNumber = Schema.optionalKey(Schema.Finite)
const optionalString = Schema.optionalKey(Schema.String)
const optionalBoolean = Schema.optionalKey(Schema.Boolean)
const unit = Schema.optionalKey(TimeSeriesUnit)
const seriesFields = {
  dataKey: Schema.String,
  label: optionalString,
  unit,
  fill: optionalString,
  stroke: optionalString,
  yAxisId: Schema.optionalKey(Schema.Union([Schema.String, Schema.Finite])),
  animate: optionalBoolean,
  fadedOpacity: optionalNumber,
}
const layer = <const Kind extends string, Fields extends Schema.Struct.Fields>(
  kind: Kind,
  fields: Fields,
) => Schema.Struct({ kind: Schema.Literal(kind), props: Schema.Struct(fields) })
const Axis = {
  domain: Schema.optionalKey(Schema.Tuple([Schema.Finite, Schema.Finite])),
  yAxisId: Schema.optionalKey(Schema.Union([Schema.String, Schema.Finite])),
  orientation: Schema.optionalKey(Schema.Literals(['left', 'right'])),
  numTicks: optionalNumber,
  formatLargeNumbers: optionalBoolean,
  unit,
}
const Spring = Schema.Struct({
  stiffness: optionalNumber,
  damping: optionalNumber,
  mass: optionalNumber,
})
const commonLayers = [
  Schema.Struct({ kind: Schema.Literal('weekends'), props: Weekends }),
  Schema.Struct({ kind: Schema.Literal('deadline'), props: Deadline }),
  Schema.Struct({ kind: Schema.Literal('trendLine'), props: TrendLine }),
  layer('grid', {
    horizontal: optionalBoolean,
    vertical: optionalBoolean,
    stroke: optionalString,
    strokeDasharray: optionalString,
    loadingStroke: optionalString,
    strokeOpacity: optionalNumber,
    strokeWidth: optionalNumber,
    numTicksRows: optionalNumber,
    numTicksColumns: optionalNumber,
    rowTickValues: Schema.optionalKey(Schema.Array(Schema.Finite)),
    highlightRowValues: Schema.optionalKey(Schema.Array(Schema.Finite)),
    highlightRowStroke: optionalString,
    highlightRowStrokeOpacity: optionalNumber,
    highlightRowStrokeWidth: optionalNumber,
    highlightRowStrokeDasharray: optionalString,
    fadeHorizontal: optionalBoolean,
    fadeVertical: optionalBoolean,
    hideHorizontalEdgeLines: optionalBoolean,
    hideVerticalEdgeLines: optionalBoolean,
    shimmer: optionalBoolean,
    shimmerStroke: optionalString,
    shimmerLength: optionalNumber,
    shimmerSpeed: optionalNumber,
    shimmerSync: optionalBoolean,
  }),
  layer('yAxis', Axis),
  layer('xAxis', {
    numTicks: optionalNumber,
    tickerHalfWidth: optionalNumber,
    tickMode: Schema.optionalKey(Schema.Literals(['domain', 'data'])),
  }),
  layer('tooltip', {
    titleDataKey: optionalString,
    detailDataKey: optionalString,
    includeDetail: optionalBoolean,
    rows: Schema.optionalKey(Schema.Array(TimeSeriesTooltipRow)),
    showDots: optionalBoolean,
    dotSize: optionalNumber,
    dotStrokeWidth: optionalNumber,
    showDatePill: optionalBoolean,
    showCrosshair: optionalBoolean,
    dotVariant: Schema.optionalKey(Schema.Literals(['dot', 'ring'])),
    dotRadiusFraction: optionalNumber,
    dotScale: optionalNumber,
    dotColor: optionalString,
    indicatorColor: optionalString,
    indicatorDasharray: optionalString,
    indicatorFadeEdges: Schema.optionalKey(Schema.Literals(['both', 'none', 'top', 'bottom'])),
    indicatorFadeLength: optionalNumber,
    indicatorWidth: Schema.optionalKey(
      Schema.Union([Schema.Finite, Schema.Literals(['line', 'thin', 'medium', 'thick'])]),
    ),
    className: optionalString,
    backgroundColor: optionalString,
    matchCrosshair: optionalBoolean,
    damping: optionalNumber,
    springConfig: Schema.optionalKey(Spring),
    boxSpringConfig: Schema.optionalKey(Spring),
  }),
  layer('gradient', {
    id: Schema.String,
    type: Schema.Literals(['linear', 'radial']),
    x1: optionalNumber,
    y1: optionalNumber,
    x2: optionalNumber,
    y2: optionalNumber,
    cx: optionalNumber,
    cy: optionalNumber,
    r: optionalNumber,
    fx: optionalNumber,
    fy: optionalNumber,
    stops: Schema.Array(
      Schema.Struct({ offset: Schema.Finite, color: Schema.String, opacity: optionalNumber }),
    ),
  }),
] as const
const lineFields = {
  ...seriesFields,
  catmullRomAlpha: Schema.optionalKey(
    Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 })),
  ),
  strokeWidth: optionalNumber,
  fillOpacity: optionalNumber,
  showMarkers: optionalBoolean,
  fadeEdges: Schema.optionalKey(Schema.Union([Schema.Boolean, Schema.Literals(['left', 'right'])])),
  showHighlight: optionalBoolean,
  showLine: optionalBoolean,
  gradientToOpacity: optionalNumber,
  gradientSpan: optionalNumber,
  dashFromIndex: optionalNumber,
  dashArray: optionalString,
  loading: optionalBoolean,
  loadingStroke: optionalString,
  loadingStrokeOpacity: optionalNumber,
  loadingPulseMode: Schema.optionalKey(Schema.Literals(['loop', 'exit', 'enter'])),
  markers: Schema.optionalKey(
    Schema.Struct({
      fill: optionalString,
      stroke: optionalString,
      strokeWidth: optionalNumber,
      ringGap: optionalNumber,
      outlineWidth: optionalNumber,
      outlineColor: optionalString,
      radius: optionalNumber,
      fadeOnHover: optionalBoolean,
      inactiveOpacity: optionalNumber,
      inactiveBlur: optionalNumber,
      enterBlur: optionalNumber,
      showActiveHighlight: optionalBoolean,
    }),
  ),
  loadingStyle: Schema.optionalKey(Schema.Literals(['pulse', 'sweep'])),
}
export const BarLayer = Schema.Union([
  ...commonLayers,
  layer('referenceArea', {
    y1: optionalNumber,
    y2: optionalNumber,
    yAxisId: Axis.yAxisId,
    fill: optionalString,
    fillOpacity: optionalNumber,
    stroke: optionalString,
    strokeWidth: optionalNumber,
    strokeStyle: TimeSeriesReferenceArea.fields.strokeStyle,
    strokeDasharray: optionalString,
    axisLabelColor: optionalString,
  }),
  layer('bar', {
    ...seriesFields,
    lineCap: Schema.optionalKey(Schema.Union([Schema.Literals(['round', 'butt']), Schema.Finite])),
    animationType: Schema.optionalKey(Schema.Literals(['grow', 'fade'])),
    staggerDelay: optionalNumber,
    stackGap: optionalNumber,
    groupGap: optionalNumber,
    perspective: optionalBoolean,
    minBarHeight: optionalNumber,
  }),
  layer('barSquares', {
    ...seriesFields,
    squareGap: optionalNumber,
    squareRadius: optionalNumber,
    squareFit: optionalBoolean,
    useGradient: optionalBoolean,
    patternPreset: Schema.optionalKey(Schema.Literal('diagonal')),
    gradientStops: Schema.optionalKey(
      Schema.Array(Schema.Struct({ offset: Schema.Finite, color: Schema.String })),
    ),
    staggerDelay: optionalNumber,
    groupGap: optionalNumber,
  }),
  layer('barColumnTrack', {
    fill: optionalString,
    opacity: optionalNumber,
    squareGap: optionalNumber,
    squareRadius: optionalNumber,
    squareFit: optionalBoolean,
    groupGap: optionalNumber,
    staggerDelay: optionalNumber,
  }),
  layer('barXAxis', {
    type: Schema.optionalKey(Schema.Literals(['category', 'number'])),
    unit,
    tickerHalfWidth: optionalNumber,
    showAllLabels: optionalBoolean,
    maxLabels: optionalNumber,
  }),
  layer('barYAxis', { showAllLabels: optionalBoolean, maxLabels: optionalNumber }),
  layer('barDepthProvider', { groundShadow: optionalNumber, minBarHeight: optionalNumber }),
  layer('barDepthBack', { dataKey: Schema.String, color: optionalString }),
  layer('barDepthFront', { dataKey: Schema.String }),
  layer('barPulse', {
    dataKey: Schema.String,
    activeIndex: optionalNumber,
    pulsePaused: optionalBoolean,
  }),
])
export const ComposedLayer = Schema.Union([
  Schema.Struct({ kind: Schema.Literal('band'), props: Band }),
  ...commonLayers,
  layer('referenceArea', { ...TimeSeriesReferenceArea.fields, axisLabelColor: optionalString }),
  layer('line', lineFields),
  layer('area', lineFields),
  layer('seriesBar', { ...seriesFields, radius: optionalNumber }),
])
const base = {
  id: Schema.String,
  data: Schema.Array(
    Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Finite, Schema.Null])),
  ),
  ariaLabel: Schema.String,
  ariaDescription: optionalString,
  width: optionalNumber,
  responsive: Schema.optionalKey(Schema.Boolean),
  aspectRatio: Schema.optionalKey(Schema.Finite.check(Schema.isGreaterThan(0))),
  height: optionalNumber,
  xDataKey: optionalString,
  unit,
  secondaryUnit: unit,
  yDomain: Schema.optionalKey(Schema.Tuple([Schema.Finite, Schema.Finite])),
  margin: Schema.optionalKey(
    Schema.Struct({
      top: optionalNumber,
      right: optionalNumber,
      bottom: optionalNumber,
      left: optionalNumber,
    }),
  ),
  status: Schema.optionalKey(Schema.Literals(['ready', 'loading'])),
  animationDuration: optionalNumber,
  revealSignature: optionalString,
  yDomainTween: optionalBoolean,
  yDomainTweenDuration: optionalNumber,
  stacked: optionalBoolean,
  stackGap: optionalNumber,
  barGap: optionalNumber,
  legendHoveredIndex: Schema.optionalKey(Schema.NullOr(Schema.Natural)),
}
export const BarChartProps = Schema.Struct({
  ...base,
  layers: Schema.Array(BarLayer),
  hoverIndicator: optionalBoolean,
  orientation: Schema.optionalKey(Schema.Literals(['vertical', 'horizontal'])),
  barWidth: optionalNumber,
  missingValues: Schema.optionalKey(Schema.Literal('gap')),
  squareSnap: Schema.optionalKey(
    Schema.Struct({ squareGap: Schema.Finite, groupGap: optionalNumber, fit: optionalBoolean }),
  ),
})
export type BarChartProps = typeof BarChartProps.Type
export const ComposedChartProps = Schema.Struct({
  ...base,
  layers: Schema.Array(ComposedLayer),
  xDomain: Schema.optionalKey(Schema.Tuple([Schema.Finite, Schema.Finite])),
  barSize: optionalNumber,
  maxBarSize: optionalNumber,
})
export type ComposedChartProps = typeof ComposedChartProps.Type

export const CartesianPhase = Schema.Literals([
  'loading',
  'exiting',
  'gridTweenReady',
  'revealing',
  'ready',
  'exitingReady',
  'gridTweenLoading',
  'revealingLoading',
])
export const CartesianFact = Schema.Struct({
  index: Schema.NullOr(Schema.Int),
  phase: CartesianPhase,
})
export type CartesianFact = typeof CartesianFact.Type
