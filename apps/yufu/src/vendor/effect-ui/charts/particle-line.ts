/* @license Derived from Bklit UI 76299da. MIT. See NOTICE. */
import { Component, Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Schema, Stream } from 'effect'
import { mountParticleLine } from './particle-line-host'
import { PARTICLE_LINE_GOLD, ParticleLineProps } from './particle-line-props'
import { TimeSeriesChart } from './time-series'

export {
  PARTICLE_LINE_GOLD,
  ParticleLineEffect,
  ParticleLineProps,
  ParticleLineSeries,
} from './particle-line-props'

const Message = UiSchema.TaggedEnum({ Hovered: { index: Schema.NullOr(Schema.Int) } })

const MountParticleLine = Mount.make(
  'Bklit.ParticleLine',
  { args: { configuration: ParticleLineProps, index: Schema.NullOr(Schema.Int) } },
  (node: HTMLElement, initial, changes) =>
    Effect.gen(function* () {
      const host = yield* Effect.acquireRelease(
        Effect.sync(() => mountParticleLine(node, initial.configuration, initial.index)),
        (resource) => Effect.sync(() => resource.destroy()),
      )
      yield* Stream.runForEach(changes, ({ configuration, index }) =>
        Effect.sync(() => host.update(configuration, index)),
      )
      return Component.noop
    }),
)

function chartConfiguration({ chart, particles }: ParticleLineProps) {
  return {
    ...chart,
    kind: 'line' as const,
    margin: { top: 28, right: 24, bottom: 36, left: 24, ...chart.margin },
    yAxes: chart.yAxes ?? [],
    grid: { horizontal: false, ...chart.grid },
    animationDuration: 0,
    series: particles.map((series) => ({
      kind: 'line' as const,
      dataKey: series.dataKey,
      ...(series.label === undefined ? {} : { label: series.label }),
      ...(series.yAxisId === undefined ? {} : { yAxisId: series.yAxisId }),
      color: series.stroke ?? series.colors?.[1] ?? PARTICLE_LINE_GOLD[1],
      strokeWidth: Math.max(0, series.strokeWidth ?? 2.5),
      fadeEdges: false,
      showHighlight: false,
    })),
  }
}

export const ParticleLineChart = Html.component({
  name: 'Bklit.ParticleLineChart',
  props: ParticleLineProps,
  model: Schema.NullOr(Schema.Int),
  message: Message,
  restore: false,
}).make({
  init: () => null,
  update: { Hovered: ($, { index }) => $.set(index) },
  view: (h, index) =>
    h.div
      .attr('data-particle-line', h.props.chart.id)
      .style({ position: 'relative', minWidth: '0' })
      .onMount(MountParticleLine({ configuration: h.props, index }))
      .children(
        TimeSeriesChart(h, {
          key: 'chart',
          props: chartConfiguration(h.props),
          onEmit: {
            FocusChanged: Message.Hovered,
            PhaseChanged: () => undefined,
          },
        }),
        h.div.attr('data-particle-layer', '').attr('aria-hidden', 'true').style({
          position: 'absolute',
          inset: '0',
          pointerEvents: 'none',
          overflow: 'hidden',
        }),
      ),
})
