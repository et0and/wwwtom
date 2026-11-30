/* @license Derived from Bklit UI 76299da. MIT. See NOTICE. */
import { GLOW_BLUR, GLOW_OPACITY, GLOW_WIDTH_SCALE } from './particle-line-presets'
import { particlePalette, type ParticleLineSeries } from './particle-line-props'
import type { HoverFrame, RenderSettings } from './particle-line-webgl'

const SVG = 'http://www.w3.org/2000/svg'
export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

export function svgElement<K extends keyof SVGElementTagNameMap>(
  document: Document,
  tag: K,
  attrs: Readonly<Record<string, string | number>> = {},
) {
  const element = document.createElementNS(SVG, tag)
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value))
  return element
}

export interface SeriesGeometry {
  readonly paths: readonly SVGPathElement[]
  readonly transform: string
  readonly d: string
}

export function createLineSvg(
  svg: SVGSVGElement,
  geometry: SeriesGeometry,
  settings: RenderSettings,
  series: ParticleLineSeries,
  id: string,
  xStart: number,
  xEnd: number,
) {
  const document = svg.ownerDocument
  const defs = svgElement(document, 'defs')
  const gradientId = `${id}-color`
  const gradient = svgElement(document, 'linearGradient', {
    id: gradientId,
    x1: xStart,
    x2: xEnd,
    y1: 0,
    y2: 0,
    gradientUnits: 'userSpaceOnUse',
  })
  gradient.append(
    ...particlePalette(series).map((color, index) =>
      svgElement(document, 'stop', { offset: index / 3, 'stop-color': color }),
    ),
  )
  const glowId = `${id}-glow`
  const filter = svgElement(document, 'filter', {
    id: glowId,
    x: '-100%',
    y: '-200%',
    width: '300%',
    height: '500%',
    'color-interpolation-filters': 'sRGB',
  })
  filter.append(svgElement(document, 'feGaussianBlur', { stdDeviation: GLOW_BLUR }))
  const fadeId = `${id}-dim`
  const fade = svgElement(document, 'linearGradient', {
    id: fadeId,
    x1: xStart,
    x2: xEnd,
    y1: 0,
    y2: 0,
    gradientUnits: 'userSpaceOnUse',
  })
  const stops = [0, 1, 2, 3].map((index) =>
    svgElement(document, 'stop', { offset: index / 3, 'stop-color': 'white' }),
  )
  fade.append(...stops)
  const maskId = `${id}-mask`
  const mask = svgElement(document, 'mask', {
    id: maskId,
    'mask-type': 'alpha',
    maskUnits: 'userSpaceOnUse',
  })
  mask.append(
    svgElement(document, 'rect', {
      x: xStart - 60,
      y: -10000,
      height: 20000,
      width: xEnd - xStart + 120,
      fill: `url(#${fadeId})`,
    }),
  )
  defs.append(gradient, filter, fade, mask)
  const presentation = svgElement(document, 'g', {
    transform: geometry.transform || 'translate(0 0)',
  })
  const pathAttrs = {
    d: geometry.d,
    fill: 'none',
    stroke: `url(#${gradientId})`,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  }
  const glow = svgElement(document, 'path', {
    ...pathAttrs,
    filter: `url(#${glowId})`,
    'stroke-width': settings.strokeWidth * GLOW_WIDTH_SCALE,
    opacity: GLOW_OPACITY,
    'data-particle-glow': '',
  })
  const path = svgElement(document, 'path', {
    ...pathAttrs,
    'stroke-width': settings.strokeWidth,
    mask: `url(#${maskId})`,
    'data-particle-stroke': series.dataKey,
  })
  presentation.append(glow, path)
  svg.append(defs, presentation)
  return {
    path,
    setHidden: (hidden: boolean) => {
      presentation.style.visibility = hidden ? 'hidden' : ''
    },
    paintHover({ amount, start, end, fade, dim }: HoverFrame) {
      glow.setAttribute('opacity', String((1 - amount) * GLOW_OPACITY))
      const offsets = [start, start + fade, end - fade, end]
      const opacity = [1 - (1 - dim) * amount, 1, 1, 1 - (1 - dim) * amount]
      for (const [index, stop] of stops.entries()) {
        stop.setAttribute(
          'offset',
          String(clamp(((offsets[index] ?? 0) - xStart) / (xEnd - xStart), 0, 1)),
        )
        stop.setAttribute('stop-opacity', String(opacity[index] ?? 1))
      }
    },
  }
}
