import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { barSkeletonRects, reducedMotionChanges } from './legend-engine.js'

export { initialBarLoadingSkeletonPreference } from './legend-engine.js'

export const BarLoadingSkeletonProps = Schema.Struct({
  id: Schema.String,
  innerWidth: Schema.Number,
  innerHeight: Schema.Number,
  barCount: Schema.optionalKey(Schema.Number),
  fill: Schema.optionalKey(Schema.String),
  fillOpacity: Schema.optionalKey(Schema.Number),
  backgroundOpacity: Schema.optionalKey(Schema.Number),
  baseline: Schema.optionalKey(Schema.Literals(['bottom', 'center'])),
  barFraction: Schema.optionalKey(Schema.Number),
  durationSeconds: Schema.optionalKey(Schema.Number),
  initialReducedMotion: Schema.optionalKey(Schema.Boolean),
})
export type BarLoadingSkeletonProps = typeof BarLoadingSkeletonProps.Type

const Message = UiSchema.TaggedEnum({ Preference: { reducedMotion: Schema.Boolean }, Cycle: {} })
const Preference = Mount.makeStream(
  'Bklit.BarSkeletonPreference',
  { args: {} },
  () => reducedMotionChanges,
)

const SweepCycle = Mount.makeStream('Bklit.BarSkeletonSweep', { args: {} }, (element: Element) =>
  Stream.callback<void>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const observed = () => {
          Queue.offerUnsafe(queue, undefined)
        }
        element.addEventListener('animationiteration', observed)
        return () => element.removeEventListener('animationiteration', observed)
      }),
      (release) => Effect.sync(release),
    ),
  ),
)

/** Native SVG component; the owner alone advances the deterministic seed on a physical sweep iteration. */
export const BarLoadingSkeleton = Html.component({
  name: 'Bklit.BarLoadingSkeleton',
  props: BarLoadingSkeletonProps,
  model: Schema.Struct({ tick: Schema.Number, reducedMotion: Schema.Boolean }),
  message: Message,
}).make({
  init: ({ props }) => ({ tick: 0, reducedMotion: props.initialReducedMotion ?? false }),
  update: {
    Preference: ($, { reducedMotion }) => $.evolve({ reducedMotion }),
    Cycle: ($) => $.evolve({ tick: (tick) => tick + 1 }),
  },
  view: (h, model) => {
    const props = h.props
    const rects = barSkeletonRects(props, model.tick)
    const id = `bar-sweep-${props.id}`
    const bars =
      rects?.map(({ key, width, height, x, y }) =>
        h.rect.key(key).attrs({
          fill: props.fill ?? 'var(--bkm-foreground)',
          'fill-opacity': String(props.fillOpacity ?? 0.45),
          width: String(width),
          height: String(height),
          x: String(x),
          y: String(y),
          rx: '2',
        }),
      ) ?? []
    return h.g
      .attr('id', props.id)
      .onMount(
        Preference().pipe(Mount.map((reducedMotion) => Message.Preference({ reducedMotion }))),
      )
      .children(
        rects === null
          ? []
          : model.reducedMotion
            ? h.g.children(bars)
            : [
                h.defs.children(
                  h.linearGradient
                    .attrs({ id: `${id}-grad`, x1: '0', x2: '1', y1: '0', y2: '0' })
                    .children(
                      Array.from({ length: 17 }, (_, index) => {
                        const t = index / 16
                        return h.stop.key(`${(t * 100).toFixed(0)}%`).attrs({
                          offset: `${(t * 100).toFixed(0)}%`,
                          'stop-color': 'white',
                          'stop-opacity': String(
                            Number((0.05 + Math.sin(t * Math.PI) ** 2 * 0.85).toFixed(3)),
                          ),
                        })
                      }),
                    ),
                  h.mask.attrs({ id: `${id}-mask`, maskUnits: 'userSpaceOnUse' }).children(
                    (props.backgroundOpacity ?? 0) > 0 &&
                      h.rect.attrs({
                        width: String(props.innerWidth),
                        height: String(props.innerHeight),
                        fill: 'white',
                        'fill-opacity': String(props.backgroundOpacity),
                      }),
                    h.g
                      .attr(
                        'transform',
                        `rotate(25 ${props.innerWidth / 2} ${props.innerHeight / 2})`,
                      )
                      .children(
                        h.rect
                          .attrs({
                            fill: `url(#${id}-grad)`,
                            height: String(props.innerHeight * 3),
                            width: String(props.innerWidth),
                            x: '0',
                            y: String(-props.innerHeight),
                            class:
                              '[animation:bkm-sweep-travel_var(--bkm-sweep-duration)_linear_infinite]',
                            style: `--bkm-sweep-w:${props.innerWidth}px;--bkm-sweep-duration:${props.durationSeconds ?? 2}s`,
                          })
                          .onMount(SweepCycle().pipe(Mount.map(() => Message.Cycle()))),
                      ),
                  ),
                ),
                h.g.attr('mask', `url(#${id}-mask)`).children(bars),
              ],
      )
  },
})
