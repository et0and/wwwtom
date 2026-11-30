type WidthListener = (width: number) => void
type WidthScope = {
  observer: ResizeObserver
  subscriptions: Map<Element, WidthListener>
}

const scopes = new WeakMap<Window, WidthScope>()

export function observeSparklineWidth(node: HTMLElement, onWidth: WidthListener) {
  const window = node.ownerDocument.defaultView
  if (window === null || typeof ResizeObserver === 'undefined') return () => {}

  let scope = scopes.get(window)
  if (scope === undefined) {
    const subscriptions = new Map<Element, WidthListener>()
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) subscriptions.get(entry.target)?.(entry.contentRect.width)
    })
    scope = { observer, subscriptions }
    scopes.set(window, scope)
  }
  const { observer, subscriptions } = scope
  subscriptions.set(node, onWidth)
  observer.observe(node)
  return () => {
    observer.unobserve(node)
    subscriptions.delete(node)
    if (subscriptions.size === 0) {
      observer.disconnect()
      scopes.delete(window)
    }
  }
}
