import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { DateTime, Effect, Queue, Stream } from 'effect'
import { mountLiveLine } from './live-line-engine.js'
import { LiveLineFact, LiveLineProps } from './live-line-props'
export { LiveLinePoint, LiveLineProps } from './live-line-props'
export const LiveLineEvents = UiSchema.TaggedEnum({ FocusChanged: LiveLineFact.fields })
const Message = UiSchema.TaggedEnum({ Observed: LiveLineFact.fields })
const MountLiveLine = Mount.makeStream(
  'Bklit.MountLiveLine',
  { args: { configuration: LiveLineProps } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<LiveLineFact>((queue) =>
      Effect.gen(function* () {
        const chart = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const fallback = node.querySelector<HTMLElement>('[data-live-line-fallback]')
            const surface = node.ownerDocument.createElement('div')
            surface.dataset.liveLineSurface = ''
            node.append(surface)
            try {
              const host = mountLiveLine(surface, args.configuration, (fact) => {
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
export const LiveLineChart = Html.component({
  name: 'Bklit.LiveLineChart',
  props: LiveLineProps,
  model: LiveLineFact,
  message: Message,
  events: LiveLineEvents,
  restore: false,
}).make({
  init: () => ({ tooltip: null, index: null }),
  update: {
    Observed: ($, fact) =>
      $.evolve({ tooltip: fact.tooltip, index: fact.index }).emit(
        LiveLineEvents.FocusChanged(fact),
      ),
  },
  view: (h, model) =>
    h.div
      .key(h.props.id)
      .attr('data-effect-live-line', h.props.id)
      .style({
        position: 'relative',
        width: h.props.width === undefined ? '100%' : `${h.props.width}px`,
        maxWidth: '100%',
      })
      .onMount(MountLiveLine({ configuration: h.props }).pipe(Mount.map(Message.Observed)))
      .children(
        h.div
          .attr('data-live-line-fallback', '')
          .attr('role', 'img')
          .attr('aria-label', h.props.ariaLabel)
          .style({ height: `${h.props.height ?? 300}px` })
          .children(h.span.children(String(h.props.value))),
        h.div
          .attr('id', `${h.props.id}-live-tooltip`)
          .attr('data-live-line-tooltip', '')
          .attr('hidden', '')
          .children(
            h.div.attr('class', 'rounded-lg border bg-background p-3 shadow-lg').children(
              model.tooltip === null
                ? ''
                : h.div.class('mb-1.5 text-xs font-medium opacity-60').children(
                    new Intl.DateTimeFormat('en-US', {
                      hour12: false,
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                      timeZone: 'UTC',
                    }).format(model.tooltip.time),
                  ),
              h.div
                .class('flex items-center gap-2 text-sm')
                .children(
                  h.props.axisLabel === undefined
                    ? false
                    : h.span.class('text-muted-foreground').children(h.props.axisLabel),
                  h.span
                    .class('ml-auto font-medium tabular-nums')
                    .children(
                      model.tooltip === null
                        ? ''
                        : (h.props.valuePrefix ?? '') +
                            model.tooltip.value.toFixed(h.props.valueDecimals ?? 2),
                    ),
                ),
            ),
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
            h.caption.children(h.props.ariaLabel),
            h.thead.children(
              h.tr.children(
                h.th.attr('scope', 'col').children('Time'),
                h.th.attr('scope', 'col').children('Value'),
              ),
            ),
            h.tbody.children(
              h.props.data.map((point, index) =>
                h.tr
                  .key(String(index))
                  .children(
                    h.th
                      .attr('scope', 'row')
                      .children(DateTime.formatIso(DateTime.makeUnsafe(point.time * 1000))),
                    h.td.children(String(point.value)),
                  ),
              ),
            ),
          ),
      ),
})
