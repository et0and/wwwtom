import { plotStyle } from './plot-viewport'
import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { DateTime, Effect, Queue, Schema, Stream } from 'effect'
import { ScatterProps } from './scatter-props'
import { scatterScene, mountScatter } from './scatter-engine.js'
import { plotTooltip } from './plot-tooltip'
import { serverScene } from './server-scene'

const FocusIndex = Schema.NullOr(Schema.Int)
const Message = UiSchema.TaggedEnum({ Focused: { index: FocusIndex } })
const sameConfiguration = Schema.toEquivalence(ScatterProps)
const MountScatter = Mount.makeStream(
  'Bklit.MountScatter',
  { args: { configuration: ScatterProps } },
  (element: HTMLElement, initial, changes) =>
    Stream.callback<typeof FocusIndex.Type>((queue) =>
      Effect.gen(function* () {
        const owner = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const fallback = element.querySelector<HTMLElement>('[data-scatter-fallback]')
            const surface = element.ownerDocument.createElement('div')
            surface.dataset.scatterSurface = ''
            element.append(surface)
            const host = (() => {
              try {
                return mountScatter(
                  surface,
                  initial.configuration,
                  element.querySelector<HTMLElement>('[data-plot-tooltip]') ?? undefined,
                  (index) => Queue.offerUnsafe(queue, index),
                )
              } catch (error) {
                surface.remove()
                throw error
              }
            })()
            if (fallback) fallback.hidden = true
            return {
              update: host.update,
              destroy: () => {
                try {
                  host.destroy()
                } finally {
                  surface.remove()
                  if (fallback) fallback.hidden = false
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
      }),
    ),
)

const ScatterFallback = Html.component({
  name: 'Bklit.ScatterFallback',
  props: ScatterProps,
  model: Schema.Void,
  message: Schema.Never,
}).make({
  init: () => undefined,
  update: ($) => $.model,
  view: (h) => {
    const props = h.props
    const snapshot = scatterScene(props)
    return h.div
      .attr('data-scatter-fallback', '')
      .style(plotStyle(props, 300))
      .children(
        h.el('style').children(snapshot.css),
        h.svg
          .attrs({ width: '0', height: '0', 'aria-hidden': 'true' })
          .style({ position: 'absolute' })
          .children(
            h.defs.children(
              (snapshot.paint?.gradients ?? []).map((gradient) =>
                h.linearGradient
                  .attrs({
                    id: gradient.id,
                    gradientUnits: 'objectBoundingBox',
                    x1: '0',
                    x2: '0',
                    y1: String(gradient.y1),
                    y2: '0.5',
                  })
                  .children(
                    h.stop.attrs({ offset: '0%', 'stop-color': gradient.from }),
                    h.stop.attrs({ offset: '100%', 'stop-color': gradient.to }),
                  ),
              ),
            ),
          ),
        serverScene(h, snapshot.scene, `${props.id}-ssr`, props.ariaLabel),
      )
  },
})

export const ScatterChart = Html.component({
  name: 'Bklit.ScatterChart',
  props: ScatterProps,
  model: FocusIndex,
  message: Message,
}).make({
  init: () => null,
  update: { Focused: ($, { index }) => $.set(index) },
  view: (h, focus) => {
    const props = h.props
    const row = focus === null ? undefined : props.data[focus]
    return h.div
      .key(props.id)
      .attr('data-effect-scatter', props.id)
      .onMount(
        MountScatter({ configuration: props }).pipe(
          Mount.map((index) => Message.Focused({ index })),
        ),
      )
      .children(
        ScatterFallback(h, { key: 'fallback', props }),
        plotTooltip(
          h,
          props.id,
          row?.date,
          row === undefined
            ? []
            : props.series.flatMap((series) => {
                const value = row[series.dataKey]
                return value === undefined
                  ? []
                  : [
                      {
                        label: series.label ?? series.dataKey,
                        value,
                        ...(series.fill === undefined ? {} : { color: series.fill }),
                      },
                    ]
              }),
        ),
        h.table
          .style({
            position: 'absolute',
            width: '1px',
            height: '1px',
            overflow: 'hidden',
            clipPath: 'inset(50%)',
          })
          .children(
            h.caption.children(props.ariaLabel),
            h.thead.children(
              h.tr.children(
                ['Date', ...props.series.map((series) => series.label ?? series.dataKey)].map(
                  (label) => h.th.attr('scope', 'col').children(label),
                ),
              ),
            ),
            h.tbody.children(
              props.data.map((point, index) =>
                h.tr.key(String(index)).children(
                  h.th
                    .attr('scope', 'row')
                    .children(DateTime.formatIsoDate(DateTime.makeUnsafe(point.date))),
                  props.series
                    .map((series) => point[series.dataKey])
                    .map((value) => h.td.children(String(value))),
                ),
              ),
            ),
          ),
      )
  },
})
export { ScatterPoint, ScatterProps } from './scatter-props'
