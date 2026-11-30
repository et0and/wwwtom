import {
  buildSparklineAreaPath,
  buildSparklineBarsPath,
  buildSparklineLinePath,
  computeSparklineDomain,
  computeSparklineLayout,
  resolveSparklinePadding,
  type SparklineLayout,
} from './sparkline-geometry'
import type { SparklineProps } from './sparkline-props'

export const sparklineWidth = 180
export const sparklineHeight = (props: SparklineProps) => props.height ?? 32
export const sparklineKind = (props: SparklineProps) => (props.kind === 'bar' ? 'band' : 'point')
export const sparklinePadding = (props: SparklineProps) =>
  resolveSparklinePadding(props.padding, props.kind === 'bar' ? 2 : 4)
export const sparklineValues = (props: SparklineProps) =>
  props.data.map(({ value }) => value ?? Number.NaN)

export function sparklineLayout(props: SparklineProps, width: number) {
  const values = sparklineValues(props)
  const lower = props.yDomain?.[0]
  const upper = props.yDomain?.[1]
  const domain = computeSparklineDomain(values, {
    includeZero: props.kind === 'bar',
    ...(lower == null && upper == null
      ? {}
      : { yDomain: [lower ?? undefined, upper ?? undefined] }),
  })
  return computeSparklineLayout(values, {
    width,
    height: sparklineHeight(props),
    padding: sparklinePadding(props),
    kind: sparklineKind(props),
    domain,
  })
}

export const sparklineStrokePath = (props: SparklineProps, layout: SparklineLayout) =>
  buildSparklineLinePath(layout.points, props.curve ?? 'monotone')

export function sparklineFillPath(props: SparklineProps, layout: SparklineLayout) {
  if (props.kind === 'bar')
    return buildSparklineBarsPath(layout, { gap: props.barGap ?? 2, radius: props.barRadius ?? 1 })
  return buildSparklineAreaPath(layout.points, props.curve ?? 'monotone', layout.baselineY)
}
