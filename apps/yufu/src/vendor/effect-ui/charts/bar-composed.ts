import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { BarChartProps, ComposedChartProps, CartesianFact } from './bar-composed-props'
import { mountCartesian } from './bar-composed-engine.js'
import {
  BarServerFallback,
  ComposedServerFallback,
  squareGradientResources,
} from './bar-composed-server'
import { cartesianTooltip } from './bar-composed-tooltip'

export {
  BarChartProps,
  ComposedChartProps,
  BarLayer,
  ComposedLayer,
  CartesianPhase,
} from './bar-composed-props'
export const CartesianEvents = UiSchema.TaggedEnum({
  FocusChanged: { index: Schema.NullOr(Schema.Int) },
  PhaseChanged: { phase: CartesianFact.fields.phase },
})
const Message = UiSchema.TaggedEnum({ Observed: CartesianFact.fields })
const configurationAttribute = 'data-cartesian-configuration'

function lifetime<Props>(
  node: HTMLElement,
  initial: Props,
  changes: Stream.Stream<{ readonly configuration: Props }>,
  mount: (
    surface: HTMLElement,
    props: Props,
    panel: HTMLElement,
    observe: (fact: CartesianFact) => void,
  ) => { update(props: Props): void; destroy(): void },
) {
  return Stream.callback<CartesianFact>((queue) =>
    Effect.gen(function* () {
      const host = yield* Effect.acquireRelease(
        Effect.sync(() => {
          const panel = node.querySelector<HTMLElement>('[data-cartesian-tooltip]')
          if (!panel)
            throw new TypeError('Cartesian Mount requires its committed native tooltip shell')
          const surface = node.ownerDocument.createElement('div')
          surface.dataset.cartesianSurface = ''
          const fallback = node.querySelector<HTMLElement>('[data-cartesian-fallback]')
          node.append(surface)
          try {
            const chart = mount(surface, initial, panel, (fact) => {
              Queue.offerUnsafe(queue, fact)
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
          Effect.sync(() => host.chart.update(configuration)),
        ),
      )
    }),
  )
}
const MountBar = Mount.makeStream(
  'Bklit.MountBar',
  { args: { configuration: BarChartProps } },
  (node: HTMLElement, args, changes) =>
    lifetime(node, args.configuration, changes, (surface, props, panel, observe) =>
      mountCartesian('bar', surface, props, panel, observe),
    ),
)
const MountComposed = Mount.makeStream(
  'Bklit.MountComposed',
  { args: { configuration: ComposedChartProps } },
  (node: HTMLElement, args, changes) =>
    lifetime(node, args.configuration, changes, (surface, props, panel, observe) =>
      mountCartesian('composed', surface, props, panel, observe),
    ),
)

export const BarChart = Html.component({
  name: 'Bklit.BarChart',
  props: BarChartProps,
  model: CartesianFact,
  message: Message,
  events: CartesianEvents,
  restore: false,
}).make({
  init: ($) => ({ index: null, phase: $.props.status === 'loading' ? 'loading' : 'revealing' }),
  update: {
    Observed: ($, fact) => {
      const next = $.evolve({ index: fact.index, phase: fact.phase })
      if ($.model.index !== fact.index && $.model.phase !== fact.phase)
        return next.emit(
          CartesianEvents.FocusChanged({ index: fact.index }),
          CartesianEvents.PhaseChanged({ phase: fact.phase }),
        )
      if ($.model.index !== fact.index)
        return next.emit(CartesianEvents.FocusChanged({ index: fact.index }))
      if ($.model.phase !== fact.phase)
        return next.emit(CartesianEvents.PhaseChanged({ phase: fact.phase }))
      return next
    },
  },
  view: (h, model) =>
    h.div
      .key(h.props.id)
      .attr('data-effect-bar-chart', h.props.id)
      .attr('data-chart-phase', model.phase)
      .attr(configurationAttribute, JSON.stringify(h.props))
      .onMount(MountBar({ configuration: h.props }).pipe(Mount.map(Message.Observed)))
      .children(
        BarServerFallback(h, { key: 'fallback', props: h.props }),
        squareGradientResources(h, h.props),
        cartesianTooltip(h, 'bar', h.props, model.index, model.phase === 'ready'),
      ),
})
export const ComposedChart = Html.component({
  name: 'Bklit.ComposedChart',
  props: ComposedChartProps,
  model: CartesianFact,
  message: Message,
  events: CartesianEvents,
  restore: false,
}).make({
  init: ($) => ({ index: null, phase: $.props.status === 'loading' ? 'loading' : 'revealing' }),
  update: {
    Observed: ($, fact) => {
      const next = $.evolve({ index: fact.index, phase: fact.phase })
      if ($.model.index !== fact.index && $.model.phase !== fact.phase)
        return next.emit(
          CartesianEvents.FocusChanged({ index: fact.index }),
          CartesianEvents.PhaseChanged({ phase: fact.phase }),
        )
      if ($.model.index !== fact.index)
        return next.emit(CartesianEvents.FocusChanged({ index: fact.index }))
      if ($.model.phase !== fact.phase)
        return next.emit(CartesianEvents.PhaseChanged({ phase: fact.phase }))
      return next
    },
  },
  view: (h, model) =>
    h.div
      .key(h.props.id)
      .attr('data-effect-composed-chart', h.props.id)
      .attr('data-chart-phase', model.phase)
      .attr(configurationAttribute, JSON.stringify(h.props))
      .onMount(MountComposed({ configuration: h.props }).pipe(Mount.map(Message.Observed)))
      .children(
        ComposedServerFallback(h, { key: 'fallback', props: h.props }),
        cartesianTooltip(h, 'composed', h.props, model.index, model.phase === 'ready'),
      ),
})
