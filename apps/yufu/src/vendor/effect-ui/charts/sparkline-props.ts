import { Schema } from 'effect'

const positive = Schema.Finite.check(Schema.isGreaterThan(0))
const nonnegative = Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0))
const length = Schema.optionalKey(positive)
const spacing = Schema.optionalKey(nonnegative)
const flag = Schema.optionalKey(Schema.Boolean)
const string = Schema.optionalKey(Schema.String)
export const SparklineKind = Schema.Literals(['area', 'line', 'bar'])
export const SparklineDatum = Schema.Struct({
  label: string,
  value: Schema.NullOr(Schema.Finite),
})
export const SparklineProps = Schema.Struct({
  id: Schema.String,
  kind: SparklineKind,
  data: Schema.Array(SparklineDatum),
  width: length,
  height: length,
  padding: Schema.optionalKey(
    Schema.Union([
      nonnegative,
      Schema.Struct({ top: spacing, right: spacing, bottom: spacing, left: spacing }),
    ]),
  ),
  yDomain: Schema.optionalKey(
    Schema.Tuple([Schema.NullOr(Schema.Finite), Schema.NullOr(Schema.Finite)]),
  ),
  ariaLabel: string,
  className: string,
  color: string,
  crosshair: Schema.optionalKey(
    Schema.Union([Schema.Literal(false), Schema.Literals(['solid', 'dashed', 'gradient'])]),
  ),
  dot: flag,
  endDot: flag,
  interactive: flag,
  hoverIndex: Schema.optionalKey(Schema.NullOr(Schema.Natural)),
  hoverTransition: flag,
  springConfig: Schema.optionalKey(Schema.Struct({ stiffness: length, damping: spacing })),
  curve: Schema.optionalKey(Schema.Literals(['linear', 'monotone', 'natural', 'step'])),
  strokeWidth: spacing,
  fill: Schema.optionalKey(Schema.Literals(['solid', 'gradient'])),
  fillOpacity: spacing,
  inactiveOpacity: spacing,
  showHighlight: flag,
  barGap: spacing,
  barRadius: spacing,
  animate: flag,
  animationDuration: spacing,
  animationEasing: string,
  dataTransitionDuration: spacing,
})
export type SparklineProps = typeof SparklineProps.Type
export type SparklineDatum = typeof SparklineDatum.Type
