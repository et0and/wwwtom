import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { SankeyChartProps } from './sankey-props'
import { mountSankey, sankeyScene } from './sankey-engine.js'
import { serverScene } from './server-scene'
export const SankeyEvents = UiSchema.TaggedEnum({
  HoverChanged: {
    kind: Schema.Literals(['node', 'link', 'none']),
    index: Schema.NullOr(Schema.Int),
  },
})
const Message = UiSchema.TaggedEnum({
  FocusObserved: {
    kind: Schema.Literals(['node', 'link', 'none']),
    index: Schema.NullOr(Schema.Int),
  },
})
const MountSankey = Mount.makeStream(
  'Bklit.Sankey',
  { args: { configuration: SankeyChartProps } },
  (node: HTMLElement, initial, changes) =>
    Stream.callback<{
      readonly kind: 'node' | 'link' | 'none'
      readonly index: number | null
    }>((queue) =>
      Effect.gen(function* () {
        const resource = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const surface = node.ownerDocument.createElement('div')
            surface.dataset.sankeySurface = ''
            const fallback = node.querySelector<HTMLElement>('[data-sankey-fallback]')
            node.append(surface)
            try {
              const chart = mountSankey(surface, initial.configuration, (focus) => {
                Queue.offerUnsafe(queue, focus)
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
export const SankeyChart = Html.component({
  name: 'Bklit.SankeyChart',
  props: SankeyChartProps,
  model: Schema.Void,
  message: Message,
  events: SankeyEvents,
  restore: false,
}).make({
  init: () => undefined,
  update: {
    FocusObserved: ($, focus) => $.emit(SankeyEvents.HoverChanged(focus)),
  },
  view: (h) =>
    h.div
      .key(h.props.id)
      .attr('data-effect-sankey', h.props.id)
      .onMount(MountSankey({ configuration: h.props }).pipe(Mount.map(Message.FocusObserved)))
      .children(
        h.div
          .attr('data-sankey-fallback', '')
          .style({ aspectRatio: h.props.aspectRatio ?? '2 / 1' })
          .children(
            serverScene(
              h,
              sankeyScene(h.props),
              h.props.id,
              h.props.ariaLabel ?? 'Sankey chart',
            ).attrs({ 'aria-description': h.props.ariaDescription }),
          ),
      ),
})
export { SankeyChartProps, SankeyNode, SankeyLink } from './sankey-props'
