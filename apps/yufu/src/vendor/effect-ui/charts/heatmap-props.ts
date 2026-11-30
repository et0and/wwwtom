import { Schema } from 'effect'
import { GaugeEnterTransition } from './gauge-props'
const optionalNumber = Schema.optionalKey(Schema.Finite)
const optionalString = Schema.optionalKey(Schema.String)
const optionalBoolean = Schema.optionalKey(Schema.Boolean)
export const HeatmapCell = Schema.Struct({
  bin: Schema.Finite,
  date: Schema.Finite,
  count: Schema.Finite,
  observed: optionalBoolean,
  /** Serializable replacement for HeatmapTooltip.formatLabel; date remains an epoch in milliseconds. */
  tooltipLabel: optionalString,
})
export const HeatmapCells = Schema.Struct({
  cornerRadius: optionalNumber,
  inactiveOpacity: optionalNumber,
  inactiveScale: optionalNumber,
  activeScale: optionalNumber,
  interactive: optionalBoolean,
  hideGhostCells: optionalBoolean,
  rowOpacity: Schema.optionalKey(Schema.Union([Schema.Finite, Schema.Array(Schema.Finite)])),
  ariaLabel: optionalString,
  ariaDescription: optionalString,
})
export const HeatmapYAxis = Schema.Struct({
  tickFilter: Schema.optionalKey(Schema.Literals(['all', 'odd', 'even'])),
  labelFormat: Schema.optionalKey(Schema.Literals(['full', 'initial'])),
  rowOpacity: Schema.optionalKey(Schema.Union([Schema.Finite, Schema.Array(Schema.Finite)])),
})
export const HeatmapTooltip = Schema.Struct({
  className: optionalString,
  backgroundColor: optionalString,
  instant: optionalBoolean,
  showDelay: optionalNumber,
  hideDelay: optionalNumber,
})
export const HeatmapSeparator = Schema.Struct({
  every: optionalNumber,
  groupBy: Schema.optionalKey(Schema.Literals(['every', 'quarter'])),
  spacing: optionalNumber,
  paddingY: optionalNumber,
  startOffset: optionalNumber,
  labelOffset: optionalNumber,
  showLabels: optionalBoolean,
  strokeStyle: Schema.optionalKey(Schema.Literals(['solid', 'dashed'])),
  strokeDasharray: optionalString,
  stroke: optionalString,
  strokeWidth: optionalNumber,
  strokeOpacity: optionalNumber,
  gradient: Schema.optionalKey(
    Schema.Struct({
      from: Schema.String,
      via: optionalString,
      to: Schema.String,
      fromOpacity: optionalNumber,
      viaOpacity: optionalNumber,
      toOpacity: optionalNumber,
    }),
  ),
})
export const HeatmapLevel = Schema.Literals([0, 1, 2, 3, 4])
export const HeatmapChartProps = Schema.Struct({
  id: Schema.String,
  data: Schema.Array(Schema.Struct({ bin: Schema.Finite, bins: Schema.Array(HeatmapCell) })),
  /** Explicit clock makes SSR deterministic; supply the same epoch on server/client. */
  currentDate: Schema.Finite,
  highlightedLevel: Schema.optionalKey(Schema.NullOr(HeatmapLevel)),
  width: Schema.optionalKey(Schema.Finite),
  xDomain: Schema.optionalKey(Schema.Tuple([Schema.Finite, Schema.Finite])),
  layout: Schema.optionalKey(Schema.Literals(['fluid', 'fill'])),
  margin: Schema.optionalKey(
    Schema.Struct({
      top: optionalNumber,
      right: optionalNumber,
      bottom: optionalNumber,
      left: optionalNumber,
    }),
  ),
  binSize: optionalNumber,
  gap: optionalNumber,
  aspectRatio: optionalString,
  className: optionalString,
  status: Schema.optionalKey(Schema.Literals(['loading', 'ready'])),
  loadingLabel: optionalString,
  animationDuration: optionalNumber,
  enterTransition: Schema.optionalKey(GaugeEnterTransition),
  revealSignature: optionalString,
  enterStaggerScale: optionalNumber,
  animate: optionalBoolean,
  loadingOpacity: optionalNumber,
  showLoadingCells: optionalBoolean,
  loadingCellMaxOpacity: optionalNumber,
  loadingCellRandomness: optionalNumber,
  weekStartDay: Schema.optionalKey(Schema.Literals([0, 1, 2, 3, 4, 5, 6])),
  cells: Schema.optionalKey(HeatmapCells),
  xAxis: optionalBoolean,
  yAxis: Schema.optionalKey(HeatmapYAxis),
  tooltip: Schema.optionalKey(HeatmapTooltip),
  separator: Schema.optionalKey(HeatmapSeparator),
  levelColors: Schema.optionalKey(
    Schema.Tuple([Schema.String, Schema.String, Schema.String, Schema.String, Schema.String]),
  ),
  ariaLabel: optionalString,
  ariaDescription: optionalString,
})
export interface HeatmapChartProps extends Schema.Schema.Type<typeof HeatmapChartProps> {}
