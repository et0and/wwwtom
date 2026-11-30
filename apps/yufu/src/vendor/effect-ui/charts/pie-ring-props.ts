import { Schema } from 'effect'
import { GaugeEnterTransition, GaugeStatFormat } from './gauge-props'

export const PolarCenter = Schema.Struct({
  defaultLabel: Schema.optionalKey(Schema.String),
  formatOptions: Schema.optionalKey(GaugeStatFormat),
  className: Schema.optionalKey(Schema.String),
  valueClassName: Schema.optionalKey(Schema.String),
  labelClassName: Schema.optionalKey(Schema.String),
  prefix: Schema.optionalKey(Schema.String),
  suffix: Schema.optionalKey(Schema.String),
})
export interface PolarCenter extends Schema.Schema.Type<typeof PolarCenter> {}
export const PieData = Schema.Struct({
  label: Schema.String,
  value: Schema.Finite,
  color: Schema.optionalKey(Schema.String),
  fill: Schema.optionalKey(Schema.String),
})
export const RingData = Schema.Struct({
  ...PieData.fields,
  maxValue: Schema.Finite,
})
export const PieSlice = Schema.Struct({
  index: Schema.Int,
  color: Schema.optionalKey(Schema.String),
  fill: Schema.optionalKey(Schema.String),
  animate: Schema.optionalKey(Schema.Boolean),
  showGlow: Schema.optionalKey(Schema.Boolean),
  hoverEffect: Schema.optionalKey(Schema.Literals(['translate', 'grow', 'none'])),
  hoverOffset: Schema.optionalKey(Schema.Finite),
  className: Schema.optionalKey(Schema.String),
})
export const Ring = Schema.Struct({
  index: Schema.Int,
  color: Schema.optionalKey(Schema.String),
  animate: Schema.optionalKey(Schema.Boolean),
  showGlow: Schema.optionalKey(Schema.Boolean),
  lineCap: Schema.optionalKey(Schema.Literals(['round', 'butt'])),
})
/** Paint ids are scoped to the stable chart id in SSR and the live renderer. */
export const PieResource = Schema.Struct({
  id: Schema.String,
  x1: Schema.optionalKey(Schema.String),
  y1: Schema.optionalKey(Schema.String),
  x2: Schema.optionalKey(Schema.String),
  y2: Schema.optionalKey(Schema.String),
  stops: Schema.Array(
    Schema.Struct({
      offset: Schema.String,
      color: Schema.String,
      opacity: Schema.optionalKey(Schema.Finite),
    }),
  ),
})
const common = {
  id: Schema.String,
  size: Schema.optionalKey(Schema.Finite),
  className: Schema.optionalKey(Schema.String),
  style: Schema.optionalKey(
    Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Finite])),
  ),
  hoveredIndex: Schema.optionalKey(Schema.NullOr(Schema.Int)),
  startAngle: Schema.optionalKey(Schema.Finite),
  endAngle: Schema.optionalKey(Schema.Finite),
  enterTransition: Schema.optionalKey(GaugeEnterTransition),
  enterStaggerScale: Schema.optionalKey(Schema.Finite),
  geometryScrubbing: Schema.optionalKey(Schema.Boolean),
  ariaLabel: Schema.optionalKey(Schema.String),
  ariaDescription: Schema.optionalKey(Schema.String),
}
export const PieChartProps = Schema.Struct({
  ...common,
  data: Schema.Array(PieData),
  innerRadius: Schema.optionalKey(Schema.Finite),
  padAngle: Schema.optionalKey(Schema.Finite),
  cornerRadius: Schema.optionalKey(Schema.Finite),
  hoverOffset: Schema.optionalKey(Schema.Finite),
  slices: Schema.optionalKey(Schema.Array(PieSlice)),
  centers: Schema.optionalKey(Schema.Array(PolarCenter)),
  resources: Schema.optionalKey(Schema.Array(PieResource)),
})
export interface PieChartProps extends Schema.Schema.Type<typeof PieChartProps> {}
export const RingChartProps = Schema.Struct({
  ...common,
  data: Schema.Array(RingData),
  strokeWidth: Schema.optionalKey(Schema.Finite),
  ringGap: Schema.optionalKey(Schema.Finite),
  baseInnerRadius: Schema.optionalKey(Schema.Finite),
  animationDuration: Schema.optionalKey(Schema.Finite),
  rings: Schema.optionalKey(Schema.Array(Ring)),
  centers: Schema.optionalKey(Schema.Array(PolarCenter)),
})
export interface RingChartProps extends Schema.Schema.Type<typeof RingChartProps> {}
