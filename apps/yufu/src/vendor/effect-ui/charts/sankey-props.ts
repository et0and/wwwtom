import { Schema } from 'effect'
import { GaugeEnterTransition, GaugeStatFormat } from './gauge-props'
const number = Schema.optionalKey(Schema.Finite)
const string = Schema.optionalKey(Schema.String)
const boolean = Schema.optionalKey(Schema.Boolean)
export const SankeyNode = Schema.Struct({
  name: Schema.String,
  color: string,
  category: Schema.optionalKey(Schema.Literals(['source', 'landing', 'outcome'])),
  tooltipTitle: string,
  tooltipValue: string,
})
export const SankeyLink = Schema.Struct({
  source: Schema.Int,
  target: Schema.Int,
  value: Schema.Finite,
  color: string,
  label: string,
  tooltipValue: string,
})
export const SankeyChartProps = Schema.Struct({
  id: Schema.String,
  data: Schema.Struct({
    nodes: Schema.Array(SankeyNode),
    links: Schema.Array(SankeyLink),
  }),
  width: number,
  height: number,
  margin: Schema.optionalKey(
    Schema.Struct({ top: number, right: number, bottom: number, left: number }),
  ),
  animationDuration: number,
  enterTransition: Schema.optionalKey(GaugeEnterTransition),
  revealSignature: string,
  aspectRatio: string,
  nodeWidth: number,
  nodePadding: number,
  className: string,
  hoveredNodeIndex: Schema.optionalKey(Schema.NullOr(Schema.Int)),
  ariaLabel: string,
  ariaDescription: string,
  node: Schema.optionalKey(
    Schema.Struct({
      fill: string,
      lineCap: number,
      fadedOpacity: number,
      showLabels: boolean,
      showValueLabels: boolean,
      labelOrientation: Schema.optionalKey(Schema.Literals(['horizontal', 'vertical'])),
    }),
  ),
  link: Schema.optionalKey(
    Schema.Struct({
      stroke: string,
      strokeOpacity: number,
      fadedOpacity: number,
      useGradient: boolean,
    }),
  ),
  tooltip: Schema.optionalKey(Schema.Struct({ className: string })),
  valueFormat: Schema.optionalKey(
    Schema.Struct({
      options: Schema.optionalKey(GaugeStatFormat),
      prefix: string,
      suffix: string,
    }),
  ),
})
export interface SankeyChartProps extends Schema.Schema.Type<typeof SankeyChartProps> {}
