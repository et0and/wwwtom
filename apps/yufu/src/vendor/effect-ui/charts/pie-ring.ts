import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { mountPie, mountRing } from './pie-ring-engine.js'
import type { PolarHost } from './pie-ring-engine.js'
import { PieChartProps, RingChartProps } from './pie-ring-props'
import { polarServer } from './pie-ring-server'

export const PolarEvents = UiSchema.TaggedEnum({
  HoverChanged: { index: Schema.NullOr(Schema.Int) },
})
const Message = UiSchema.TaggedEnum({ FocusObserved: { index: Schema.NullOr(Schema.Int) } })

function lifetime<Props>(
  node: HTMLElement,
  initial: Props,
  changes: Stream.Stream<{ readonly configuration: Props }>,
  mount: (
    surface: HTMLElement,
    props: Props,
    observe: (index: number | null) => void,
  ) => PolarHost<Props>,
) {
  return Stream.callback<{ readonly index: number | null }>((queue) =>
    Effect.gen(function* () {
      const host = yield* Effect.acquireRelease(
        Effect.sync(() => {
          const surface = node.ownerDocument.createElement('div')
          surface.dataset.polarSurface = ''
          const fallback = node.querySelector<HTMLElement>('[data-polar-fallback]')
          node.append(surface)
          let chart: PolarHost<Props>
          try {
            chart = mount(surface, initial, (index) => {
              Queue.offerUnsafe(queue, { index })
            })
          } catch (error) {
            surface.remove()
            throw error
          }
          if (fallback !== null) fallback.hidden = true
          return { chart, surface, fallback }
        }),
        ({ chart, surface, fallback }) =>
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
  )
}
const MountPie = Mount.makeStream(
  'Bklit.Pie',
  { args: { configuration: PieChartProps } },
  (node: HTMLElement, initial, changes) => lifetime(node, initial.configuration, changes, mountPie),
)
const MountRing = Mount.makeStream(
  'Bklit.Ring',
  { args: { configuration: RingChartProps } },
  (node: HTMLElement, initial, changes) =>
    lifetime(node, initial.configuration, changes, mountRing),
)

export const PieChart = Html.component({
  name: 'Bklit.PieChart',
  props: PieChartProps,
  model: Schema.Void,
  message: Message,
  events: PolarEvents,
  restore: false,
}).make({
  init: () => undefined,
  update: { FocusObserved: ($, { index }) => $.emit(PolarEvents.HoverChanged({ index })) },
  view: (h) =>
    h.div
      .key(h.props.id)
      .attr('data-effect-pie', h.props.id)
      .onMount(MountPie({ configuration: h.props }).pipe(Mount.map(Message.FocusObserved)))
      .children(
        h.div
          .attr('data-polar-fallback', '')
          .children(polarServer(h, { family: 'pie', props: h.props })),
      ),
})
export const RingChart = Html.component({
  name: 'Bklit.RingChart',
  props: RingChartProps,
  model: Schema.Void,
  message: Message,
  events: PolarEvents,
  restore: false,
}).make({
  init: () => undefined,
  update: { FocusObserved: ($, { index }) => $.emit(PolarEvents.HoverChanged({ index })) },
  view: (h) =>
    h.div
      .key(h.props.id)
      .attr('data-effect-ring', h.props.id)
      .onMount(MountRing({ configuration: h.props }).pipe(Mount.map(Message.FocusObserved)))
      .children(
        h.div
          .attr('data-polar-fallback', '')
          .children(polarServer(h, { family: 'ring', props: h.props })),
      ),
})
export {
  PieChartProps,
  RingChartProps,
  PieData,
  RingData,
  PieSlice,
  Ring,
  PolarCenter,
  PieResource,
} from './pie-ring-props'
