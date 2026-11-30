import { Schema } from 'effect'

const number = Schema.optionalKey(Schema.Finite)
const string = Schema.optionalKey(Schema.String)
const boolean = Schema.optionalKey(Schema.Boolean)
const axis = Schema.optionalKey(Schema.Union([Schema.String, Schema.Finite]))
const fade = Schema.Union([
  Schema.Boolean,
  Schema.Literals(['left', 'right']),
  Schema.Struct({ top: boolean, right: boolean, bottom: boolean, left: boolean }),
])
export const GuidePattern = Schema.Literals([
  'none',
  'vertical',
  'vertical-dense',
  'horizontal',
  'horizontal-dense',
  'diagonal-up',
  'diagonal-up-sparse',
  'diagonal-down',
  'diagonal-down-sparse',
  'grid',
  'vertical-dashed',
  'horizontal-dashed',
  'horizontal-dashed-dense',
  'grid-dashed',
  'grid-dotted',
  'dots',
  'dots-sparse',
  'diagonal-dots-up',
  'diagonal-dots-up-sparse',
  'diagonal-dots-down',
  'diagonal-dots-down-sparse',
  'circles-dense',
  'circles',
  'circles-sparse',
  'blocks',
  'checkerboard-xs',
  'checkerboard-sm',
  'checkerboard',
  'checkerboard-lg',
  'checkerboard-inset',
  'diagonal',
  'cross',
  'accent',
])
const patternFields = {
  pattern: Schema.optionalKey(GuidePattern),
  patternScale: number,
  patternStrokeWidth: number,
}
export const BandStroke = Schema.Struct({
  stroke: string,
  strokeWidth: number,
  strokeDasharray: string,
  strokeOpacity: number,
})
export const Band = Schema.Struct({
  upperKey: Schema.String,
  lowerKey: Schema.String,
  yAxisId: axis,
  label: string,
  showInTooltip: boolean,
  curve: Schema.optionalKey(Schema.Literals(['natural', 'linear', 'monotone'])),
  fill: string,
  fillType: Schema.optionalKey(Schema.Literals(['solid', 'gradient', 'pattern'])),
  fillOpacity: number,
  negativeFill: string,
  gradientToOpacity: number,
  ...patternFields,
  patternColor: string,
  patternOpacity: number,
  stroke: string,
  strokeWidth: number,
  strokeDasharray: string,
  strokeOpacity: number,
  upperStroke: Schema.optionalKey(Schema.Union([Schema.Literal(false), BandStroke])),
  lowerStroke: Schema.optionalKey(Schema.Union([Schema.Literal(false), BandStroke])),
  fadeEdges: Schema.optionalKey(fade),
  fadeSize: number,
  className: string,
})
export type Band = typeof Band.Type
export const Weekends = Schema.Struct({
  weekendDays: Schema.optionalKey(
    Schema.Array(Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 6 }))),
  ),
  fillType: Schema.optionalKey(Schema.Literals(['pattern', 'solid'])),
  fill: string,
  fillOpacity: number,
  ...patternFields,
  align: Schema.optionalKey(Schema.Literals(['auto', 'calendar', 'centered'])),
  utc: boolean,
  minDayWidth: number,
  dateKey: string,
  className: string,
})
export type Weekends = typeof Weekends.Type
export const Deadline = Schema.Struct({
  date: Schema.Finite,
  endDate: number,
  color: string,
  fillType: Schema.optionalKey(Schema.Literals(['pattern', 'gradient', 'solid', 'none'])),
  fillOpacity: number,
  gradientToOpacity: number,
  ...patternFields,
  fade: boolean,
  fadeLength: number,
  showLine: boolean,
  stroke: string,
  strokeWidth: number,
  strokeDasharray: string,
  strokeOpacity: number,
  label: string,
  labelPosition: Schema.optionalKey(Schema.Literals(['top', 'bottom'])),
  labelColor: string,
  dateKey: string,
  className: string,
})
export type Deadline = typeof Deadline.Type
export const TrendLine = Schema.Struct({
  dataKey: Schema.String,
  stroke: string,
  strokeWidth: number,
  strokeStyle: Schema.optionalKey(Schema.Literals(['solid', 'dashed', 'gradient'])),
  strokeDasharray: string,
  gradientStart: string,
  gradientEnd: string,
  fadeEdges: Schema.optionalKey(Schema.Union([Schema.Boolean, Schema.Literals(['left', 'right'])])),
  fadeEdgesLength: number,
  opacity: number,
  yAxisId: axis,
  animate: boolean,
  className: string,
})
export type TrendLine = typeof TrendLine.Type
