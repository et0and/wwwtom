import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { mountRadar, radarScene } from './radar-engine.js'
import { RadarProps } from './radar-props'
import { serverScene } from './server-scene'

export const RadarEvents = UiSchema.TaggedEnum({
  HoverChanged: { index: Schema.NullOr(Schema.Int) },
})
const Message = UiSchema.TaggedEnum({ FocusObserved: { index: Schema.NullOr(Schema.Int) } })
const MountRadar = Mount.makeStream(
  'Bklit.Radar',
  { args: { configuration: RadarProps } },
  (node: HTMLElement, initial, changes) =>
    Stream.callback<{ readonly index: number | null }>((queue) =>
      Effect.gen(function* () {
        const owner = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const surface = node.ownerDocument.createElement('div')
            surface.dataset.radarSurface = ''
            const fallback = node.querySelector<HTMLElement>('[data-radar-fallback]')
            node.append(surface)
            const chart = (() => {
              try {
                return mountRadar(surface, initial.configuration, (index) => {
                  Queue.offerUnsafe(queue, { index })
                })
              } catch (error) {
                surface.remove()
                throw error
              }
            })()
            if (fallback) fallback.hidden = true
            return { chart, surface, fallback }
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
            Effect.sync(() => owner.chart.update(configuration)),
          ),
        )
      }),
    ),
)
export const RadarChart = Html.component({
  name: 'Bklit.RadarChart',
  props: RadarProps,
  model: Schema.Void,
  message: Message,
  events: RadarEvents,
  restore: false,
}).make({
  init: () => undefined,
  update: { FocusObserved: ($, { index }) => $.emit(RadarEvents.HoverChanged({ index })) },
  view: (h) => {
    const props = h.props
    const fixed = props.size !== undefined && props.size !== 0
    const size = fixed ? props.size : 400
    return h.div
      .key(props.id)
      .attr('data-effect-radar', props.id)
      .style({ width: fixed ? `${size}px` : '100%', maxWidth: '100%' })
      .onMount(MountRadar({ configuration: props }).pipe(Mount.map(Message.FocusObserved)))
      .children(
        h.div
          .attr('data-radar-fallback', '')
          .style({ width: '100%', aspectRatio: '1' })
          .children(serverScene(h, radarScene(props), `${props.id}-ssr`, props.ariaLabel)),
        h.div.class('sr-only').children(
          h.table.children(
            h.caption.children(props.ariaLabel),
            h.thead.children(
              h.tr.children(
                h.th.attr('scope', 'col').children('Metric'),
                props.data.map((series) => h.th.attr('scope', 'col').children(series.label)),
              ),
            ),
            h.tbody.children(
              props.metrics.map((metric) =>
                h.tr.key(metric.key).children(
                  h.th.attr('scope', 'row').children(metric.label),
                  props.data.map((series) => h.td.children(String(series.values[metric.key] ?? 0))),
                ),
              ),
            ),
          ),
        ),
      )
  },
})
export {
  RadarProps,
  RadarDatum,
  RadarMetric,
  RadarChild,
  RadarAreaProps,
  RadarGridProps,
  RadarAxisProps,
  RadarLabelsProps,
  RadarArea,
  RadarGrid,
  RadarAxis,
  RadarLabels,
} from './radar-props'
