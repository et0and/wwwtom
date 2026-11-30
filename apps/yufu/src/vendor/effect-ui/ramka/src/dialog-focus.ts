/* @license Ramka Effect UI port. MIT. Copyright (c) 2026 Artur Bień. */
const tabOrder = (element: HTMLElement) => element.tabIndex || Number.MAX_SAFE_INTEGER

export function wrapDialogTab(dialog: HTMLElement, event: KeyboardEvent) {
  const stops = Array.from(
    dialog.querySelectorAll<HTMLElement>(
      'button,input,select,textarea,a[href],summary,iframe,[tabindex],[contenteditable="true"]',
    ),
  )
    .filter(
      (node) =>
        node.tabIndex >= 0 &&
        !node.matches(':disabled') &&
        !node.closest('[inert],[hidden]') &&
        node.getClientRects().length > 0 &&
        dialog.ownerDocument.defaultView?.getComputedStyle(node).visibility === 'visible',
    )
    .sort((left, right) => tabOrder(left) - tabOrder(right))
  const first = stops[0]
  const last = stops.at(-1)
  const focused = dialog.ownerDocument.activeElement
  const boundary = event.shiftKey ? first : last
  if (first && focused !== dialog && focused !== boundary) return

  event.preventDefault()
  const next = (event.shiftKey ? last : first) ?? dialog
  next.focus({ preventScroll: true })
}
