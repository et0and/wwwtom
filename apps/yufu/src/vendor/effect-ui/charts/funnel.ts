import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { mountFunnel } from './funnel-engine.js'
import { FunnelChartProps } from './funnel-props'
import { funnelServer } from './funnel-server'

export const FunnelEvents = UiSchema.TaggedEnum({
  HoverChanged: { index: Schema.NullOr(Schema.Int) },
})
const Message = UiSchema.TaggedEnum({ FocusObserved: { index: Schema.NullOr(Schema.Int) } })
const MountFunnel = Mount.makeStream(
  'Bklit.Funnel',
  { args: { configuration: FunnelChartProps } },
  (node: HTMLElement, initial, changes) =>
    Stream.callback<{ readonly index: number | null }>((queue) =>
      Effect.gen(function* () {
        const host = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const surface = node.ownerDocument.createElement('div')
            surface.dataset.funnelSurface = ''
            const fallback = node.querySelector<HTMLElement>('[data-funnel-fallback]')
            node.append(surface)
            let chart: ReturnType<typeof mountFunnel>
            try {
              chart = mountFunnel(surface, initial.configuration, (index) => {
                Queue.offerUnsafe(queue, { index })
              })
            } catch (error) {
              surface.remove()
              throw error
            }
            if (fallback !== null) fallback.hidden = true
            return { surface, fallback, chart }
          }),
          ({ surface, fallback, chart }) =>
            Effect.sync(() => {
              try {
                chart.destroy()
              } finally {
                surface.remove()
                if (fallback !== null) fallback.hidden = false
              }
            }),
        )
        yield* Effect.forkScoped(
          Stream.runForEach(changes, ({ configuration }) =>
            Effect.sync(() => host.chart.update(configuration)),
          ),
        )
      }),
    ),
)

/** Keep key and id stable across data updates and Ramka maximization. */
export const FunnelChart = Html.component({
  name: 'Bklit.FunnelChart',
  props: FunnelChartProps,
  model: Schema.Void,
  message: Message,
  events: FunnelEvents,
  restore: false,
}).make({
  init: () => undefined,
  update: { FocusObserved: ($, { index }) => $.emit(FunnelEvents.HoverChanged({ index })) },
  view: (h) =>
    h.div
      .key(h.props.id)
      .attr('data-effect-funnel', h.props.id)
      .class('w-full min-w-0')
      .onMount(MountFunnel({ configuration: h.props }).pipe(Mount.map(Message.FocusObserved)))
      .children(h.div.attr('data-funnel-fallback', '').children(funnelServer(h, h.props))),
})
export { FunnelChartProps, FunnelStage, FunnelEnterTransition } from './funnel-props'
