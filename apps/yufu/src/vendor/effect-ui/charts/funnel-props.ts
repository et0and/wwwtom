import { Schema } from 'effect'
import { GaugeStatFormat } from './gauge-props'

export const FunnelEnterTransition = Schema.Struct({
  type: Schema.optionalKey(Schema.Literals(['tween', 'spring'])),
  duration: Schema.optionalKey(Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0))),
  delay: Schema.optionalKey(Schema.Finite),
  ease: Schema.optionalKey(Schema.Union([Schema.String, Schema.Array(Schema.Finite)])),
  stiffness: Schema.optionalKey(Schema.Finite),
  damping: Schema.optionalKey(Schema.Finite),
  mass: Schema.optionalKey(Schema.Finite),
  bounce: Schema.optionalKey(Schema.Finite),
})
export type FunnelEnterTransition = typeof FunnelEnterTransition.Type

export const FunnelStage = Schema.Struct({
  label: Schema.String,
  value: Schema.Finite,
  displayValue: Schema.optionalKey(Schema.String),
  color: Schema.optionalKey(Schema.String),
  gradient: Schema.optionalKey(
    Schema.Array(
      Schema.Struct({
        offset: Schema.Union([Schema.String, Schema.Finite]),
        color: Schema.String,
      }),
    ),
  ),
})
export type FunnelStage = typeof FunnelStage.Type

export const FunnelChartProps = Schema.Struct({
  id: Schema.String,
  data: Schema.Array(FunnelStage),
  ariaLabel: Schema.optionalKey(Schema.String),
  ariaDescription: Schema.optionalKey(Schema.String),
  orientation: Schema.optionalKey(Schema.Literals(['horizontal', 'vertical'])),
  color: Schema.optionalKey(Schema.String),
  layers: Schema.optionalKey(Schema.Int.check(Schema.isGreaterThan(0))),
  className: Schema.optionalKey(Schema.String),
  style: Schema.optionalKey(
    Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Finite])),
  ),
  showPercentage: Schema.optionalKey(Schema.Boolean),
  showValues: Schema.optionalKey(Schema.Boolean),
  showLabels: Schema.optionalKey(Schema.Boolean),
  hoveredIndex: Schema.optionalKey(
    Schema.NullOr(Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))),
  ),
  valueFormat: Schema.optionalKey(GaugeStatFormat),
  percentageFormat: Schema.optionalKey(GaugeStatFormat),
  locale: Schema.optionalKey(Schema.String),
  staggerDelay: Schema.optionalKey(Schema.Finite),
  enterTransition: Schema.optionalKey(FunnelEnterTransition),
  gap: Schema.optionalKey(Schema.Finite),
  edges: Schema.optionalKey(Schema.Literals(['curved', 'straight'])),
  labelLayout: Schema.optionalKey(Schema.Literals(['spread', 'grouped'])),
  labelOrientation: Schema.optionalKey(Schema.Literals(['vertical', 'horizontal'])),
  labelAlign: Schema.optionalKey(Schema.Literals(['center', 'start', 'end'])),
  grid: Schema.optionalKey(
    Schema.Union([
      Schema.Boolean,
      Schema.Struct({
        bands: Schema.optionalKey(Schema.Boolean),
        bandColor: Schema.optionalKey(Schema.String),
        lines: Schema.optionalKey(Schema.Boolean),
        lineColor: Schema.optionalKey(Schema.String),
        lineOpacity: Schema.optionalKey(Schema.Finite),
        lineWidth: Schema.optionalKey(Schema.Finite),
      }),
    ]),
  ),
})
export type FunnelChartProps = typeof FunnelChartProps.Type
