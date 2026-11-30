// @ts-nocheck -- vendored source; local strictness is not ours to change.
/* @license Ramka Effect UI port. MIT. Copyright (c) 2026 Artur Bień. */
import { createMorph } from './morph.js'
import { attachBrowserGuards } from './browser-guards.js'
import { wrapDialogTab } from './dialog-focus.js'
import { createLiveMotion } from './maximize-live-motion.js'
import type { MorphOptions } from './morph.js'

export interface MaximizeState {
  readonly open: boolean
  readonly generation: number
  readonly motion?: 'snapshot' | 'live-content'
  readonly viewTransition?: MorphOptions['viewTransition']
}
export type MaximizeFact =
  | { readonly _tag: 'Dismissed' }
  | { readonly _tag: 'LayoutCommitted'; readonly generation: number; readonly open: boolean }
  | { readonly _tag: 'Settled'; readonly generation: number; readonly open: boolean }
  | { readonly _tag: 'HostFailed'; readonly generation: number; readonly detail: string }

/** Physical resource only: accepted visibility belongs to the native component. */
export function attachMaximize(root: HTMLElement, emit: (fact: MaximizeFact) => void) {
  const doc = root.ownerDocument
  const view = doc.defaultView
  const dialog = root.querySelector('dialog[data-ramka-maximize-content]')
  const stage = root.querySelector('[data-ramka-maximize-stage]')
  if (!(dialog instanceof HTMLDialogElement) || !(stage instanceof HTMLElement))
    throw new Error('Ramka Maximize requires content(dialog) and stage parts inside root')
  const nativeLightDismiss = Reflect.has(dialog, 'closedBy')
  const morph = createMorph(doc)
  const live = createLiveMotion(root, dialog, stage)
  let disposed = false
  let generation = -1
  let controller: AbortController | undefined
  let opener: HTMLElement | null = null
  let guards: ReturnType<typeof attachBrowserGuards> | undefined
  let liveSession = false
  const focusTrigger = (event: MouseEvent) => {
    const target = event.target
    if (event.defaultPrevented || !(target instanceof Element) || !root.contains(target)) return
    const trigger = target.closest<HTMLButtonElement>('button[data-ramka-maximize-trigger]')
    if (trigger?.closest('[data-ramka-maximize]') !== root || trigger === doc.activeElement) return
    trigger.focus({ preventScroll: true })
  }
  const cancel = (event: Event) => {
    event.preventDefault()
    emit({ _tag: 'Dismissed' })
  }
  const backdropClicked = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.target !== dialog || !dialog.open)
      return
    const bounds = dialog.getBoundingClientRect()
    if (
      event.clientX < bounds.left ||
      event.clientX >= bounds.right ||
      event.clientY < bounds.top ||
      event.clientY >= bounds.bottom
    )
      emit({ _tag: 'Dismissed' })
  }
  const keydown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || event.defaultPrevented || !dialog.matches(':modal')) return
    const target = event.target
    if (target instanceof Element && target.closest('dialog:modal') === dialog)
      wrapDialogTab(dialog, event)
  }
  const showInline = () => {
    if (dialog.open) dialog.close()
    dialog.removeAttribute('data-expanded')
    dialog.removeAttribute('aria-modal')
    dialog.setAttribute('role', 'group')
    live.clear()
  }
  const unlock = () => {
    guards?.dispose()
    guards = undefined
  }
  const restoreFocus = () => {
    if (opener?.isConnected) opener.focus({ preventScroll: true })
  }
  const closed = () => {
    if (dialog.open || !dialog.hasAttribute('data-expanded')) return
    controller?.abort()
    showInline()
    unlock()
    restoreFocus()
    emit({ _tag: 'Dismissed' })
  }
  // WebKit can skip button focus. Run before Effect UI dispatches the click on document capture.
  view?.addEventListener('click', focusTrigger, true)
  dialog.addEventListener('cancel', cancel)
  dialog.addEventListener('close', closed)
  if (!nativeLightDismiss) dialog.addEventListener('click', backdropClicked)
  dialog.addEventListener('keydown', keydown)
  return {
    reconcile(state: MaximizeState) {
      if (disposed || generation === state.generation) return
      generation = state.generation
      if (liveSession) live.interrupt()
      controller?.abort()
      if (!state.open && !dialog.open) {
        const expanded = dialog.hasAttribute('data-expanded')
        if (expanded) showInline()
        else live.clear()
        unlock()
        if (expanded) restoreFocus()
        emit({ _tag: 'Settled', generation: state.generation, open: false })
        return
      }
      const active = new AbortController()
      controller = active
      if (state.open && !dialog.open) {
        liveSession = state.motion === 'live-content'
        const activeElement = doc.activeElement
        opener =
          activeElement instanceof HTMLElement && activeElement !== doc.body
            ? activeElement
            : root.querySelector<HTMLElement>('[data-ramka-maximize-trigger]')
      }
      const show = () => {
        if (disposed || active.signal.aborted) return
        if (state.open) {
          if (dialog.open) return
          guards ??= attachBrowserGuards(dialog)
          guards.lockScroll()
          dialog.setAttribute('role', 'dialog')
          dialog.setAttribute('aria-modal', 'true')
          dialog.setAttribute('data-expanded', '')
          const close = dialog.querySelector<HTMLElement>('[data-ramka-maximize-close]')
          dialog.showModal()
          if (close && doc.activeElement !== close) close.focus({ preventScroll: true })
        } else {
          showInline()
          unlock()
        }
      }
      const commit = () => {
        if (disposed || active.signal.aborted) return
        const layout = state.open ? 'expanded' : 'inline'
        const committed = () => stage.getAttribute('data-ramka-maximize-layout') === layout
        if (committed()) {
          show()
          return
        }
        // @effect-diagnostics-next-line newPromise:off -- The browser capture waits for the acknowledged Effect UI view.
        return new Promise<void>((resolve) => {
          const done = () => {
            observer.disconnect()
            active.signal.removeEventListener('abort', done)
            resolve()
          }
          const observer = new MutationObserver(() => {
            if (committed()) done()
          })
          observer.observe(stage, {
            attributes: true,
            attributeFilter: ['data-ramka-maximize-layout'],
          })
          active.signal.addEventListener('abort', done, { once: true })
          emit({ _tag: 'LayoutCommitted', generation: state.generation, open: state.open })
        }).then(show)
      }
      const prepareScrollLock = () => {
        if (state.open) {
          guards ??= attachBrowserGuards(dialog)
          return guards.prepareScrollLock()
        }
      }
      const reducedMotion = view?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false
      const transition = liveSession
        ? live.transition({
            open: state.open,
            signal: active.signal,
            animate: !reducedMotion && state.viewTransition !== false,
            timing: state.viewTransition,
            commit: () => {
              prepareScrollLock()
              return commit()
            },
          })
        : morph.transition({
            open: state.open,
            source: stage,
            destination: stage,
            resolveDestination: () => stage,
            media: stage,
            panel: dialog,
            commit,
            beforeCapture: prepareScrollLock,
            signal: active.signal,
            reducedMotion,
            options: { viewTransition: state.viewTransition ?? true },
          })
      void transition.then(
        () => {
          if (disposed || active.signal.aborted || generation !== state.generation) return
          if (state.open) guards?.applySelectionGuard()
          else restoreFocus()
          emit({ _tag: 'Settled', generation: state.generation, open: state.open })
        },
        (error: unknown) => {
          if (disposed || active.signal.aborted) return
          showInline()
          unlock()
          restoreFocus()
          emit({
            _tag: 'HostFailed',
            generation: state.generation,
            detail: error instanceof Error ? error.message : String(error),
          })
        },
      )
    },
    dispose() {
      disposed = true
      controller?.abort()
      morph.dispose()
      unlock()
      view?.removeEventListener('click', focusTrigger, true)
      dialog.removeEventListener('cancel', cancel)
      dialog.removeEventListener('close', closed)
      if (!nativeLightDismiss) dialog.removeEventListener('click', backdropClicked)
      dialog.removeEventListener('keydown', keydown)
      showInline()
      restoreFocus()
    },
  }
}
