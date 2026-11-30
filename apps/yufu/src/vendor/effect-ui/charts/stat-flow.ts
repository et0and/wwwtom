import { Component, Mount } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Schema, Stream } from 'effect'
import { mountStatNumber, STAT_HOST } from './number-element'
import { ChartStatFlowProps, formatStatValue } from './props'

const sameConfiguration = Schema.toEquivalence(ChartStatFlowProps)
const AnimateNumber = Mount.make(
  'Bklit.AnimateNumber',
  { args: { configuration: ChartStatFlowProps } },
  (element: unknown, initial, changes) =>
    Effect.gen(function* () {
      const number = yield* Effect.acquireRelease(
        Effect.sync(() => {
          if (!(element instanceof HTMLElement)) throw new TypeError('Expected an HTML chart host')
          return mountStatNumber(element, initial.configuration)
        }),
        (host) => Effect.sync(host.destroy),
      )
      let accepted = initial.configuration
      yield* Effect.forkScoped(
        Stream.runForEach(changes, ({ configuration }) =>
          Effect.sync(() => {
            if (sameConfiguration(accepted, configuration)) return
            number.update(configuration)
            accepted = configuration
          }),
        ),
      )
    }).pipe(Effect.as(Component.noop)),
)

export const ChartStatFlow = Html.component({
  name: 'Bklit.ChartStatFlow',
  props: ChartStatFlowProps,
  model: Schema.Void,
  message: Schema.Never,
}).make({
  init: () => undefined,
  update: ($) => $.model,
  view: (h) => {
    const props = h.props
    const formatted = formatStatValue(props)
    return h.div
      .attr('data-effect-stat-flow', '')
      .class('bk-stat-flow flex flex-col')
      .children(
        h.span.class(props.valueClassName ?? 'bk-stat-value text-2xl font-bold').children(
          h
            .el(STAT_HOST)
            .attr('role', 'img')
            .attr('aria-label', formatted)
            .onMount(AnimateNumber({ configuration: props }))
            .children(formatted),
        ),
        h.span.class(props.labelClassName ?? 'bk-stat-label text-xs').children(props.label),
      )
  },
})

export { ChartStatFlowProps, ChartStatFlowFormat } from './props'
