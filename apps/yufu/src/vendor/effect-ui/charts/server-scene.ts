import { Html } from '@effect/ui/html'
import type { View } from '@effect/ui'
import type { ChartGradient, ChartScene, SceneNode } from '@tanstack/charts'
import { Hash } from 'effect'

const number = (value: number) => String(Math.round(value * 100) / 100)
const percent = (value: number) => `${number(Math.max(0, Math.min(1, value)) * 100)}%`
const scopedId = (prefix: string, id: string) => {
  const safe = prefix.replaceAll(/[^a-zA-Z0-9_-]/gu, '')
  return safe === '' ? id : `${safe}-${id}`
}
const points = (ring: ReadonlyArray<readonly [number, number]>, close: boolean) =>
  `${ring.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${number(x)},${number(y)}`).join('')}${close ? 'Z' : ''}`

function gradientView<M>(h: Html.H<M>, gradient: ChartGradient, uid: string) {
  let minimumOffset = 0
  const stops = gradient.stops.map((stop, index) => {
    const offset = Math.max(minimumOffset, stop.offset)
    minimumOffset = offset
    return h.stop.attrs({
      'data-ts-key': `gradient:${gradient.id}:stop:${index}`,
      offset: percent(offset),
      'stop-color': stop.color,
      ...(stop.opacity === undefined ? {} : { 'stop-opacity': number(stop.opacity) }),
    })
  })
  const attributes = { 'data-ts-key': `gradient:${gradient.id}`, id: scopedId(uid, gradient.id) }
  return gradient.type === 'radial'
    ? h.radialGradient
        .attrs({
          ...attributes,
          cx: percent(gradient.cx ?? 0.5),
          cy: percent(gradient.cy ?? 0.5),
          r: percent(gradient.r ?? 0.5),
          fx: percent(gradient.fx ?? gradient.cx ?? 0.5),
          fy: percent(gradient.fy ?? gradient.cy ?? 0.5),
        })
        .children(stops)
    : h.linearGradient
        .attrs({
          ...attributes,
          x1: percent(gradient.x1 ?? 0),
          y1: percent(gradient.y1 ?? 1),
          x2: percent(gradient.x2 ?? 0),
          y2: percent(gradient.y2 ?? 0),
        })
        .children(stops)
}

const sceneNode: <M>(
  h: Html.H<M>,
  node: SceneNode,
  uid: string,
  gradients: ReadonlySet<string>,
) => View.Content<M> = (h, node, uid, gradients) => {
  const paint = (value: string | undefined) => {
    if (value === undefined) return undefined
    const id = /^url\(#(?<id>[^)]+)\)$/u.exec(value)?.groups?.id
    return id !== undefined && gradients.has(id) ? `url(#${scopedId(uid, id)})` : value
  }
  const style = node.style
  const attributes = {
    'data-ts-key': node.key,
    ...(node.className === undefined ? {} : { class: node.className }),
    ...(node.ariaHidden === undefined ? {} : { 'aria-hidden': String(node.ariaHidden) }),
    ...(style?.fill === undefined ? {} : { fill: paint(style.fill) }),
    ...(style?.stroke === undefined ? {} : { stroke: paint(style.stroke) }),
    ...(style?.fillOpacity === undefined ? {} : { 'fill-opacity': number(style.fillOpacity) }),
    ...(style?.strokeOpacity === undefined
      ? {}
      : { 'stroke-opacity': number(style.strokeOpacity) }),
    ...(style?.strokeWidth === undefined ? {} : { 'stroke-width': number(style.strokeWidth) }),
    ...(style?.opacity === undefined ? {} : { opacity: number(style.opacity) }),
    ...(style?.lineCap === undefined ? {} : { 'stroke-linecap': style.lineCap }),
    ...(style?.lineJoin === undefined ? {} : { 'stroke-linejoin': style.lineJoin }),
    ...(style?.strokeDasharray === undefined ? {} : { 'stroke-dasharray': style.strokeDasharray }),
  }
  switch (node.kind) {
    case 'group': {
      const clipId = `${uid}-clip-${Hash.string(node.key).toString(36)}`
      return h.g
        .attrs({
          ...attributes,
          ...(node.translateX === undefined && node.translateY === undefined
            ? {}
            : {
                transform: `translate(${number(node.translateX ?? 0)} ${number(node.translateY ?? 0)})`,
              }),
          ...(node.clip === undefined ? {} : { 'clip-path': `url(#${clipId})` }),
        })
        .children(
          node.clip === undefined
            ? []
            : h.defs.children(
                h.clipPath.attr('id', clipId).children(
                  h.rect.attrs({
                    x: number(node.clip.x),
                    y: number(node.clip.y),
                    width: number(node.clip.width),
                    height: number(node.clip.height),
                  }),
                ),
              ),
          node.children.map((child) => sceneNode(h, child, uid, gradients)),
        )
    }
    case 'area':
    case 'polyline': {
      const polygonPath =
        node.kind === 'area' && node.polygons !== undefined
          ? node.polygons
              .flat()
              .filter((ring) => ring.length > 0)
              .map((ring) => points(ring, true))
              .join('')
          : undefined
      return h.path.attrs({
        ...attributes,
        d: polygonPath ?? node.path ?? points(node.points, node.kind === 'area'),
        'vector-effect': 'non-scaling-stroke',
        ...(polygonPath === undefined ? {} : { 'fill-rule': 'evenodd' }),
      })
    }
    case 'rect':
      return h.rect.attrs({
        ...attributes,
        x: number(node.x),
        y: number(node.y),
        width: number(node.width),
        height: number(node.height),
        ...(node.radius === undefined ? {} : { rx: number(node.radius) }),
      })
    case 'rule':
      return h.line.attrs({
        ...attributes,
        x1: number(node.x1),
        y1: number(node.y1),
        x2: number(node.x2),
        y2: number(node.y2),
      })
    case 'dot':
      return h.circle.attrs({
        ...attributes,
        cx: number(node.x),
        cy: number(node.y),
        r: number(node.radius),
      })
    case 'label':
      return h.svgText
        .attrs({
          ...attributes,
          x: number(node.x),
          y: number(node.y),
          'font-family': 'inherit',
          ...(node.anchor === undefined ? {} : { 'text-anchor': node.anchor }),
          ...(node.baseline === undefined ? {} : { 'dominant-baseline': node.baseline }),
          ...(node.fontSize === undefined ? {} : { 'font-size': number(node.fontSize) }),
          ...(node.fontWeight === undefined ? {} : { 'font-weight': number(node.fontWeight) }),
          ...(node.rotate === undefined
            ? {}
            : { transform: `rotate(${number(node.rotate)} ${number(node.x)} ${number(node.y)})` }),
        })
        .children(node.text)
  }
}

/** Checked Bklit geometry and scoped gradients expressed as native hydration nodes. */
export function serverScene<M>(h: Html.H<M>, scene: ChartScene, uid: string, ariaLabel: string) {
  const gradients = new Set(scene.gradients.map((gradient) => gradient.id))
  return h.svg
    .attrs({
      class: 'ts-chart block overflow-visible',
      width: '100%',
      height: '100%',
      viewBox: `0 0 ${number(scene.width)} ${number(scene.height)}`,
      role: 'img',
      tabindex: '0',
      'aria-roledescription': 'chart',
      'aria-label': ariaLabel,
    })
    .children(
      h.defs
        .attr('data-ts-key', 'gradients')
        .children(scene.gradients.map((gradient) => gradientView(h, gradient, uid))),
      scene.nodes.map((node) => sceneNode(h, node, uid, gradients)),
    )
}
