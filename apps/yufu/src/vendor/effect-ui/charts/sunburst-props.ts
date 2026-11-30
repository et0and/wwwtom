import { Schema } from 'effect'
const easing = Schema.Union([Schema.Array(Schema.Finite), Schema.String])
export const SunburstEnterTransition = Schema.Struct({
  type: Schema.optionalKey(Schema.Unknown),
  duration: Schema.optionalKey(Schema.Finite),
  delay: Schema.optionalKey(Schema.Finite),
  ease: Schema.optionalKey(Schema.Union([easing, Schema.Array(easing)])),
  stiffness: Schema.optionalKey(Schema.Finite),
  damping: Schema.optionalKey(Schema.Finite),
  mass: Schema.optionalKey(Schema.Finite),
  bounce: Schema.optionalKey(Schema.Finite),
})

export interface SunburstNode {
  readonly name: string
  readonly value?: number
  readonly color?: string
  readonly fill?: string
  readonly children?: ReadonlyArray<SunburstNode>
}
export const SunburstNode: Schema.Codec<SunburstNode> = Schema.Struct({
  name: Schema.String,
  value: Schema.optionalKey(Schema.Finite),
  color: Schema.optionalKey(Schema.String),
  fill: Schema.optionalKey(Schema.String),
  children: Schema.optionalKey(Schema.Array(Schema.suspend(() => SunburstNode))),
})
export const SunburstSegment = Schema.Struct({
  index: Schema.Int,
  color: Schema.optionalKey(Schema.String),
  fill: Schema.optionalKey(Schema.String),
  fillOpacity: Schema.optionalKey(Schema.Finite),
})
export const SunburstLabels = Schema.Struct({
  fontSize: Schema.optionalKey(Schema.Finite),
  fill: Schema.optionalKey(Schema.String),
  stroke: Schema.optionalKey(Schema.String),
  strokeWidth: Schema.optionalKey(Schema.Finite),
})
/** Stable id/key retain the source renderer; callback children become data and emitted events. */
export const SunburstChartProps = Schema.Struct({
  id: Schema.String,
  data: SunburstNode,
  size: Schema.optionalKey(Schema.Finite),
  playKey: Schema.optionalKey(Schema.Finite),
  className: Schema.optionalKey(Schema.String),
  ariaLabel: Schema.optionalKey(Schema.String),
  focusId: Schema.optionalKey(Schema.String),
  hoveredIndex: Schema.optionalKey(Schema.NullOr(Schema.Int)),
  hoverPop: Schema.optionalKey(Schema.Finite),
  padding: Schema.optionalKey(Schema.Finite),
  enterTransition: Schema.optionalKey(SunburstEnterTransition),
  enterStaggerScale: Schema.optionalKey(Schema.Finite),
  segments: Schema.optionalKey(Schema.Array(SunburstSegment)),
  center: Schema.optionalKey(Schema.Boolean),
  labels: Schema.optionalKey(SunburstLabels),
  breadcrumb: Schema.optionalKey(Schema.Boolean),
  hint: Schema.optionalKey(Schema.Boolean),
})
export type SunburstChartProps = typeof SunburstChartProps.Type
export const SunburstSnapshot = Schema.Struct({
  focusId: Schema.String,
  hoveredIndex: Schema.NullOr(Schema.Int),
  hint: Schema.String,
  trail: Schema.Array(Schema.Struct({ id: Schema.String, name: Schema.String })),
  requestedFocus: Schema.optionalKey(Schema.String),
  requestedHover: Schema.optionalKey(Schema.NullOr(Schema.Int)),
})
export type SunburstSnapshot = typeof SunburstSnapshot.Type
