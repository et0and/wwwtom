import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { SunburstChartProps, SunburstSnapshot } from './sunburst-props'
import {
  mountSunburst,
  sunburstSnapshot,
  sunburstGeometry,
  SUNBURST_DESCRIPTION,
} from './sunburst-engine.js'
export const SunburstEvents = UiSchema.TaggedEnum({
  FocusChanged: { id: Schema.String },
  HoverChanged: { index: Schema.NullOr(Schema.Int) },
})
const Message = UiSchema.TaggedEnum({
  Observed: { snapshot: SunburstSnapshot },
  FocusRequested: { id: Schema.String },
})
const MountSunburst = Mount.makeStream(
  'Bklit.Sunburst',
  {
    args: {
      configuration: SunburstChartProps,
      actionFocus: Schema.NullOr(Schema.String),
      actionRevision: Schema.Int,
    },
  },
  (node: HTMLElement, initial, changes) =>
    Stream.callback<{ readonly snapshot: SunburstSnapshot }>((queue) =>
      Effect.gen(function* () {
        let revision = initial.actionRevision
        const resource = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const surface = node.ownerDocument.createElement('div')
            surface.dataset.sunburstSurface = ''
            const fallback = node.querySelector<HTMLElement>('[data-sunburst-fallback]')
            node.insertBefore(surface, fallback?.nextSibling ?? null)
            try {
              const chart = mountSunburst(surface, initial.configuration, (snapshot) =>
                Queue.offerUnsafe(queue, { snapshot }),
              )
              if (fallback) fallback.hidden = true
              return { surface, fallback, chart }
            } catch (error) {
              surface.remove()
              throw error
            }
          }),
          ({ surface, fallback, chart }) =>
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
          Stream.runForEach(changes, ({ configuration, actionFocus, actionRevision }) =>
            Effect.sync(() => {
              resource.chart.update(configuration)
              if (actionRevision !== revision && actionFocus !== null)
                resource.chart.focus(actionFocus)
              revision = actionRevision
            }),
          ),
        )
      }),
    ),
)
export const SunburstChart = Html.component({
  name: 'Bklit.SunburstChart',
  props: SunburstChartProps,
  model: Schema.Struct({
    snapshot: SunburstSnapshot,
    actionFocus: Schema.NullOr(Schema.String),
    actionRevision: Schema.Int,
  }),
  message: Message,
  events: SunburstEvents,
  restore: false,
}).make({
  init: ($) => ({ snapshot: sunburstSnapshot($.props), actionFocus: null, actionRevision: 0 }),
  update: {
    Observed: ($, { snapshot }) => {
      const step = $.evolve({ snapshot: () => snapshot })
      return step.emit(
        ...(snapshot.requestedFocus === undefined
          ? []
          : [SunburstEvents.FocusChanged({ id: snapshot.requestedFocus })]),
        ...(snapshot.requestedHover === undefined
          ? []
          : [SunburstEvents.HoverChanged({ index: snapshot.requestedHover })]),
      )
    },
    FocusRequested: ($, { id }) =>
      $.evolve({ actionFocus: () => id, actionRevision: (value) => value + 1 }),
  },
  view: (h, model) => {
    const geometry = sunburstGeometry(h.props)
    const snapshot = sunburstSnapshot(h.props, model.snapshot.focusId, model.snapshot.hoveredIndex)
    return h.div
      .key(h.props.id)
      .attr('data-effect-sunburst', h.props.id)
      .onMount(
        MountSunburst({
          configuration: h.props,
          actionFocus: model.actionFocus,
          actionRevision: model.actionRevision,
        }).pipe(Mount.map(Message.Observed)),
      )
      .style({ maxWidth: '100%', width: `${geometry.size}px` })
      .children(
        h.props.breadcrumb === false
          ? []
          : h.nav
              .class('bk-sb-crumbs')
              .attr('aria-label', 'Drill-down path')
              .children(
                snapshot.trail.map((item, index) =>
                  h.button
                    .key(item.id)
                    .attr('type', 'button')
                    .attr(
                      'aria-current',
                      index === snapshot.trail.length - 1 ? 'location' : undefined,
                    )
                    .on('click', Message.FocusRequested({ id: item.id }))
                    .children(item.name),
                ),
              ),
        h.div
          .attr('data-sunburst-fallback', '')
          .style({ aspectRatio: '1 / 1' })
          .children(
            h.svg
              .attrs({
                viewBox: `0 0 ${geometry.size} ${geometry.size}`,
                width: '100%',
                height: '100%',
                role: 'img',
                'aria-label': h.props.ariaLabel ?? `Sunburst chart of ${h.props.data.name}`,
                'aria-description': SUNBURST_DESCRIPTION,
              })
              .children(
                h.g
                  .attr('transform', `translate(${geometry.size / 2} ${geometry.size / 2})`)
                  .children(
                    geometry.paths.map((path) =>
                      h.path.key(path.id).attrs({
                        d: path.d,
                        fill: path.fill,
                        stroke: 'var(--chart-background)',
                        'stroke-width': '1',
                      }),
                    ),
                  ),
              ),
          ),
        h.props.hint === false
          ? []
          : h.div
              .class('bk-sb-hint')
              .attr('aria-live', 'polite')
              .style({ minHeight: '20px' })
              .children(snapshot.hint),
      )
  },
})
export { SunburstChartProps, SunburstNode, SunburstSegment, SunburstLabels } from './sunburst-props'

export { buildSunburstArcs as buildArcs } from './sunburst-engine.js'
export { SunburstEnterTransition } from './sunburst-props'
export type { SunburstArc, SunburstFocus } from './sunburst-engine.js'
