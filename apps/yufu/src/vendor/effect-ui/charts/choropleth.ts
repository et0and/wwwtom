import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { ChoroplethChartProps, ChoroplethObservation } from './choropleth-props'
import { mountChoropleth, choroplethScene } from './choropleth-engine.js'
import { serverScene } from './server-scene'
import { choroplethResource } from './choropleth-server'
export const ChoroplethEvents = UiSchema.TaggedEnum({
  HoverChanged: { index: Schema.NullOr(Schema.Int) },
  TransformChanged: {
    scale: Schema.Finite,
    x: Schema.Finite,
    y: Schema.Finite,
    dragging: Schema.Boolean,
  },
})
const MountChoropleth = Mount.makeStream(
  'Bklit.Choropleth',
  { args: { configuration: ChoroplethChartProps } },
  (node: HTMLElement, initial, changes) =>
    Stream.callback<ChoroplethObservation>((queue) =>
      Effect.gen(function* () {
        const resource = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const surface = node.ownerDocument.createElement('div')
            surface.dataset.choroplethSurface = ''
            const fallback = node.querySelector<HTMLElement>('[data-choropleth-fallback]')
            node.append(surface)
            try {
              const chart = mountChoropleth(surface, initial.configuration, (event) =>
                Queue.offerUnsafe(queue, event),
              )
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
export const ChoroplethChart = Html.component({
  name: 'Bklit.ChoroplethChart',
  props: ChoroplethChartProps,
  model: Schema.Void,
  message: ChoroplethObservation,
  events: ChoroplethEvents,
  restore: false,
}).make({
  init: () => undefined,
  update: {
    HoverChanged: ($, { index }) => $.emit(ChoroplethEvents.HoverChanged({ index })),
    TransformChanged: ($, transform) => $.emit(ChoroplethEvents.TransformChanged(transform)),
  },
  view: (h) => {
    const zoom = h.props.transform ?? h.props.initialZoom ?? { scale: 1, x: 0, y: 0 }
    const scene = choroplethScene(h.props)
    return h.div
      .key(h.props.id)
      .attr('data-effect-choropleth', h.props.id)
      .onMount(MountChoropleth({ configuration: h.props }))
      .children(
        h.div
          .attr('data-choropleth-fallback', '')
          .attr('data-bkm-chart', 'choropleth')
          .style({
            aspectRatio: h.props.aspectRatio ?? '16 / 9',
            overflow: 'hidden',
            position: 'relative',
            '--bkm-zk': String(zoom.scale),
            '--bkm-zx': `${zoom.x}px`,
            '--bkm-zy': `${zoom.y}px`,
          })
          .children(
            serverScene(h, scene, h.props.id, h.props.ariaLabel ?? 'Choropleth chart').attr(
              'aria-description',
              h.props.ariaDescription,
            ),
            h.svg
              .attrs({ width: '0', height: '0', 'aria-hidden': 'true' })
              .children(
                h.defs.children(
                  (h.props.feature?.patterns ?? []).map((resource) =>
                    choroplethResource(h, resource, `${h.props.id}-`),
                  ),
                ),
              ),
          ),
      )
  },
})
export {
  ChoroplethChartProps,
  ChoroplethData,
  ChoroplethFeature,
  ChoroplethGeometry,
  ChoroplethSvgResource,
  ChoroplethTransform,
} from './choropleth-props'

export { choroplethProjection } from './choropleth-engine.js'
