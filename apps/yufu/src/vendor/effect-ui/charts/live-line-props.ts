import { Schema } from 'effect'
const number = Schema.optionalKey(Schema.Finite)
const boolean = Schema.optionalKey(Schema.Boolean)
const string = Schema.optionalKey(Schema.String)
export const LiveLinePoint = Schema.Struct({ time: Schema.Finite, value: Schema.Finite })
export const LiveLineTooltip = Schema.Struct({
  time: Schema.Finite,
  value: Schema.Finite,
  x: Schema.Finite,
  y: Schema.Finite,
  pinned: Schema.Boolean,
})
export const LiveLineFact = Schema.Struct({
  tooltip: Schema.NullOr(LiveLineTooltip),
  index: Schema.NullOr(Schema.Int),
})
export type LiveLineFact = typeof LiveLineFact.Type
export const LiveLineProps = Schema.Struct({
  id: Schema.String,
  data: Schema.Array(LiveLinePoint),
  value: Schema.Finite,
  ariaLabel: Schema.String,
  ariaDescription: string,
  height: number,
  width: number,
  window: number,
  numXTicks: number,
  nowOffsetUnits: number,
  exaggerate: boolean,
  lerpSpeed: number,
  paused: boolean,
  stroke: string,
  strokeWidth: number,
  fill: boolean,
  pulse: boolean,
  dotSize: number,
  badge: boolean,
  tooltip: boolean,
  valueDecimals: number,
  valuePrefix: string,
  axisLabel: string,
  momentumColors: Schema.optionalKey(
    Schema.Struct({ up: Schema.String, down: Schema.String, flat: Schema.String }),
  ),
  yAxisPosition: Schema.optionalKey(Schema.Literals(['left', 'right'])),
  allowDecimals: boolean,
  margin: Schema.optionalKey(
    Schema.Struct({ top: number, right: number, bottom: number, left: number }),
  ),
})
export type LiveLineProps = typeof LiveLineProps.Type
