import { Schema } from 'effect'
import { Band, Weekends, Deadline, TrendLine } from './guide-props'
import { resolvedSeries } from './time-series-format'

const number = Schema.optionalKey(Schema.Finite)
const string = Schema.optionalKey(Schema.String)
const boolean = Schema.optionalKey(Schema.Boolean)
const axisId = Schema.optionalKey(Schema.Union([Schema.String, Schema.Finite]))
const domain = Schema.optionalKey(Schema.Tuple([Schema.Finite, Schema.Finite]))

/** Date stays numeric for existing consumers; named metadata survives encode/hydrate. */
export const ChartPoint = Schema.StructWithRest(
  Schema.Struct({
    date: Schema.Finite,
    category: string,
    detail: string,
  }),
  [Schema.Record(Schema.String, Schema.Union([Schema.Finite, Schema.String, Schema.Null]))],
)
export type ChartPoint = typeof ChartPoint.Type
export const TimeSeriesUnit = Schema.Literals([
  'number',
  'percent',
  'currency',
  'credits',
  'tokens',
  'users',
  'requests',
  'creditsPerUser',
])
export type TimeSeriesUnit = typeof TimeSeriesUnit.Type
const unit = Schema.optionalKey(TimeSeriesUnit)
export const TimeSeriesDefinition = Schema.Struct({
  dataKey: Schema.String,
  label: string,
  kind: Schema.Literals(['line', 'area']),
  color: string,
  fill: string,
  fillOpacity: number,
  strokeWidth: number,
  showMarkers: boolean,
  showHighlight: boolean,
  fadeEdges: Schema.optionalKey(Schema.Union([Schema.Boolean, Schema.Literals(['left', 'right'])])),
  yAxisId: axisId,
  unit,
  showLine: boolean,
  gradientToOpacity: number,
  gradientSpan: number,
  dashFromIndex: Schema.optionalKey(Schema.Natural),
  dashArray: string,
  markers: Schema.optionalKey(
    Schema.Struct({
      radius: number,
      fill: string,
      stroke: string,
      strokeWidth: number,
      ringGap: number,
    }),
  ),
  loadingStyle: Schema.optionalKey(Schema.Literals(['pulse', 'sweep'])),
})
export type TimeSeriesDefinition = typeof TimeSeriesDefinition.Type
export const TimeSeriesYAxis = Schema.Struct({
  yAxisId: axisId,
  orientation: Schema.optionalKey(Schema.Literals(['left', 'right'])),
  domain,
  unit,
  numTicks: number,
  formatLargeNumbers: boolean,
})
export const TimeSeriesReferenceArea = Schema.Struct({
  y1: number,
  y2: number,
  x1: number,
  x2: number,
  yAxisId: axisId,
  fill: string,
  fillOpacity: number,
  stroke: string,
  strokeWidth: number,
  strokeStyle: Schema.optionalKey(Schema.Literals(['solid', 'dashed'])),
  strokeDasharray: string,
  fadeEdges: boolean,
  showMarkers: boolean,
  markerColor: string,
  markerSize: number,
  label: string,
  axisLabelColor: string,
})
export const TimeSeriesTooltipRow = Schema.Struct({
  label: string,
  labelDataKey: string,
  color: string,
  colorDataKey: string,
  dataKey: string,
  value: Schema.optionalKey(Schema.Union([Schema.String, Schema.Finite])),
  unit,
  hideIfMissing: boolean,
})
export const TimeSeriesTooltip = Schema.Struct({
  titleDataKey: string,
  detailDataKey: string,
  includeDetail: boolean,
  rows: Schema.optionalKey(Schema.Array(TimeSeriesTooltipRow)),
  showDatePill: boolean,
  showCrosshair: boolean,
  showDots: boolean,
  dotSize: number,
  dotStrokeWidth: number,
  backgroundColor: string,
  className: string,
  indicatorColorDataKey: string,
})
export const TimeSeriesEventMarker = Schema.Struct({
  date: Schema.Finite,
  icon: Schema.String,
  title: Schema.String,
  description: string,
  color: string,
  href: Schema.optionalKey(
    Schema.TemplateLiteral([Schema.Literals(['https://', 'http://', '/', '#']), Schema.String]),
  ),
  target: Schema.optionalKey(Schema.Literals(['_blank', '_self'])),
})
export const TimeSeriesEventMarkers = Schema.Struct({
  items: Schema.Array(TimeSeriesEventMarker),
  size: Schema.optionalKey(Schema.Finite.check(Schema.isGreaterThan(0))),
  showLines: boolean,
  maxFanned: Schema.optionalKey(Schema.Natural),
})
export const TimeSeriesPattern = Schema.Struct({
  dataKey: Schema.String,
  patternPreset: Schema.optionalKey(
    Schema.Literals(['diagonal', 'horizontal', 'vertical', 'dots']),
  ),
  patternColor: string,
})
export const TimeSeriesProjection = Schema.Struct({
  data: Schema.Array(Schema.Struct({ date: Schema.Finite, value: Schema.Finite })),
  yAxisId: axisId,
  stroke: string,
  strokeStyle: Schema.optionalKey(Schema.Literals(['solid', 'gradient'])),
  gradientStart: string,
  gradientEnd: string,
  strokeWidth: number,
  curveKind: Schema.optionalKey(Schema.Literals(['linear', 'bezier'])),
  strokeDasharray: string,
  showEndMarker: boolean,
})
export const TimeSeriesTerminalMarker = Schema.Struct({
  dataKey: Schema.String,
  yAxisId: axisId,
  fill: string,
  radius: number,
  ringGap: number,
  stroke: string,
  strokeWidth: number,
})
export const TimeSeriesSelection = Schema.Struct({
  startIndex: Schema.Natural,
  endIndex: Schema.Natural,
})
export const TimeSeriesProfitLoss = Schema.Struct({
  dataKey: Schema.String,
  positiveColor: string,
  negativeColor: string,
  strokeWidth: number,
  fadeEdges: boolean,
})
export const TimeSeriesProps = Schema.Struct({
  id: Schema.String,
  data: Schema.Array(ChartPoint),
  kind: Schema.Literals(['line', 'area']),
  ariaLabel: Schema.String,
  ariaDescription: string,
  fallbackTableRowLimit: Schema.optionalKey(Schema.Natural),
  color: string,
  width: number,
  responsive: boolean,
  aspectRatio: Schema.optionalKey(Schema.Finite.check(Schema.isGreaterThan(0))),
  height: number,
  series: Schema.optionalKey(Schema.Array(TimeSeriesDefinition)),
  xDataKey: string,
  xDomain: domain,
  yDomain: domain,
  yAxes: Schema.optionalKey(Schema.Array(TimeSeriesYAxis)),
  xAxis: Schema.optionalKey(
    Schema.Struct({
      numTicks: number,
      tickMode: Schema.optionalKey(Schema.Literals(['domain', 'data'])),
    }),
  ),
  unit,
  secondaryUnit: unit,
  bands: Schema.optionalKey(Schema.Array(Band)),
  weekends: Schema.optionalKey(Schema.Array(Weekends)),
  deadlines: Schema.optionalKey(Schema.Array(Deadline)),
  trendLines: Schema.optionalKey(Schema.Array(TrendLine)),
  referenceAreas: Schema.optionalKey(Schema.Array(TimeSeriesReferenceArea)),
  tooltip: Schema.optionalKey(TimeSeriesTooltip),
  margin: Schema.optionalKey(
    Schema.Struct({ top: number, right: number, bottom: number, left: number }),
  ),
  status: Schema.optionalKey(Schema.Literals(['ready', 'loading'])),
  loadingLabel: string,
  eventMarkers: Schema.optionalKey(TimeSeriesEventMarkers),
  patternAreas: Schema.optionalKey(Schema.Array(TimeSeriesPattern)),
  projectionLines: Schema.optionalKey(Schema.Array(TimeSeriesProjection)),
  terminalMarkers: Schema.optionalKey(Schema.Array(TimeSeriesTerminalMarker)),
  segmentSelection: boolean,
  profitLossLines: Schema.optionalKey(Schema.Array(TimeSeriesProfitLoss)),
  profitLossLegendIndex: Schema.optionalKey(Schema.NullOr(Schema.Literals([0, 1]))),
  grid: Schema.optionalKey(
    Schema.Struct({
      horizontal: boolean,
      highlightRowValues: Schema.optionalKey(Schema.Array(Schema.Finite)),
      highlightRowStroke: string,
      highlightRowStrokeDasharray: string,
      highlightRowStrokeOpacity: number,
    }),
  ),
  legendHoveredIndex: Schema.optionalKey(Schema.NullOr(Schema.Natural)),
  animationDuration: number,
  yDomainTween: boolean,
  yDomainTweenDuration: number,
  revealSignature: string,
})
export type TimeSeriesProps = typeof TimeSeriesProps.Type
export { resolvedSeries } from './time-series-format'
export const chartConfiguration = (props: TimeSeriesProps) => {
  const { data: _data, fallbackTableRowLimit: _fallbackTableRowLimit, ...configuration } = props
  return { ...configuration, series: resolvedSeries(props) }
}
export const TimeSeriesPhase = Schema.Literals([
  'loading',
  'exiting',
  'gridTweenReady',
  'revealing',
  'ready',
  'exitingReady',
  'gridTweenLoading',
  'revealingLoading',
])
export const TimeSeriesFact = Schema.Struct({
  index: Schema.NullOr(Schema.Int),
  selection: Schema.optionalKey(Schema.NullOr(TimeSeriesSelection)),
  phase: TimeSeriesPhase,
})
export type TimeSeriesFact = typeof TimeSeriesFact.Type
