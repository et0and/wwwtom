import { Schema } from 'effect'

export const CandlePoint = Schema.Struct({
  date: Schema.Finite,
  open: Schema.Finite,
  high: Schema.Finite,
  low: Schema.Finite,
  close: Schema.Finite,
})
export type CandlePoint = typeof CandlePoint.Type
export const CandlestickProps = Schema.Struct({
  id: Schema.String,
  ariaLabel: Schema.String,
  data: Schema.Array(CandlePoint),
  width: Schema.optionalKey(Schema.Finite),
  responsive: Schema.optionalKey(Schema.Boolean),
  aspectRatio: Schema.optionalKey(Schema.Finite.check(Schema.isGreaterThan(0))),
  height: Schema.optionalKey(Schema.Finite),
  candleWidth: Schema.optionalKey(Schema.Finite),
  candleGap: Schema.optionalKey(Schema.Finite),
  positiveFill: Schema.optionalKey(Schema.String),
  negativeFill: Schema.optionalKey(Schema.String),
  fadedOpacity: Schema.optionalKey(Schema.Finite),
  insideStrokeWidth: Schema.optionalKey(Schema.Finite),
  animate: Schema.optionalKey(Schema.Boolean),
  animationDuration: Schema.optionalKey(Schema.Finite),
  grid: Schema.optionalKey(Schema.Boolean),
  yAxis: Schema.optionalKey(Schema.Boolean),
  tooltip: Schema.optionalKey(Schema.Boolean),
  margin: Schema.optionalKey(
    Schema.Struct({
      top: Schema.optionalKey(Schema.Finite),
      right: Schema.optionalKey(Schema.Finite),
      bottom: Schema.optionalKey(Schema.Finite),
      left: Schema.optionalKey(Schema.Finite),
    }),
  ),
  xDomain: Schema.optionalKey(Schema.Tuple([Schema.Finite, Schema.Finite])),
  xDomainSlotCount: Schema.optionalKey(Schema.Finite),
})
export type CandlestickProps = typeof CandlestickProps.Type
