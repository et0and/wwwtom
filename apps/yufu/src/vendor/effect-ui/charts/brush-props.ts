import { Schema } from 'effect'
import { ChartPoint } from './time-series-props'
export const BrushRange = Schema.Struct({ start: Schema.Finite, end: Schema.Finite })
export type BrushRange = typeof BrushRange.Type
export const BrushFact = Schema.Struct({
  range: BrushRange,
  kind: Schema.Literals(['preview', 'commit', 'keyboard', 'cancel']),
})
export type BrushFact = typeof BrushFact.Type
export const BrushProps = Schema.Struct({
  id: Schema.String,
  data: Schema.Array(ChartPoint),
  dataKey: Schema.String,
  selection: Schema.NullOr(BrushRange),
  ariaLabel: Schema.String,
  width: Schema.optionalKey(Schema.Finite),
  responsive: Schema.optionalKey(Schema.Boolean),
  line: Schema.optionalKey(Schema.Struct({ horizontalInset: Schema.optionalKey(Schema.Finite) })),
  height: Schema.optionalKey(Schema.Finite),
  color: Schema.optionalKey(Schema.String),
})
export type BrushProps = typeof BrushProps.Type
export const brushExtent = (props: BrushProps) => {
  const dates = props.data.map((row) => row.date)
  return dates.length === 0
    ? { start: 0, end: 1 }
    : { start: Math.min(...dates), end: Math.max(...dates) }
}
export const brushRange = (props: BrushProps) => {
  const extent = brushExtent(props)
  if (props.selection === null || props.selection.start >= props.selection.end) return extent
  return {
    start: Math.max(extent.start, Math.min(props.selection.start, extent.end)),
    end: Math.max(extent.start, Math.min(props.selection.end, extent.end)),
  }
}

export function brushMargins(props: BrushProps) {
  const inset = props.line?.horizontalInset ?? 8
  return { top: 4, right: inset, bottom: props.line === undefined ? 22 : 4, left: inset }
}
