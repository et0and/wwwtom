import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { ChartLegend } from './legend'
import { ChartStatFlow } from './stat-flow'
import { mountRadialHost } from './radial-host'
import { radialNumberAt } from './radial-geometry'
import { RadialChartProps } from './radial-props'
import { radialScene, radialSeriesColor, type RadialScene } from './radial-scene'
import { radialFormat, radialPlot } from './radial-view'

export {
  RadialArea,
  RadialAxis,
  RadialBar,
  RadialChartProps,
  RadialDotBar,
  RadialDotPattern,
  RadialLayer,
  RadialLine,
  RadialRingBar,
  RadialScrubber,
  RadialSeries,
} from './radial-props'
export { cartesianToAngle, polarToCartesian, radialNumberAt } from './radial-geometry'

const Index = Schema.NullOr(Schema.Natural)
const Message = UiSchema.TaggedEnum({ Hovered: { index: Index }, LegendHovered: { index: Index } })
export const RadialEvents = UiSchema.TaggedEnum({ HoverChanged: { index: Index } })
const MountRadial = Mount.makeStream(
  'Bklit.Radial',
  {
    args: {
      start: Schema.Finite,
      end: Schema.Finite,
      count: Schema.Natural,
      inner: Schema.Finite,
      outer: Schema.Finite,
      hitInner: Schema.Finite,
      hitOuter: Schema.Finite,
      angular: Schema.Boolean,
      full: Schema.Boolean,
      now: Schema.Int,
      animate: Schema.Boolean,
      hover: Index,
      series: Index,
    },
  },
  (node: HTMLElement, initial, changes) =>
    Stream.callback<typeof Index.Type>((queue) =>
      Effect.gen(function* () {
        const host = yield* Effect.acquireRelease(
          Effect.sync(() =>
            mountRadialHost(node, initial, (index) => Queue.offerUnsafe(queue, index)),
          ),
          (host) => Effect.sync(host.destroy),
        )
        yield* Effect.forkScoped(
          Stream.runForEach(changes, (next) => Effect.sync(() => host.update(next))),
        )
      }),
    ),
)

const RadialArtwork = Html.component({
  name: 'Bklit.RadialArtwork',
  props: RadialChartProps,
  model: Schema.Void,
  message: Schema.Never,
}).make({
  init: () => undefined,
  update: ($) => $.model,
  view: (h) => radialPlot(h, radialScene(h.props)),
})

function center<M>(h: Html.H<M>, scene: RadialScene, index: number | null) {
  const config = scene.props.center
  if (config === undefined) return false
  const base = Object.values(scene.totals).reduce((sum, value) => sum + value, 0)
  const row = index === null ? undefined : scene.props.data[index]
  const live = scene.props.series.reduce(
    (sum, series) => sum + (radialNumberAt(row, series.dataKey) ?? 0),
    0,
  )
  const dataKey = config.dataKey
  const configured = dataKey === undefined ? null : radialNumberAt(row, dataKey)
  const comparison =
    config.comparisonDataKey === undefined ? null : radialNumberAt(row, config.comparisonDataKey)
  const value =
    index === null
      ? (config.value ?? (dataKey === undefined ? base : (scene.totals[dataKey] ?? base)))
      : (configured ?? comparison ?? live)
  const fmt = config.unit ?? 'number'
  const suffix = config.suffix ?? (fmt === 'percent' ? '%' : fmt === 'temperature' ? '°F' : '')
  const compact = fmt === 'compact'
  const viewport = scene.viewBox
  const delta = configured !== null && comparison !== null ? configured - comparison : null
  const detailValue =
    config.detailValueKey === undefined ? null : radialNumberAt(row, config.detailValueKey)
  const detailTotal =
    config.detailTotalKey === undefined ? null : radialNumberAt(row, config.detailTotalKey)
  const detail =
    detailValue !== null && detailTotal !== null
      ? radialFormat(detailValue) + ' of ' + radialFormat(detailTotal) + (config.detailSuffix ?? '')
      : config.detail
  const renderedLabel =
    index === null
      ? (config.defaultLabel ?? scene.props.ariaLabel)
      : (config.hoverLabelPrefix ?? '') +
        String(
          config.labelDataKey === undefined
            ? scene.label(index)
            : (row?.[config.labelDataKey] ?? scene.label(index)),
        ) +
        (config.hoverLabelSuffix ?? '')

  return h.div
    .attr('data-radial-center', '')
    .class(
      'pointer-events-none absolute flex flex-col items-center justify-center text-center @container',
    )
    .style({
      left: `${(-viewport.x / viewport.width) * 100}%`,
      top: `${(-viewport.y / viewport.height) * 100}%`,
      width: `${((2 * scene.layout.center * scene.radius) / viewport.width) * 100}%`,
      transform: scene.angular ? 'translate(-50%, -92%)' : 'translate(-50%, -50%)',
    })
    .children(
      ChartStatFlow(h, {
        key: 'center-stat',
        props: {
          value,
          label: renderedLabel,
          prefix: config.prefix ?? '',
          suffix,
          formatOptions: {
            ...(compact ? { notation: 'compact' } : {}),
            maximumFractionDigits: fmt === 'temperature' ? 1 : 0,
          },
          valueClassName: 'font-bold leading-none tracking-tight text-[clamp(0.875rem,19cqw,3rem)]',
          labelClassName: 'mt-1 text-muted-foreground text-[clamp(0.5rem,7cqw,1rem)]',
        },
      }),
      delta === null
        ? !detail
          ? false
          : h.span.class('text-muted-foreground text-[clamp(0.5rem,6cqw,0.8rem)]').children(detail)
        : h.span
            .class('text-[clamp(0.5rem,6cqw,0.8rem)]')
            .style({ color: delta < 0 ? 'var(--chart-negative)' : 'var(--chart-positive)' })
            .children(
              (delta < 0 ? '−' : '+') +
                radialFormat(Math.abs(delta)) +
                ' ' +
                (config.comparisonLabel ?? 'vs yesterday'),
            ),
    )
}

export const RadialChart = Html.component({
  name: 'Bklit.RadialChart',
  props: RadialChartProps,
  model: Schema.Struct({ hover: Index, series: Index }),
  message: Message,
  events: RadialEvents,
  restore: false,
}).make({
  init: () => ({ hover: null, series: null }),
  update: {
    Hovered: ($, { index }) =>
      $.evolve({ hover: index }).emit(RadialEvents.HoverChanged({ index })),
    LegendHovered: ($, { index }) => $.evolve({ series: index }),
  },
  view: (h, model) => {
    const props = h.props
    const scene = radialScene(props)
    const hover = props.hoveredIndex === undefined ? model.hover : props.hoveredIndex
    return h.div
      .key(props.id)
      .attr('data-effect-radial', props.id)
      .attr('data-radial-hover', hover === null ? undefined : String(hover))
      .class('mx-auto min-w-0 w-full')
      .style({ maxWidth: `${props.maxWidth ?? 640}px` })
      .onMount(
        MountRadial({
          start: scene.start,
          end: scene.end,
          count: scene.count,
          inner: scene.inner,
          outer: scene.outer,
          hitInner: scene.angular ? scene.inner : scene.radius * scene.layout.tickInner,
          hitOuter: scene.angular ? scene.outer : scene.radius,
          angular: scene.angular,
          full: scene.full,
          now: scene.now,
          animate: props.animate !== false,
          hover,
          series: model.series,
        }).pipe(Mount.map((index) => Message.Hovered({ index }))),
      )
      .children(
        h.div
          .class('relative w-full')
          .children(RadialArtwork(h, { key: 'artwork', props }), center(h, scene, hover)),
        props.legend !== undefined &&
          ChartLegend(h, {
            id: props.id + '-legend',
            items: props.series.map((series, index) => ({
              label: series.label ?? series.dataKey,
              color: radialSeriesColor(series, index),
              value: scene.totals[series.dataKey] ?? 0,
            })),
            hoveredIndex: model.series,
            showProgress: false,
            showPercentage: false,
            showValue: props.legend.showValues !== false,
            formatValue: (value) => radialFormat(value) + (props.legend?.suffix ?? ''),
            className: 'mx-auto flex w-full flex-row flex-wrap justify-center gap-4',
            onHoverChange: (index) => Message.LegendHovered({ index }),
          }),
      )
  },
})
