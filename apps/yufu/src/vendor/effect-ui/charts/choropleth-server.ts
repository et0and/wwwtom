import type { View } from '@effect/ui'
import type { Html } from '@effect/ui/html'
import type { ChoroplethSvgResource } from './choropleth-props'
/** The same source SVG pattern id scoping, represented as native hydration nodes. */
export const choroplethResource: <M>(
  h: Html.H<M>,
  resource: ChoroplethSvgResource,
  prefix: string,
) => View.Content<M> = (h, resource, prefix) => {
  const attributes = Object.fromEntries(
    Object.entries(resource.attributes).map(([key, value]) => [
      key,
      key === 'id' ? `${prefix}${value}` : String(value),
    ]),
  )
  return h[resource.tag]
    .attrs(attributes)
    .children(
      (resource.children ?? []).map((child) =>
        typeof child === 'string' ? child : choroplethResource(h, child, prefix),
      ),
    )
}
