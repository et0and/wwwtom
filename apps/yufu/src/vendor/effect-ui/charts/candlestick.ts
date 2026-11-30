import { plotStyle } from './plot-viewport'
import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { DateTime, Effect, Queue, Schema, Stream } from 'effect'
import { CandlestickProps } from './candlestick-props'
import { candlestickScene, mountCandlestick } from './candlestick-engine.js'
import { plotTooltip } from './plot-tooltip'
import { serverScene } from './server-scene'

const FocusIndex = Schema.NullOr(Schema.Int)
const Message = UiSchema.TaggedEnum({ Focused: { index: FocusIndex } })
const sameConfiguration = Schema.toEquivalence(CandlestickProps)
const MountCandlestick = Mount.makeStream(
  'Bklit.MountCandlestick',
  { args: { configuration: CandlestickProps } },
  (element: HTMLElement, initial, changes) =>
    Stream.callback<typeof FocusIndex.Type>((queue) =>
      Effect.gen(function* () {
        const owner = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const fallback = element.querySelector<HTMLElement>('[data-candlestick-fallback]')
            const surface = element.ownerDocument.createElement('div')
            surface.dataset.candlestickSurface = ''
            element.append(surface)
            const host = (() => {
              try {
                return mountCandlestick(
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

const CandlestickFallback = Html.component({
  name: 'Bklit.CandlestickFallback',
  props: CandlestickProps,
  model: Schema.Void,
  message: Schema.Never,
}).make({
  init: () => undefined,
  update: ($) => $.model,
  view: (h) => {
    const props = h.props
    return h.div
      .attr('data-candlestick-fallback', '')
      .style(plotStyle(props, 300))
      .children(serverScene(h, candlestickScene(props), props.id, props.ariaLabel))
  },
})

export const CandlestickChart = Html.component({
  name: 'Bklit.CandlestickChart',
  props: CandlestickProps,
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
      .attr('data-effect-candlestick', props.id)
      .onMount(
        MountCandlestick({ configuration: props }).pipe(
          Mount.map((index) => Message.Focused({ index })),
        ),
      )
      .children(
        CandlestickFallback(h, { key: 'fallback', props }),
        plotTooltip(
          h,
          props.id,
          row?.date,
          row === undefined
            ? []
            : [
                { label: 'Open', value: row.open },
                { label: 'High', value: row.high },
                { label: 'Low', value: row.low },
                { label: 'Close', value: row.close },
              ],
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
                ['Date', 'Open', 'High', 'Low', 'Close'].map((label) =>
                  h.th.attr('scope', 'col').children(label),
                ),
              ),
            ),
            h.tbody.children(
              props.data.map((point, index) =>
                h.tr.key(String(index)).children(
                  h.th
                    .attr('scope', 'row')
                    .children(DateTime.formatIsoDate(DateTime.makeUnsafe(point.date))),
                  [point.open, point.high, point.low, point.close].map((value) =>
                    h.td.children(String(value)),
                  ),
                ),
              ),
            ),
          ),
      )
  },
})
export { CandlePoint, CandlestickProps } from './candlestick-props'
