import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import {
  buildSparklineBarSegment,
  describeSparkline,
  sparklineBarWidth,
  type SparklineLayout,
} from './sparkline-geometry'
import { mountSparklineHost } from './sparkline-host'
import {
  sparklineFillPath,
  sparklineHeight,
  sparklineLayout,
  sparklinePadding,
  sparklineStrokePath,
  sparklineValues,
  sparklineWidth,
} from './sparkline-layout'
import { SparklineProps } from './sparkline-props'

export { SparklineProps, SparklineDatum, SparklineKind } from './sparkline-props'

const HoverIndex = Schema.NullOr(Schema.Natural)
export const SparklineEvents = UiSchema.TaggedEnum({ HoverChanged: { index: HoverIndex } })
const Message = UiSchema.TaggedEnum({
  Measured: { width: Schema.Finite },
  HoverObserved: { index: HoverIndex },
})

const MountSparkline = Mount.makeStream(
  'Bklit.Sparkline',
  { args: { configuration: SparklineProps, width: Schema.Finite, hover: HoverIndex } },
  (node: HTMLElement, initial, changes) =>
    Stream.callback<typeof Message.Type>((queue) =>
      Effect.gen(function* () {
        const host = yield* Effect.acquireRelease(
          Effect.sync(() =>
            mountSparklineHost(
              node,
              initial,
              (width) => Queue.offerUnsafe(queue, Message.Measured({ width })),
              (index) => Queue.offerUnsafe(queue, Message.HoverObserved({ index })),
            ),
          ),
          (host) => Effect.sync(host.destroy),
        )
        yield* Effect.forkScoped(
          Stream.runForEach(changes, (frame) => Effect.sync(() => host.update(frame))),
        )
      }),
    ),
)

const guideColor = 'var(--chart-indicator-color)'

function sparklineSvg(
  h: Html.H<typeof Message.Type>,
  props: SparklineProps,
  layout: SparklineLayout,
  width: number,
  hover: number | null,
) {
  const height = sparklineHeight(props)
  const padding = sparklinePadding(props)
  const variant = props.crosshair ?? 'dashed'
  const hovered = hover === null ? undefined : layout.points[hover]
  const active = hovered !== undefined && Number.isFinite(hovered.y)
  const end = layout.points.findLast((point) => Number.isFinite(point.y))
  const color = props.color ?? 'var(--chart-line-primary)'
  const id =
    'spark-' + Array.from(props.id, (letter) => letter.codePointAt(0)?.toString(16)).join('-')
  const fillId = id + '-fill'
  const guideId = id + '-guide'
  const clipId = id + '-highlight'
  const highlight = active && props.showHighlight !== false
  const lineOpacity = props.inactiveOpacity ?? (props.kind === 'bar' ? 0.4 : 0.5)
  const threshold = props.strokeWidth ?? 1.5

  const gradient = (id: string, paint: string, stops: ReadonlyArray<readonly [string, string]>) =>
    h.linearGradient.attrs({ id, x1: '0', x2: '0', y1: '0', y2: '1' }).children(
      stops.map(([offset, opacity]) =>
        h.stop.key(offset).attrs({
          offset,
          'stop-color': paint,
          'stop-opacity': opacity,
        }),
      ),
    )
  const stroke = (path: string) =>
    h.path.attrs({
      d: path,
      fill: 'none',
      stroke: color,
      'stroke-width': String(threshold),
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    })

  const baseStroke = sparklineStrokePath(props, layout)
  const baseFill = sparklineFillPath(props, layout)
  const slot = layout.band || width / Math.max(1, layout.points.length - 1)
  return h.svg
    .attrs({
      role: 'img',
      'aria-label': props.ariaLabel ?? describeSparkline(sparklineValues(props)),
      viewBox: `0 0 ${width} ${height}`,
      width: '100%',
      height: String(height),
      preserveAspectRatio: 'none',
      tabindex: props.interactive === false ? undefined : '0',
    })
    .class(
      'block touch-pan-y overflow-visible focus-visible:outline-1 focus-visible:outline-offset-2',
    )
    .children(
      h.defs.children(
        props.kind === 'area' && props.fill !== 'solid'
          ? gradient(fillId, color, [
              ['0', String(props.fillOpacity ?? 0.3)],
              ['1', '0'],
            ])
          : false,
        variant === 'gradient'
          ? gradient(guideId, guideColor, [
              ['0', '0'],
              ['0.5', '1'],
              ['1', '0'],
            ])
          : false,
        highlight && props.kind !== 'bar' && hovered !== undefined
          ? h.clipPath.attr('id', clipId).children(
              h.rect.attrs({
                x: String(Math.max(0, hovered.x - slot)),
                width: String(slot * 2),
                height: String(height),
              }),
            )
          : false,
      ),
      h.g.attr('data-sparkline-entrance', '').children(
        h.g
          .style({ opacity: highlight ? String(lineOpacity) : '1' })
          .class('transition-opacity duration-[400ms] ease-in-out motion-reduce:transition-none')
          .children(
            props.kind === 'line'
              ? false
              : h.path.attrs({
                  d: baseFill,
                  'data-sparkline-fill': '',
                  fill: props.kind === 'bar' || props.fill === 'solid' ? color : `url(#${fillId})`,
                  'fill-opacity':
                    props.kind === 'area' && props.fill === 'solid'
                      ? String(props.fillOpacity ?? 0.3)
                      : undefined,
                }),
            props.kind === 'bar' ? false : stroke(baseStroke).attr('data-sparkline-stroke', ''),
          ),
        highlight &&
          hovered !== undefined &&
          (props.kind === 'bar'
            ? h.path.attrs({
                'data-sparkline-highlight': '',
                d: buildSparklineBarSegment(
                  hovered.x,
                  sparklineBarWidth(slot, props.barGap ?? 2),
                  hovered.y,
                  layout.baselineY,
                  props.barRadius ?? 1,
                ),
                fill: color,
              })
            : stroke(baseStroke).attrs({
                'clip-path': `url(#${clipId})`,
                'data-sparkline-highlight': '',
              })),
        !active &&
          props.endDot &&
          end !== undefined &&
          h.circle.attrs({ cx: String(end.x), cy: String(end.y), r: '2.5', fill: color }),
      ),
      h.g
        .attr('data-sparkline-guide', '')
        .attrs({ 'aria-hidden': 'true', transform: `translate(${hovered?.x ?? 0} 0)` })
        .class('pointer-events-none', active ? '' : 'hidden')
        .children(
          variant === false
            ? false
            : variant === 'gradient'
              ? h.rect.attrs({
                  x: '-0.5',
                  y: '0',
                  width: '1',
                  height: String(height),
                  fill: `url(#${guideId})`,
                })
              : h.line.attrs({
                  x1: '0',
                  x2: '0',
                  y1: String(padding.top / 2),
                  y2: String(height - padding.bottom / 2),
                  stroke: guideColor,
                  'stroke-width': '1',
                  'stroke-dasharray': variant === 'dashed' ? '2 2' : undefined,
                }),
          props.dot !== false &&
            h.circle.attrs({
              'data-sparkline-dot': '',
              cy: String(active ? hovered.y : 0),
              r: '3.5',
              fill: color,
              stroke: 'var(--chart-background)',
              'stroke-width': '1.5',
            }),
        ),
    )
}

export const Sparkline = Html.component({
  name: 'Bklit.Sparkline',
  props: SparklineProps,
  model: Schema.Struct({ width: Schema.Finite, index: HoverIndex }),
  message: Message,
  events: SparklineEvents,
  restore: false,
}).make({
  init: () => ({ width: sparklineWidth, index: null }),
  update: {
    Measured: ($, { width }) => (width === $.model.width ? $.model : $.evolve({ width })),
    HoverObserved: ($, { index }) =>
      $.evolve({ index }).emit(SparklineEvents.HoverChanged({ index })),
  },
  view: (h, model) => {
    const props = h.props
    const hover = props.hoverIndex === undefined ? model.index : props.hoverIndex
    const width = props.width ?? model.width
    const layout = sparklineLayout(props, width)
    return h.div
      .key(props.id)
      .attr('data-effect-sparkline', props.id)
      .attr('data-sparkline-index', hover === null ? undefined : String(hover))
      .class('relative w-full min-w-0 max-w-full', props.className)
      .style({
        height: `${sparklineHeight(props)}px`,
        width: props.width === undefined ? '' : `${width}px`,
      })
      .onMount(MountSparkline({ configuration: props, width, hover }))
      .children(sparklineSvg(h, props, layout, width, hover))
  },
})
