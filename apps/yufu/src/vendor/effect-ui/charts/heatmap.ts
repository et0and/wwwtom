import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { HeatmapChartProps, HeatmapLevel } from './heatmap-props'
import { mountHeatmap, heatmapScene } from './heatmap-engine.js'
import { serverScene } from './server-scene'
export const HeatmapEvents = UiSchema.TaggedEnum({
  HoverChanged: { index: Schema.NullOr(Schema.Int) },
})
const Message = UiSchema.TaggedEnum({
  FocusObserved: { index: Schema.NullOr(Schema.Int) },
})
const MountHeatmap = Mount.makeStream(
  'Bklit.Heatmap',
  { args: { configuration: HeatmapChartProps } },
  (node: HTMLElement, initial, changes) =>
    Stream.callback<{ readonly index: number | null }>((queue) =>
      Effect.gen(function* () {
        const resource = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const surface = node.ownerDocument.createElement('div')
            surface.dataset.heatmapSurface = ''
            const fallback = node.querySelector<HTMLElement>('[data-heatmap-fallback]')
            node.append(surface)
            try {
              const chart = mountHeatmap(surface, initial.configuration, (index) => {
                Queue.offerUnsafe(queue, { index })
              })
              if (fallback) fallback.hidden = true
              return { chart, surface, fallback }
            } catch (error) {
              surface.remove()
              throw error
            }
          }),
          ({ chart, surface, fallback }) =>
            Effect.sync(() => {
              try {
                chart.destroy()
              } finally {
                surface.remove()
                if (fallback) fallback.hidden = false
              }
            }),
        )
        yield* Effect.forkScoped(
          Stream.runForEach(changes, ({ configuration }) =>
            Effect.sync(() => resource.chart.update(configuration)),
          ),
        )
      }),
    ),
)
export const HeatmapChart = Html.component({
  name: 'Bklit.HeatmapChart',
  props: HeatmapChartProps,
  model: Schema.Void,
  message: Message,
  events: HeatmapEvents,
  restore: false,
}).make({
  init: () => undefined,
  update: {
    FocusObserved: ($, { index }) => $.emit(HeatmapEvents.HoverChanged({ index })),
  },
  view: (h) => {
    const scene = heatmapScene(h.props)
    return h.div
      .key(h.props.id)
      .attr('data-effect-heatmap', h.props.id)
      .onMount(MountHeatmap({ configuration: h.props }).pipe(Mount.map(Message.FocusObserved)))
      .children(
        h.div
          .attr('data-heatmap-fallback', '')
          .style({ aspectRatio: `${scene.width} / ${scene.height}` })
          .children(
            serverScene(h, scene, h.props.id, h.props.ariaLabel ?? 'Heatmap chart').attrs({
              'aria-description': h.props.ariaDescription,
            }),
          ),
      )
  },
})
export {
  HeatmapChartProps,
  HeatmapLevel,
  HeatmapCell,
  HeatmapCells,
  HeatmapYAxis,
  HeatmapTooltip,
  HeatmapSeparator,
} from './heatmap-props'

interface LegendOptions<Msg> {
  readonly highlightedLevel: typeof HeatmapLevel.Type | null
  readonly onHighlight: (level: typeof HeatmapLevel.Type | null) => Msg
}

export function HeatmapLegend<Msg>(h: Html.H<Msg>, options: LegendOptions<Msg>) {
  return h.div
    .attrs({ role: 'group', 'aria-label': 'Contribution levels' })
    .class('flex items-center justify-end gap-2 text-xs text-muted-foreground')
    .children(
      h.span.children('Less'),
      h.span.class('flex items-center gap-0.5').children(
        HeatmapLevel.literals.map((level) =>
          h.button
            .key(String(level))
            .attrs({ type: 'button', 'aria-label': 'Contribution level ' + level })
            .class(
              'size-3 rounded-xs outline-offset-2 focus-visible:outline-2 transition-transform motion-reduce:transition-none',
              options.highlightedLevel === level ? 'scale-125' : '',
            )
            .style({ backgroundColor: `var(--chart-scale-0${level + 1})` })
            .on('mouseenter', options.onHighlight(level))
            .on('mouseleave', options.onHighlight(null))
            .on('focus', options.onHighlight(level))
            .on('blur', options.onHighlight(null)),
        ),
      ),
      h.span.children('More'),
    )
}
