import { Schema } from 'effect'
import { GaugeEnterTransition } from './gauge-props'
export const RadarDatum = Schema.Struct({
  label: Schema.String,
  color: Schema.optionalKey(Schema.String),
  values: Schema.Record(Schema.String, Schema.Finite),
})
export const RadarMetric = Schema.Struct({ key: Schema.String, label: Schema.String })
export const RadarAreaProps = Schema.Struct({
  index: Schema.Int,
  color: Schema.optionalKey(Schema.String),
  showPoints: Schema.optionalKey(Schema.Boolean),
  showStroke: Schema.optionalKey(Schema.Boolean),
  showGlow: Schema.optionalKey(Schema.Boolean),
  className: Schema.optionalKey(Schema.String),
})
export const RadarGridProps = Schema.Struct({
  showLabels: Schema.optionalKey(Schema.Boolean),
  stroke: Schema.optionalKey(Schema.String),
  strokeOpacity: Schema.optionalKey(Schema.Finite),
  className: Schema.optionalKey(Schema.String),
})
export const RadarAxisProps = Schema.Struct({
  stroke: Schema.optionalKey(Schema.String),
  strokeOpacity: Schema.optionalKey(Schema.Finite),
  className: Schema.optionalKey(Schema.String),
})
export const RadarLabelsProps = Schema.Struct({
  offset: Schema.optionalKey(Schema.Finite),
  fontSize: Schema.optionalKey(Schema.Finite),
  interactive: Schema.optionalKey(Schema.Boolean),
  className: Schema.optionalKey(Schema.String),
})
export const RadarChild = Schema.Union([
  Schema.Struct({ kind: Schema.Literal('area'), props: RadarAreaProps }),
  Schema.Struct({ kind: Schema.Literal('grid'), props: RadarGridProps }),
  Schema.Struct({ kind: Schema.Literal('axis'), props: RadarAxisProps }),
  Schema.Struct({ kind: Schema.Literal('labels'), props: RadarLabelsProps }),
])
export const RadarProps = Schema.Struct({
  id: Schema.String,
  ariaLabel: Schema.String,
  ariaDescription: Schema.optionalKey(Schema.String),
  data: Schema.Array(RadarDatum),
  metrics: Schema.Array(RadarMetric),
  children: Schema.Array(RadarChild),
  size: Schema.optionalKey(Schema.Finite),
  levels: Schema.optionalKey(Schema.Finite),
  margin: Schema.optionalKey(Schema.Finite),
  animate: Schema.optionalKey(Schema.Boolean),
  enterDurationMs: Schema.optionalKey(Schema.Finite),
  staggerScale: Schema.optionalKey(Schema.Finite),
  enterTransition: Schema.optionalKey(GaugeEnterTransition),
  motionReplayKey: Schema.optionalKey(Schema.String),
  hoveredIndex: Schema.optionalKey(Schema.NullOr(Schema.Int)),
  className: Schema.optionalKey(Schema.String),
  style: Schema.optionalKey(
    Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Finite])),
  ),
})
export type RadarProps = typeof RadarProps.Type
export type RadarChild = typeof RadarChild.Type
export type RadarDatum = typeof RadarDatum.Type
export type RadarMetric = typeof RadarMetric.Type
export const RadarArea: (props: typeof RadarAreaProps.Type) => RadarChild = (props) => ({
  kind: 'area',
  props,
})
export const RadarGrid: (props?: typeof RadarGridProps.Type) => RadarChild = (props = {}) => ({
  kind: 'grid',
  props,
})
export const RadarAxis: (props?: typeof RadarAxisProps.Type) => RadarChild = (props = {}) => ({
  kind: 'axis',
  props,
})
export const RadarLabels: (props?: typeof RadarLabelsProps.Type) => RadarChild = (props = {}) => ({
  kind: 'labels',
  props,
})
