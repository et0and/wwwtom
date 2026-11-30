import { Schema } from 'effect'
const number = Schema.optionalKey(Schema.Finite)
const string = Schema.optionalKey(Schema.String)
const easing = Schema.Union([Schema.Array(Schema.Finite), Schema.String])
const pair = Schema.Tuple([Schema.Finite, Schema.Finite])
const position = Schema.Array(Schema.Finite)
const line = Schema.Array(position)
const polygon = Schema.Array(line)
export type ChoroplethGeometry =
  | { readonly type: 'Point'; readonly coordinates: ReadonlyArray<number> }
  | {
      readonly type: 'MultiPoint' | 'LineString'
      readonly coordinates: ReadonlyArray<ReadonlyArray<number>>
    }
  | {
      readonly type: 'MultiLineString' | 'Polygon'
      readonly coordinates: ReadonlyArray<ReadonlyArray<ReadonlyArray<number>>>
    }
  | {
      readonly type: 'MultiPolygon'
      readonly coordinates: ReadonlyArray<ReadonlyArray<ReadonlyArray<ReadonlyArray<number>>>>
    }
  | { readonly type: 'GeometryCollection'; readonly geometries: ReadonlyArray<ChoroplethGeometry> }
export const ChoroplethGeometry: Schema.Codec<ChoroplethGeometry> = Schema.Union([
  Schema.Struct({ type: Schema.Literal('Point'), coordinates: position }),
  Schema.Struct({ type: Schema.Literals(['MultiPoint', 'LineString']), coordinates: line }),
  Schema.Struct({ type: Schema.Literals(['MultiLineString', 'Polygon']), coordinates: polygon }),
  Schema.Struct({ type: Schema.Literal('MultiPolygon'), coordinates: Schema.Array(polygon) }),
  Schema.Struct({
    type: Schema.Literal('GeometryCollection'),
    geometries: Schema.Array(Schema.suspend(() => ChoroplethGeometry)),
  }),
])
export const ChoroplethFeature = Schema.Struct({
  type: Schema.Literal('Feature'),
  id: Schema.optionalKey(Schema.Union([Schema.String, Schema.Finite])),
  properties: Schema.NullOr(
    Schema.StructWithRest(
      Schema.Struct({
        name: string,
        id: Schema.optionalKey(Schema.Union([Schema.String, Schema.Finite])),
      }),
      [Schema.Record(Schema.String, Schema.Json)],
    ),
  ),
  geometry: ChoroplethGeometry,
})
export const ChoroplethData = Schema.Struct({
  type: Schema.Literal('FeatureCollection'),
  features: Schema.Array(ChoroplethFeature),
})
export interface ChoroplethSvgResource {
  readonly tag:
    | 'pattern'
    | 'rect'
    | 'path'
    | 'circle'
    | 'line'
    | 'g'
    | 'polygon'
    | 'polyline'
    | 'ellipse'
    | 'linearGradient'
    | 'radialGradient'
    | 'stop'
  readonly attributes: Readonly<Record<string, string | number>>
  readonly children?: ReadonlyArray<ChoroplethSvgResource | string>
}
export const ChoroplethSvgResource: Schema.Codec<ChoroplethSvgResource> = Schema.Struct({
  tag: Schema.Literals([
    'pattern',
    'rect',
    'path',
    'circle',
    'line',
    'g',
    'polygon',
    'polyline',
    'ellipse',
    'linearGradient',
    'radialGradient',
    'stop',
  ]),
  attributes: Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Finite])),
  children: Schema.optionalKey(
    Schema.Array(Schema.Union([Schema.String, Schema.suspend(() => ChoroplethSvgResource)])),
  ),
})
export const ChoroplethTransform = Schema.Struct({
  scale: Schema.Finite,
  x: Schema.Finite,
  y: Schema.Finite,
})
export const ChoroplethChartProps = Schema.Struct({
  id: Schema.String,
  data: ChoroplethData,
  margin: Schema.optionalKey(
    Schema.Struct({ top: number, right: number, bottom: number, left: number }),
  ),
  animationDuration: number,
  enterTransition: Schema.optionalKey(
    Schema.Struct({
      type: Schema.optionalKey(Schema.Unknown),
      duration: number,
      delay: number,
      ease: Schema.optionalKey(Schema.Union([easing, Schema.Array(easing)])),
      stiffness: number,
      damping: number,
      mass: number,
      bounce: number,
    }),
  ),
  revealSignature: string,
  aspectRatio: string,
  scale: number,
  center: Schema.optionalKey(pair),
  translate: Schema.optionalKey(pair),
  zoomEnabled: Schema.optionalKey(Schema.Boolean),
  zoomMin: number,
  zoomMax: number,
  initialZoom: Schema.optionalKey(ChoroplethTransform),
  transform: Schema.optionalKey(ChoroplethTransform),
  transformRevision: Schema.optionalKey(Schema.Int),
  hoverRevision: Schema.optionalKey(Schema.Int),
  hoveredIndex: Schema.optionalKey(Schema.NullOr(Schema.Int)),
  className: string,
  ariaLabel: string,
  ariaDescription: string,
  feature: Schema.optionalKey(
    Schema.Struct({
      fill: string,
      stroke: string,
      strokeWidth: number,
      fadedOpacity: number,
      colors: Schema.optionalKey(Schema.Array(Schema.String)),
      patterns: Schema.optionalKey(Schema.Array(ChoroplethSvgResource)),
      patternIds: Schema.optionalKey(Schema.Array(Schema.NullOr(Schema.String))),
    }),
  ),
  graticule: Schema.optionalKey(
    Schema.Struct({ stroke: string, strokeWidth: number, step: Schema.optionalKey(pair) }),
  ),
  tooltip: Schema.optionalKey(
    Schema.Struct({
      nameKey: string,
      valueKey: string,
      valueLabel: string,
      className: string,
      backgroundColor: string,
      panelStyle: Schema.optionalKey(
        Schema.Record(Schema.String, Schema.Union([Schema.String, Schema.Finite])),
      ),
      locale: string,
      prefix: string,
      suffix: string,
      maximumFractionDigits: number,
    }),
  ),
})
export type ChoroplethChartProps = typeof ChoroplethChartProps.Type
export const ChoroplethObservation = Schema.Union([
  Schema.TaggedStruct('HoverChanged', { index: Schema.NullOr(Schema.Int) }),
  Schema.TaggedStruct('TransformChanged', {
    ...ChoroplethTransform.fields,
    dragging: Schema.Boolean,
  }),
])
export type ChoroplethObservation = typeof ChoroplethObservation.Type
