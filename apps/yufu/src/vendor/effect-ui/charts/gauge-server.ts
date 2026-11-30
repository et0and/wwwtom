import type { View } from '@effect/ui'
import type { Html } from '@effect/ui/html'
import { createChartRuntime } from '@tanstack/charts/runtime'
import { resolveChartAdapterLayout } from '@tanstack/charts/adapter'
import type { SceneNode } from '@tanstack/charts'
import { formatToData } from 'number-flow/lite'
import {
  gaugeOptions,
  gaugeLayout,
  gaugeLabelClasses,
  toNotchEnter,
  buildEnterCss,
  gaugeEntranceKey,
  notchEntranceClass,
  notchEntranceStyle,
  clampStagger,
} from './gauge-engine.js'
import type { NotchEnter } from './gauge-engine.js'
import { defaultGaugeStatFormat } from './gauge-props'
import type { GaugeProps } from './gauge-props'

const number = (value: number) => String(Math.round(value * 100) / 100)

const notch: <M>(
  h: Html.H<M>,
  node: SceneNode,
  enter: NotchEnter | undefined,
  index?: number,
  active?: boolean,
) => View.Content<M> = (h, node, enter, index = 0, active = false) => {
  const style = node.style
  const attrs = {
    'data-ts-key': node.key,
    class: [
      node.className ?? '',
      ...(enter !== undefined && (node.kind === 'area' || node.kind === 'rect')
        ? [notchEntranceClass]
        : []),
    ].join(' '),
    ...(enter !== undefined && (node.kind === 'area' || node.kind === 'rect')
      ? { style: notchEntranceStyle(enter, index, active) }
      : {}),
    ...(style?.fill === undefined ? {} : { fill: style.fill }),
    ...(style?.fillOpacity === undefined ? {} : { 'fill-opacity': number(style.fillOpacity) }),
    ...(style?.stroke === undefined ? {} : { stroke: style.stroke }),
    ...(style?.opacity === undefined ? {} : { opacity: number(style.opacity) }),
    ...(node.ariaHidden ? { 'aria-hidden': 'true' } : {}),
  }
  if (node.kind === 'group')
    return h.g
      .attrs({
        ...attrs,
        ...(node.translateX === undefined && node.translateY === undefined
          ? {}
          : {
              transform: `translate(${number(node.translateX ?? 0)} ${number(node.translateY ?? 0)})`,
            }),
      })
      .children(
        node.children.map((child, i) =>
          notch(h, child, enter, i, active || node.key === 'gauge:active'),
        ),
      )
  if (node.kind === 'area' || node.kind === 'polyline') {
    const points = (ring: ReadonlyArray<readonly [number, number]>, close: boolean) =>
      `${ring.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${number(x)},${number(y)}`).join('')}${close ? 'Z' : ''}`
    const polygons =
      node.kind === 'area' && node.polygons !== undefined
        ? node.polygons
            .flat()
            .filter((ring) => ring.length > 0)
            .map((ring) => points(ring, true))
            .join('')
        : undefined
    return h.path.attrs({
      ...attrs,
      d: polygons ?? node.path ?? points(node.points, node.kind === 'area'),
      'vector-effect': 'non-scaling-stroke',
      ...(polygons === undefined ? {} : { 'fill-rule': 'evenodd' }),
    })
  }
  if (node.kind === 'rect')
    return h.rect.attrs({
      ...attrs,
      x: number(node.x),
      y: number(node.y),
      width: number(node.width),
      height: number(node.height),
      ...(node.radius === undefined ? {} : { rx: number(node.radius) }),
    })
  throw new TypeError(`Unexpected Gauge scene node: ${node.kind}`)
}

function label<M>(h: Html.H<M>, props: GaugeProps, arc: boolean) {
  if (props.centerValue === undefined) return null
  const classes = gaugeLabelClasses(props, arc)
  const data = formatToData(
    arc ? 0 : props.centerValue,
    new Intl.NumberFormat(undefined, props.formatOptions ?? defaultGaugeStatFormat),
    props.prefix,
    props.suffix,
  )
  return h.div
    .class(classes.outer)
    .children(
      h.div
        .class(classes.inner)
        .children(
          h.span
            .class(
              arc
                ? 'ts-bkm-center-stat-value ts-bkm-gauge-arc-value'
                : 'ts-bkm-gauge-linear-stat-value',
            )
            .children(
              h
                .el('fk-bklit-number-reserve')
                .attr('data-will-change', '')
                .attr(
                  'class',
                  'inline-block [direction:ltr] whitespace-nowrap [line-height:var(--number-flow-char-height,1em)]!',
                )
                .children(
                  h.span
                    .class(
                      '[font-kerning:none] inline-block [line-height:var(--number-flow-char-height,1em)]! [padding:calc(round(nearest,calc(var(--number-flow-mask-height,0.25em)/2),1px)*2)_0]',
                    )
                    .attr('role', 'img')
                    .attr('aria-label', data.valueAsString)
                    .children(data.valueAsString),
                ),
            ),
          h.span
            .class(arc ? 'ts-bkm-center-stat-label' : 'ts-bkm-gauge-linear-stat-label')
            .children(props.defaultLabel ?? 'Total'),
        ),
    )
}

export function gaugeServer<M>(h: Html.H<M>, props: GaugeProps) {
  const options = gaugeOptions(props, props.id, true)
  const size = resolveChartAdapterLayout(options)
  const runtime = createChartRuntime()
  const scene = (() => {
    try {
      return runtime.render(options.definition, {
        width: size.initialWidth,
        height: size.initialHeight,
      })
    } finally {
      runtime.destroy()
    }
  })()
  const layout = gaugeLayout(props)
  const enter = toNotchEnter(props.enterTransition)
  const scrub = layout.linear && props.geometryScrubbing === true
  const resources =
    props.useGradient && props.activeGradient === undefined && !props.activeFill
      ? h.svg
          .attrs({
            'aria-hidden': 'true',
            height: '0',
            width: '0',
            id: `${props.id}-resources`,
            class: 'h-0 overflow-hidden absolute w-0',
          })
          .children(
            h.defs.children(
              h.linearGradient
                .attrs({
                  id: `${props.id}-gauge-theme-active`,
                  x1: '0%',
                  x2: '100%',
                  y1: '0%',
                  y2: '0%',
                })
                .children(
                  h.stop.attrs({ offset: '0%', 'stop-color': 'var(--chart-1)' }),
                  h.stop.attrs({ offset: '100%', 'stop-color': 'var(--chart-5)' }),
                ),
            ),
          )
      : []
  const track = h.div
    .class(layout.boxClass)
    .attr('style', layout.boxStyle)
    .children(
      h.div
        .class(layout.wrapperClass)
        .attr('style', layout.wrapperStyle)
        .children(
          h.div.class('ts-chart-surface w-full h-full').children(
            h.svg
              .attrs({
                class: 'ts-chart block overflow-visible',
                width: '100%',
                height: '100%',
                viewBox: `0 0 ${number(scene.width)} ${number(scene.height)}`,
                role: 'img',
                'aria-roledescription': 'chart',
                'aria-label': props.ariaLabel ?? options.ariaLabel,
                tabindex: '-1',
              })
              .children(scene.nodes.map((node) => notch(h, node, scrub ? undefined : enter))),
          ),
        ),
      resources,
      layout.linear ? [] : label(h, props, true),
    )
  const linearTrack = h.div.class(layout.linearTrackClass).children(track)
  const labelled = h.div
    .class(layout.linearLayoutClass)
    .children(
      props.centerValue === undefined
        ? track
        : layout.labelFirst
          ? [label(h, props, false), linearTrack]
          : [linearTrack, label(h, props, false)],
    )
  const linear =
    props.width === undefined
      ? h.div
          .class(layout.linearClipClass)
          .attr('style', layout.linearClipStyle)
          .children(
            h.div
              .class('bk-gauge-clip-box')
              .children(h.div.class('bk-gauge-clip-inner').children(labelled)),
          )
      : labelled
  return h.div
    .attrs({
      'data-bkm-server-reserve': '',
      'data-bkm-chart': '',
      'data-bkm-hydrating': '',
      ...(scrub ? {} : { 'data-bkm-gn': gaugeEntranceKey(enter) }),
      class: layout.rootClass,
      style: `--bkm-gn-dur:${enter.durationMs}ms;--bkm-gn-s:${clampStagger(props.enterStaggerScale ?? 1)};${layout.rootStyle}`,
    })
    .children(
      scrub ? [] : h.el('style').children(buildEnterCss(enter)),
      layout.linear ? linear : track,
    )
}
