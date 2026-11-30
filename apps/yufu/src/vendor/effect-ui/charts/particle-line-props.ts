/* @license Derived from Bklit UI 76299da. MIT. See NOTICE. */
import { Schema } from 'effect'
import { TimeSeriesProps } from './time-series-props'

export const PARTICLE_LINE_GOLD = ['#c8891a', '#ffd45e', '#f2a91f', '#ffe9a3'] as const
export const ParticleLineEffect = Schema.Literals(['assemble', 'comet', 'stardust'])
export type ParticleLineEffect = typeof ParticleLineEffect.Type

const number = Schema.optionalKey(Schema.Finite)
const bezierControl = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 }))
const hexColor = Schema.String.check(Schema.isPattern(/^#(?:[\da-f]{3}|[\da-f]{6})$/iu))

export const ParticleLineSeries = Schema.Struct({
  dataKey: Schema.String,
  label: Schema.optionalKey(Schema.String),
  yAxisId: Schema.optionalKey(Schema.Union([Schema.String, Schema.Finite])),
  colors: Schema.optionalKey(Schema.Array(hexColor)),
  stroke: Schema.optionalKey(Schema.String),
  strokeWidth: number,
  effect: Schema.optionalKey(ParticleLineEffect),
  duration: number,
  delay: number,
  easing: Schema.optionalKey(
    Schema.Tuple([bezierControl, bezierControl, bezierControl, bezierControl]),
  ),
  density: number,
  spread: number,
  trail: number,
  highlight: Schema.optionalKey(
    Schema.Union([
      Schema.Literal(false),
      Schema.Struct({
        span: Schema.optionalKey(Schema.Natural),
        fadeLength: number,
        dimOpacity: number,
      }),
    ]),
  ),
})
export type ParticleLineSeries = typeof ParticleLineSeries.Type

export const ParticleLineProps = Schema.Struct({
  chart: TimeSeriesProps,
  particles: Schema.Array(ParticleLineSeries),
  replay: Schema.optionalKey(Schema.Natural),
})
export type ParticleLineProps = typeof ParticleLineProps.Type

export const particlePalette = (series: ParticleLineSeries) => {
  const colors = series.colors ?? PARTICLE_LINE_GOLD
  return [0, 1, 2, 3].map((index) => colors[index % Math.max(colors.length, 1)] ?? '#ffffff')
}
