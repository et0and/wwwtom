export { Band, BandStroke, Weekends, Deadline, TrendLine, GuidePattern } from './guide-props'
import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { mountTimeSeries } from './engine.js'
import { TimeSeriesProps, TimeSeriesFact, TimeSeriesSelection } from './time-series-props'
import { TimeSeriesFallback } from './time-series-server'
import { timeSeriesTooltip } from './time-series-tooltip'
export {
  ChartPoint,
  TimeSeriesProps,
  TimeSeriesDefinition,
  TimeSeriesYAxis,
  TimeSeriesUnit,
  TimeSeriesReferenceArea,
  TimeSeriesEventMarker,
  TimeSeriesEventMarkers,
  TimeSeriesTooltip,
  TimeSeriesTooltipRow,
  TimeSeriesPhase,
  TimeSeriesPattern,
  TimeSeriesProfitLoss,
  TimeSeriesProjection,
  TimeSeriesTerminalMarker,
  TimeSeriesSelection,
} from './time-series-props'
export { formatTimeSeriesValue } from './time-series-format'

export const TimeSeriesEvents = UiSchema.TaggedEnum({
  FocusChanged: { index: Schema.NullOr(Schema.Int) },
  PhaseChanged: { phase: TimeSeriesFact.fields.phase },
})
export const SegmentTimeSeriesEvents = UiSchema.TaggedEnum({
  SelectionChanged: { selection: Schema.NullOr(TimeSeriesSelection) },
})
const Message = UiSchema.TaggedEnum({ Observed: TimeSeriesFact.fields })
const MountChart = Mount.makeStream(
  'Bklit.TimeSeriesChart',
  { args: { configuration: TimeSeriesProps } },
  (node: HTMLElement, initial, changes) =>
    Stream.callback<TimeSeriesFact>((queue) =>
      Effect.gen(function* () {
        const host = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const panel = node.querySelector<HTMLElement>('[data-time-series-tooltip]')
            if (panel === null)
              throw new TypeError('TimeSeries Mount requires its committed tooltip shell')
            const surface = node.ownerDocument.createElement('div')
            surface.dataset.chartSurface = ''
            const fallback = node.querySelector<HTMLElement>('[data-chart-fallback]')
            node.append(surface)
            try {
              const chart = mountTimeSeries(surface, initial.configuration, panel, (fact) => {
                Queue.offerUnsafe(queue, fact)
              })
              if (fallback !== null) fallback.hidden = true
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
                if (fallback !== null) fallback.hidden = false
              }
            }),
        )
        yield* Effect.forkScoped(
          Stream.runForEach(changes, ({ configuration }) =>
            Effect.sync(() => host.chart.update(configuration)),
          ),
        )
      }),
    ),
)
export const TimeSeriesChart = Html.component({
  name: 'Bklit.TimeSeriesChart',
  props: TimeSeriesProps,
  model: TimeSeriesFact,
  message: Message,
  events: TimeSeriesEvents,
  restore: false,
}).make({
  init: ($) => ({ index: null, phase: $.props.status === 'loading' ? 'loading' : 'revealing' }),
  update: {
    Observed: ($, fact) => {
      const indexChanged = $.model.index !== fact.index
      const phaseChanged = $.model.phase !== fact.phase
      return $.set(fact).emit(
        ...(indexChanged ? [TimeSeriesEvents.FocusChanged({ index: fact.index })] : []),
        ...(phaseChanged ? [TimeSeriesEvents.PhaseChanged({ phase: fact.phase })] : []),
      )
    },
  },
  view: (h, model) => timeSeriesView(h, h.props, model),
})

/** Drag selection emits a separate event, leaving existing TimeSeries event handlers unchanged. */
export const SegmentTimeSeriesChart = Html.component({
  name: 'Bklit.SegmentTimeSeriesChart',
  props: TimeSeriesProps,
  model: TimeSeriesFact,
  message: Message,
  events: SegmentTimeSeriesEvents,
  restore: false,
}).make({
  init: ($) => ({ index: null, phase: $.props.status === 'loading' ? 'loading' : 'revealing' }),
  update: {
    Observed: ($, fact) => {
      const next = $.set(fact)
      const previous = $.model.selection
      const current = fact.selection
      return previous?.startIndex === current?.startIndex &&
        previous?.endIndex === current?.endIndex
        ? next
        : next.emit(SegmentTimeSeriesEvents.SelectionChanged({ selection: current ?? null }))
    },
  },
  view: (h, model) => timeSeriesView(h, { ...h.props, segmentSelection: true }, model),
})

function timeSeriesView(
  h: Html.H<typeof Message.Type>,
  props: TimeSeriesProps,
  model: TimeSeriesFact,
) {
  return h.div
    .key(props.id)
    .attr('data-effect-chart', props.id)
    .attr('data-chart-phase', model.phase)
    .attr('data-chart-configuration', JSON.stringify(props))
    .onMount(MountChart({ configuration: props }).pipe(Mount.map(Message.Observed)))
    .children(
      TimeSeriesFallback(h, { key: 'fallback', props }),
      timeSeriesTooltip(h, props, model.index, model.phase === 'ready'),
    )
}
