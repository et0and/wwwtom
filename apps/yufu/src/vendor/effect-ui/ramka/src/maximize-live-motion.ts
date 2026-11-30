/* @license Ramka Effect UI port. MIT. Copyright (c) 2026 Artur Bień. */
import { resolveMorphBorderRadius } from './morph/geometry.js'
import { untilAbort } from './morph/readiness.js'
import { resolveViewTransitionTiming } from './morph/vt-timing.js'
import type { MorphOptions } from './morph.js'

interface LiveChange {
  readonly open: boolean
  readonly signal: AbortSignal
  readonly animate: boolean
  readonly timing: MorphOptions['viewTransition']
  readonly commit: () => void | Promise<void>
}

const px = (value: number) => `${value}px`
const frame = (rect: DOMRectReadOnly, clipPath: string): Keyframe => ({
  left: px(rect.left),
  top: px(rect.top),
  width: px(rect.width),
  height: px(rect.height),
  right: 'auto',
  bottom: 'auto',
  margin: '0px',
  minWidth: '0px',
  minHeight: '0px',
  maxWidth: 'none',
  maxHeight: 'none',
  boxSizing: 'border-box',
  clipPath,
})

export function createLiveMotion(root: HTMLElement, dialog: HTMLDialogElement, stage: HTMLElement) {
  const view = root.ownerDocument.defaultView
  let inline:
    | { bounds: DOMRectReadOnly; left: number; right: number; top: number; radius: string }
    | undefined
  let restoreFootprint: (() => void) | undefined
  let running: Animation | undefined
  let interrupted: { frame: Keyframe; backdropOpacity: string } | undefined
  const read = () => {
    const bounds = root.getBoundingClientRect()
    const stageBounds = stage.getBoundingClientRect()
    const size = view?.getComputedStyle(root).blockSize
    inline = {
      bounds: stageBounds,
      left: stageBounds.left - bounds.left,
      right: bounds.right - stageBounds.right,
      top: stageBounds.top - bounds.top,
      radius: resolveMorphBorderRadius(stage, stageBounds),
    }
    if (size === undefined || restoreFootprint) return
    const property = 'min-block-size'
    const prior = root.style.getPropertyValue(property)
    const priority = root.style.getPropertyPriority(property)
    root.style.setProperty(property, size)
    restoreFootprint = () => root.style.setProperty(property, prior, priority)
  }
  const clear = () => {
    restoreFootprint?.()
    restoreFootprint = undefined
    inline = undefined
    interrupted = undefined
  }

  return {
    interrupt() {
      if (!running || !dialog.open) return
      interrupted = {
        frame: frame(
          dialog.getBoundingClientRect(),
          view?.getComputedStyle(dialog).clipPath ?? 'none',
        ),
        backdropOpacity: view?.getComputedStyle(dialog, '::backdrop').opacity ?? '1',
      }
    },
    clear,
    // oxlint-disable-next-line landmines-style/no-comments -- Required Effect compiler directive.
    // @effect-diagnostics-next-line asyncFunction:off -- Native animation completion belongs to the acquired host and shares its AbortSignal.
    async transition({ open, signal, animate, timing, commit }: LiveChange) {
      const from = interrupted
      interrupted = undefined
      if (open) {
        if (!dialog.open) read()
        await commit()
      }
      if (signal.aborted) return
      const source = inline
      if (!animate || !source || !dialog.open || typeof dialog.animate !== 'function') {
        if (!open) await commit()
        return
      }

      const panel = dialog.getBoundingClientRect()
      const expanded = stage.getBoundingClientRect()
      const anchor = root.getBoundingClientRect()
      const target = open
        ? source.bounds
        : new DOMRect(
            anchor.left + source.left,
            anchor.top + source.top,
            Math.max(0, anchor.width - source.left - source.right),
            source.bounds.height,
          )
      const left = expanded.left - panel.left
      const top = expanded.top - panel.top
      const right = panel.right - expanded.right
      const bottom = panel.bottom - expanded.bottom
      const collapsed = frame(
        new DOMRect(
          target.left - left,
          target.top - top,
          target.width + left + right,
          target.height + top + bottom,
        ),
        `inset(${px(top)} ${px(right)} ${px(bottom)} ${px(left)} round ${source.radius})`,
      )
      const full = frame(
        panel,
        `inset(0px 0px 0px 0px round ${resolveMorphBorderRadius(dialog, panel)})`,
      )
      const { duration, cssEasing } = resolveViewTransitionTiming(timing)
      const options: KeyframeAnimationOptions = { duration, easing: cssEasing, fill: 'both' }
      const animation = dialog.animate(
        [from?.frame ?? (open ? collapsed : full), open ? full : collapsed],
        options,
      )
      running = animation
      const backdropOptions = { ...options, pseudoElement: '::backdrop' }
      const backdrop =
        typeof KeyframeEffect !== 'undefined' && 'pseudoElement' in KeyframeEffect.prototype
          ? dialog.animate(
              { opacity: [from?.backdropOpacity ?? (open ? '0' : '1'), open ? '1' : '0'] },
              backdropOptions,
            )
          : undefined
      const cancel = () => {
        animation.cancel()
        backdrop?.cancel()
      }
      const finished = animation.finished.catch((error: unknown) => {
        if (!signal.aborted) throw error
      })
      signal.addEventListener('abort', cancel, { once: true })
      try {
        await untilAbort(finished, signal)
        if (!signal.aborted && !open) await commit()
      } finally {
        signal.removeEventListener('abort', cancel)
        if (running === animation) running = undefined
        cancel()
      }
    },
  }
}
