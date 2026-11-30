import type { View } from '@effect/ui'
import { Html } from '@effect/ui/html'
export interface GuideSvgNode {
  readonly tag: 'linearGradient' | 'stop' | 'pattern' | 'path' | 'mask' | 'rect' | 'g' | 'clipPath'
  readonly attributes: Readonly<Record<string, string | number>>
  readonly children?: ReadonlyArray<GuideSvgNode>
}
export interface GuideResources {
  readonly nodes: Array<GuideSvgNode>
  readonly css: Array<string>
}

function resourceNode<M>(h: Html.H<M>, node: GuideSvgNode): View.Content<M> {
  const attrs = Object.fromEntries(
    Object.entries(node.attributes).map(([key, value]) => [key, String(value)]),
  )
  const children = (node.children ?? []).map((child) => resourceNode(h, child))
  switch (node.tag) {
    case 'linearGradient':
      return h.linearGradient.attrs(attrs).children(children)
    case 'stop':
      return h.stop.attrs(attrs)
    case 'pattern':
      return h.pattern.attrs(attrs).children(children)
    case 'path':
      return h.path.attrs(attrs)
    case 'mask':
      return h.mask.attrs(attrs).children(children)
    case 'rect':
      return h.rect.attrs(attrs)
    case 'g':
      return h.g.attrs(attrs).children(children)
    case 'clipPath':
      return h.clipPath.attrs(attrs).children(children)
  }
}
export function guideResourceView<M>(h: Html.H<M>, resources: GuideResources) {
  return resources.nodes.length === 0
    ? []
    : [
        h.svg
          .attrs({ width: '0', height: '0', 'aria-hidden': 'true' })
          .style({ position: 'absolute' })
          .children(h.defs.children(resources.nodes.map((node) => resourceNode(h, node)))),
        h.el('style').children(resources.css.join('')),
      ]
}
