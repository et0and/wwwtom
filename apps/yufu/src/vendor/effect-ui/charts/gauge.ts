import { Component, Mount } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Schema, Stream } from 'effect'
import { mountGauge } from './gauge-engine.js'
import { GaugeProps } from './gauge-props'
import { gaugeServer } from './gauge-server'

const sameConfiguration = Schema.toEquivalence(GaugeProps)
const MountGauge = Mount.make(
  'Bklit.MountGauge',
  { args: { configuration: GaugeProps } },
  (node: HTMLElement, initial, changes) =>
    Effect.gen(function* () {
      const owner = yield* Effect.acquireRelease(
        Effect.sync(() => {
          const fallback = node.querySelector<HTMLElement>('[data-gauge-fallback]')
          const surface = node.ownerDocument.createElement('div')
          surface.dataset.gaugeSurface = ''
          node.append(surface)
          const host = (() => {
            try {
              return mountGauge(surface, initial.configuration, `${initial.configuration.id}-live`)
            } catch (error) {
              surface.remove()
              throw error
            }
          })()
          const label = (props: GaugeProps) => {
            if (props.ariaLabel !== undefined)
              surface.querySelector('svg[role="img"]')?.setAttribute('aria-label', props.ariaLabel)
          }
          label(initial.configuration)
          if (fallback !== null) fallback.hidden = true
          return {
            update: (props: GaugeProps) => {
              if (props.id !== initial.configuration.id)
                throw new TypeError('Gauge id must remain stable for its mounted lifetime')
              host.update(props)
              label(props)
            },
            destroy: () => {
              try {
                host.destroy()
              } finally {
                surface.remove()
                if (fallback !== null) fallback.hidden = false
              }
            },
          }
        }),
        (host) => Effect.sync(host.destroy),
      )
      let accepted = initial.configuration
      yield* Effect.forkScoped(
        Stream.runForEach(changes, ({ configuration }) =>
          Effect.sync(() => {
            if (sameConfiguration(accepted, configuration)) return
            owner.update(configuration)
            accepted = configuration
          }),
        ),
      )
    }).pipe(Effect.as(Component.noop)),
)

/** Stable component key and id retain the original Bklit renderer and NumberFlow. */
export const Gauge = Html.component({
  name: 'Bklit.Gauge',
  props: GaugeProps,
  model: Schema.Void,
  message: Schema.Never,
}).make({
  init: () => undefined,
  update: ($) => $.model,
  view: (h) =>
    h.div
      .key(h.props.id)
      .attr('data-effect-gauge', h.props.id)
      .class('w-full min-w-0')
      .onMount(MountGauge({ configuration: h.props }))
      .children(h.div.attr('data-gauge-fallback', '').children(gaugeServer(h, h.props))),
})

export {
  GaugeProps,
  GaugeOrientation,
  GaugeLabelAlign,
  GaugeLabelPlacement,
  GaugeStatFormat,
  GaugeEnterTransition,
} from './gauge-props'
