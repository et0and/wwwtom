import { Component, Mount } from '@effect/ui'
import type { View } from '@effect/ui'
import type { Html } from '@effect/ui/html'
import { Effect, Schema, Stream } from 'effect'
import { chartStyleProperties, createTooltipBoxResource } from './legend-engine.js'
import type { TooltipBoxMotionPolicy } from './legend-engine.js'
export type { TooltipBoxMotionPolicy }

export const TooltipBoxConfiguration = Schema.Struct({
  containerId: Schema.String,
  x: Schema.Finite,
  y: Schema.Finite,
  containerWidth: Schema.Finite,
  containerHeight: Schema.Finite,
  visible: Schema.Boolean,
  offset: Schema.optionalKey(Schema.Finite),
  left: Schema.optionalKey(Schema.Finite),
  top: Schema.optionalKey(Schema.Finite),
  flipped: Schema.optionalKey(Schema.Boolean),
  animate: Schema.optionalKey(Schema.Boolean),
  entrance: Schema.optionalKey(Schema.Boolean),
  springConfig: Schema.optionalKey(
    Schema.Struct({ stiffness: Schema.Finite, damping: Schema.Finite }),
  ),
})

export type TooltipBoxConfiguration = typeof TooltipBoxConfiguration.Type

export interface TooltipBoxProps<M, R = never> extends TooltipBoxConfiguration {
  readonly id: string
  readonly children?: View.Children<M, R>
  readonly className?: string
  readonly panelStyle?: Readonly<Record<string, string | number | undefined>>
  readonly backgroundColor?: string
}

/** Capabilities are construction-owned, never serialized in the component model. */
export function createTooltipBox(policy: TooltipBoxMotionPolicy = { reducedMotion: 'never' }) {
  const Portal = Mount.make(
    'Bklit.TooltipBoxPortal',
    { args: TooltipBoxConfiguration },
    (node: unknown, _first, changes) =>
      Effect.gen(function* () {
        if (!(node instanceof HTMLElement)) throw new TypeError('TooltipBox requires an HTML host')
        const element = node
        const resource = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const origin = element.ownerDocument.createComment('TooltipBox portal origin')
            element.before(origin)
            const motion = createTooltipBoxResource(element, {
              reducedMotion: policy.reducedMotion,
              ...policy.positions?.get(element.id),
            })
            return { origin, motion }
          }),
          ({ origin, motion }) =>
            Effect.sync(() => {
              try {
                motion.destroy()
              } finally {
                origin.replaceWith(element)
              }
            }),
        )
        yield* Stream.runForEach(changes, (configuration) =>
          Effect.sync(() => {
            const container = element.ownerDocument.getElementById(configuration.containerId)
            if (!container || container === element || element.contains(container))
              throw new TypeError('TooltipBox requires an existing external container')
            const changed = element.parentElement !== container
            if (changed) container.append(element)
            if (configuration.visible) resource.motion.show(configuration, changed)
            else resource.motion.hide()
          }),
        )
        return Component.noop
      }),
  )
  return function TooltipBox<M, R = never>(h: Html.H<M>, props: TooltipBoxProps<M, R>) {
    const { transformOrigin, ...declared } = props.panelStyle ?? {}
    const panel: Readonly<Record<string, string | number | undefined>> = {
      backgroundColor: props.backgroundColor,
      ...declared,
    }
    const style = Object.entries(chartStyleProperties(panel))
      .map(([name, value]) => `${name}:${value}`)
      .join(';')
    return h.div.class('contents').children(
      h
        .el('fk-bklit-tooltip-box')
        .attrs({
          id: props.id,
          hidden: props.visible ? undefined : '',
          class: `pointer-events-none absolute z-50 ts-chart-tooltip ${props.className ?? ''}`,
        })
        .onMount(Portal(props))
        .children(
          h.div
            .attrs({
              class: [
                'ts-chart-tooltip__body min-w-[140px] overflow-hidden rounded-lg text-chart-tooltip-foreground shadow-lg',
                panel.backgroundColor === undefined ||
                panel.backgroundColor === 'var(--chart-tooltip-background)'
                  ? 'bg-chart-tooltip-background'
                  : '',
                panel.backdropFilter === undefined ? 'backdrop-blur-md' : '',
              ]
                .filter(Boolean)
                .join(' '),
              style,
              'data-bkm-tooltip-opacity':
                panel.opacity === undefined ? undefined : String(panel.opacity),
              'data-bkm-tooltip-transform':
                panel.transform === undefined ? undefined : String(panel.transform),
              'data-bkm-tooltip-transform-origin':
                transformOrigin === undefined ? undefined : String(transformOrigin),
            })
            .children(props.children),
        ),
    )
  }
}

export const TooltipBox = createTooltipBox()
