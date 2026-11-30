import { Component, Mount } from '@effect/ui'
import type { Html } from '@effect/ui/html'
import { Effect, Schema, Stream } from 'effect'

export const SeriesPointMarkerProps = Schema.Struct({
  dataKey: Schema.String,
  index: Schema.Number,
  cx: Schema.Number,
  cy: Schema.Number,
  revealDelay: Schema.Number,
  revealEpoch: Schema.Number,
  enterDuration: Schema.Number,
  fill: Schema.optionalKey(Schema.String),
  stroke: Schema.optionalKey(Schema.String),
  strokeWidth: Schema.optionalKey(Schema.Number),
  ringGap: Schema.optionalKey(Schema.Number),
  outlineWidth: Schema.optionalKey(Schema.Number),
  outlineColor: Schema.optionalKey(Schema.String),
  radius: Schema.optionalKey(Schema.Number),
  enterBlur: Schema.optionalKey(Schema.Number),
  fadeOnHover: Schema.optionalKey(Schema.Boolean),
  inactiveOpacity: Schema.optionalKey(Schema.Number),
  inactiveBlur: Schema.optionalKey(Schema.Number),
  showActiveHighlight: Schema.optionalKey(Schema.Boolean),
})

export type SeriesPointMarkerProps = typeof SeriesPointMarkerProps.Type

const entranceAttribute = 'data-bkm-series-point-enter'
// Entrance dependencies use Object.is: signed zero restarts, repeated NaN does not.
const Dependency = Schema.Number.pipe(Schema.overrideToEquivalence(() => Object.is))
const EntranceArgs = Schema.Struct({
  dataKey: Schema.String,
  index: Dependency,
  revealEpoch: Dependency,
  revealDelay: Dependency,
  enterDuration: Dependency,
  enterBlur: Dependency,
})
const sameEntrance = Schema.toEquivalence(EntranceArgs)
const Entrance = Mount.make(
  'Bklit.SeriesPointMarkerEntrance',
  { args: EntranceArgs },
  (element: Element, initial, changes) =>
    Effect.gen(function* () {
      const owner = yield* Effect.acquireRelease(
        Effect.sync(() => {
          let animation: Animation | undefined
          const reconcile = (next: typeof EntranceArgs.Type) => {
            animation?.cancel()
            animation = element.animate(
              [
                { opacity: 0, filter: `blur(${next.enterBlur}px)` },
                { opacity: 1, filter: 'blur(0px)' },
              ],
              {
                delay: next.revealDelay * 1000,
                duration: next.enterDuration * 1000,
                easing: 'cubic-bezier(0.85, 0, 0.15, 1)',
                fill: 'backwards',
              },
            )
          }
          reconcile(initial)
          return { update: reconcile, destroy: () => animation?.cancel() }
        }),
        (host) => Effect.sync(host.destroy),
      )
      let accepted = initial
      yield* Effect.forkScoped(
        Stream.runForEach(changes, (configuration) =>
          Effect.sync(() => {
            if (sameEntrance(accepted, configuration)) return
            owner.update(configuration)
            accepted = configuration
          }),
        ),
      )
    }).pipe(Effect.as(Component.noop)),
)

/** Native SVG child. Parent owns configuration; a stable view key retains the exact entrance Animation. */
export function SeriesPointMarker<M>(h: Html.H<M>, props: SeriesPointMarkerProps) {
  const {
    cx,
    cy,
    fill,
    stroke,
    strokeWidth = 2,
    ringGap = 2,
    outlineWidth = 0,
    outlineColor,
    radius = 5,
  } = props
  const resolvedStroke = stroke ?? fill ?? 'currentColor'
  const ringOuter = strokeWidth > 0 ? radius + ringGap + strokeWidth : radius
  return h.g.attr('transform', `translate(${cx}, ${cy})`).children(
    h.g
      .attr(entranceAttribute, '')
      .onMount(
        Entrance({
          dataKey: props.dataKey,
          index: props.index,
          revealEpoch: props.revealEpoch,
          revealDelay: props.revealDelay,
          enterDuration: props.enterDuration,
          enterBlur: props.enterBlur ?? 2,
        }),
      )
      .children(
        outlineWidth > 0 &&
          h.circle.attrs({
            cx: '0',
            cy: '0',
            fill: 'none',
            r: String(ringOuter + outlineWidth / 2),
            stroke: outlineColor ?? resolvedStroke,
            'stroke-width': String(outlineWidth),
          }),
        h.circle.attrs({ cx: '0', cy: '0', fill, r: String(radius) }),
        strokeWidth > 0 &&
          h.circle.attrs({
            cx: '0',
            cy: '0',
            fill: 'none',
            r: String(radius + ringGap + strokeWidth / 2),
            stroke: resolvedStroke,
            'stroke-width': String(strokeWidth),
          }),
      ),
  )
}
