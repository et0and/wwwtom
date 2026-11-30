import { plotStyle } from './plot-viewport'
import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { brushFrame, mountBrush } from './brush-engine.js'
import { guideResourceView } from './guide-resource-view'
import { BrushProps, BrushFact, brushExtent, brushMargins, brushRange } from './brush-props'
import { serverScene } from './server-scene'
export { BrushProps, BrushRange } from './brush-props'
export const BrushEvents = UiSchema.TaggedEnum({ SelectionObserved: BrushFact.fields })
const Message = UiSchema.TaggedEnum({
  Observed: BrushFact.fields,
  Start: { value: Schema.String },
  End: { value: Schema.String },
})
const MountBrush = Mount.makeStream(
  'Bklit.MountBrush',
  { args: { configuration: BrushProps } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<BrushFact>((queue) =>
      Effect.gen(function* () {
        const chart = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const surface = node.ownerDocument.createElement('div')
            surface.dataset.brushSurface = ''
            const fallback = node.querySelector<HTMLElement>('[data-brush-fallback]')
            node.append(surface)
            try {
              const host = mountBrush(surface, args.configuration, (fact) => {
                Queue.offerUnsafe(queue, fact)
              })
              if (fallback) fallback.hidden = true
              return { host, surface, fallback }
            } catch (error) {
              surface.remove()
              throw error
            }
          }),
          ({ host, surface, fallback }) =>
            Effect.sync(() => {
              try {
                host.destroy()
              } finally {
                surface.remove()
                if (fallback) fallback.hidden = false
              }
            }),
        )
        yield* Effect.forkScoped(
          Stream.runForEach(changes, ({ configuration }) =>
            Effect.sync(() => chart.host.update(configuration)),
          ),
        )
      }),
    ),
)
/** Parent owns selection and maps SelectionObserved into the main chart's xDomain. */
export const ChartBrush = Html.component({
  name: 'Bklit.ChartBrush',
  props: BrushProps,
  model: Schema.Void,
  message: Message,
  events: BrushEvents,
  restore: false,
}).make({
  init: () => undefined,
  update: {
    Observed: ($, fact) => $.emit(BrushEvents.SelectionObserved(fact)),
    Start: ($, { value }) => {
      const extent = brushExtent($.props),
        range = brushRange($.props)
      return $.emit(
        BrushEvents.SelectionObserved({
          range: {
            start: Math.max(extent.start, Math.min(Number(value), range.end)),
            end: range.end,
          },
          kind: 'keyboard',
        }),
      )
    },
    End: ($, { value }) => {
      const extent = brushExtent($.props),
        range = brushRange($.props)
      return $.emit(
        BrushEvents.SelectionObserved({
          range: {
            start: range.start,
            end: Math.min(extent.end, Math.max(Number(value), range.start)),
          },
          kind: 'keyboard',
        }),
      )
    },
  },
  view: (h) => {
    const props = h.props,
      extent = brushExtent(props),
      range = brushRange(props),
      span = Math.max(1, extent.end - extent.start),
      margin = brushMargins(props),
      step = Math.max(1, span / 100)
    const frame = brushFrame(props)
    const selectionPosition = (value: number) => {
      const fraction = value / span
      return `calc(${fraction * 100}% - ${fraction * (margin.left + margin.right)}px)`
    }
    return h.div
      .key(props.id)
      .attr('data-effect-brush', props.id)
      .children(
        h.div
          .style({
            position: 'relative',
            ...plotStyle(props, 90),
          })
          .onMount(MountBrush({ configuration: props }).pipe(Mount.map(Message.Observed)))
          .children(
            h.div
              .attr('data-brush-fallback', '')
              .children(
                guideResourceView(h, frame.guideResources),
                serverScene(h, frame.scene, `${props.id}-ssr`, props.ariaLabel),
              ),
            h.div
              .attr('data-brush-selection', '')
              .attr('aria-hidden', 'true')
              .style({
                position: 'absolute',
                pointerEvents: 'none',
                top: `${margin.top}px`,
                bottom: `${margin.bottom}px`,
                left: `calc(${margin.left}px + ${selectionPosition(range.start - extent.start)})`,
                width: selectionPosition(Math.max(0, range.end - range.start)),
                border: '1px solid var(--chart-brush-border, #737373)',
                borderRadius: '4px',
                background:
                  'repeating-linear-gradient(135deg, transparent, transparent 4px, color-mix(in srgb, var(--chart-1, #6366f1) 10%, transparent) 4px, color-mix(in srgb, var(--chart-1, #6366f1) 10%, transparent) 5px)',
              }),
          ),
        h.div
          .class(
            props.line === undefined
              ? 'flex gap-3'
              : 'sr-only focus-within:not-sr-only focus-within:flex focus-within:flex-wrap focus-within:gap-3',
          )
          .children(
            h.label.children(
              'Start',
              h.input
                .attr('type', 'range')
                .attr('aria-label', `${props.ariaLabel} start`)
                .attr('min', String(extent.start))
                .attr('max', String(extent.end))
                .attr('step', String(step))
                .attr('value', String(range.start))
                .on('input', ({ value }) => Message.Start({ value })),
            ),
            h.label.children(
              'End',
              h.input
                .attr('type', 'range')
                .attr('aria-label', `${props.ariaLabel} end`)
                .attr('min', String(extent.start))
                .attr('max', String(extent.end))
                .attr('step', String(step))
                .attr('value', String(range.end))
                .on('input', ({ value }) => Message.End({ value })),
            ),
          ),
      )
  },
})
