import { Html } from '@effect/ui/html'
import { DateTime } from 'effect'
import { polarToCartesian, radialArcPath, radialTimeOf, radialValueTicks } from './radial-geometry'
import type { RadialLayer } from './radial-props'
import {
  radialBars,
  radialDots,
  radialSeriesMarks,
  type RadialMark,
  type RadialScene,
} from './radial-scene'

const guide = 'var(--chart-indicator-color)'
const labelColor = 'var(--chart-label)'
const baseline = 'var(--chart-grid)'
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })
const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const compactFormat = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

export function radialFormat(
  value: number,
  format: 'compact' | 'number' | 'percent' | 'temperature' = 'number',
) {
  if (format === 'compact') return compactFormat.format(value)
  if (format === 'temperature') return numberFormat.format(value) + '°F'
  if (format === 'percent') return numberFormat.format(value) + '%'
  return numberFormat.format(value)
}

function axisLayer<M>(
  h: Html.H<M>,
  scene: RadialScene,
  layer: Extract<RadialLayer, { kind: 'axis' }>['props'],
) {
  const { span, start, end, radius, count, props } = scene
  const mode = props.angleType ?? 'clock'
  const axisLabelRadius = radius * scene.layout.axisLabel
  const labelSize = Math.min(18, Math.max(10, radius * 0.045))
  const majorStep = Math.max(1, Math.round(count / (mode === 'clock' ? 4 : 12)))
  const tickStep = Math.max(1, Math.trunc(layer.tickStep ?? 1))
  const tickLabels =
    mode === 'clock'
      ? [0, 6, 12, 18].map((hour) => ({
          angle: start + span * (hour / 24),
          text: String(hour).padStart(2, '0'),
        }))
      : props.data.flatMap((_, index) => {
          if (mode !== 'time') return [{ angle: scene.binAngle(index), text: scene.label(index) }]
          const key = props.xDataKey ?? 'time'
          const time = radialTimeOf(props.data[index]?.[key])
          const previous = radialTimeOf(props.data[index - 1]?.[key])
          if (time === null) return []
          if (
            previous !== null &&
            DateTime.toPartsUtc(DateTime.makeUnsafe(time)).month ===
              DateTime.toPartsUtc(DateTime.makeUnsafe(previous)).month
          )
            return []
          return [{ angle: scene.binAngle(index), text: monthFormat.format(time) }]
        })
  const valueTicks =
    typeof layer.valueTicks === 'number'
      ? radialValueTicks(scene.domain, layer.valueTicks)
      : (layer.valueTicks ??
        (props.maxValue === undefined ? [] : radialValueTicks(scene.domain, 5)))

  return h.g.attr('data-radial-layer', 'axis').children(
    layer.showCircle !== false &&
      h.path.attrs({
        d: radialArcPath(radius * scene.layout.center, start, end),
        fill: 'none',
        stroke: baseline,
        'stroke-width': '1',
      }),
    layer.showTicks !== false &&
      !scene.angular &&
      Array.from({ length: Math.ceil(count / tickStep) }, (_, index) => {
        const tick = index * tickStep
        const angle = scene.binStart(tick)
        const major = tick % majorStep === 0
        const inner = polarToCartesian(angle, radius * scene.layout.tickInner)
        const outer = polarToCartesian(
          angle,
          radius * (major ? scene.layout.tickMajorOuter : scene.layout.tickMinorOuter),
        )
        return h.line.key(String(tick)).attrs({
          x1: String(inner.x),
          y1: String(inner.y),
          x2: String(outer.x),
          y2: String(outer.y),
          stroke: labelColor,
          'stroke-width': '1',
          'stroke-opacity': major ? '0.6' : '0.34',
        })
      }),
    !scene.angular &&
      tickLabels.map(({ angle, text }, index) => {
        const p = polarToCartesian(angle, axisLabelRadius)
        const degrees = (angle * 180) / Math.PI
        const transform =
          layer.labelOrientation === 'radial'
            ? `rotate(${degrees + (p.x < 0 ? 90 : -90)} ${p.x} ${p.y})`
            : layer.labelOrientation === 'tangential'
              ? `rotate(${degrees + (p.y > 0 ? 180 : 0)} ${p.x} ${p.y})`
              : undefined
        return h
          .el('text')
          .key(String(index))
          .attrs({
            x: String(p.x),
            y: String(p.y),
            fill: labelColor,
            'font-size': String(labelSize),
            'text-anchor': 'middle',
            'dominant-baseline': 'middle',
            transform,
          })
          .children(text)
      }),
    valueTicks.map((value) => {
      const angle = scene.angular ? scene.valueToAngle(value) : scene.start
      const ring = scene.angular ? scene.outer : scene.valueScale(value)
      const p = polarToCartesian(angle, ring + 10)
      const line = polarToCartesian(angle, scene.inner)
      const tip = polarToCartesian(angle, ring)
      return h.g.key(String(value)).children(
        scene.angular
          ? h.line.attrs({
              x1: String(line.x),
              y1: String(line.y),
              x2: String(tip.x),
              y2: String(tip.y),
              stroke: baseline,
              'stroke-width': '1',
            })
          : h.path.attrs({
              d: radialArcPath(ring, start, end),
              fill: 'none',
              stroke: baseline,
              'stroke-width': '1',
              'stroke-dasharray': '2 3',
            }),
        h
          .el('text')
          .attrs({
            x: String(p.x),
            y: String(p.y),
            fill: labelColor,
            'font-size': String(labelSize),
            'text-anchor': 'middle',
            'dominant-baseline': 'middle',
          })
          .children(radialFormat(value, layer.valueTickFormat)),
      )
    }),
  )
}

function radialMark<M>(h: Html.H<M>, item: RadialMark, paint: string) {
  const attrs = {
    'data-radial-mark': '',
    'data-radial-bin': item.bin === undefined ? undefined : String(item.bin),
    'data-radial-series-mark': item.series === undefined ? undefined : String(item.series),
    'data-radial-opacity': String(item.opacity),
    opacity: String(item.opacity),
  }
  if (item.kind === 'cursor')
    return h.circle.key(item.key).attrs({
      'aria-hidden': 'true',
      'data-radial-cursor': JSON.stringify(item.radii),
      r: '3.5',
      fill: item.color,
      opacity: '0',
      stroke: 'var(--chart-background)',
      'stroke-width': '1.5',
    })
  if (item.kind === 'dot' && item.key === 'current')
    return h.g
      .key(item.key)
      .attrs({ 'data-radial-now': '', 'aria-hidden': 'true' })
      .children(
        h.circle
          .class(
            'origin-center [transform-box:fill-box] motion-safe:animate-ping [animation-duration:2s]',
          )
          .attrs({
            cx: String(item.x),
            cy: String(item.y),
            r: String(item.r * 1.6),
            fill: item.color,
            opacity: '0.25',
          }),
        h.circle.attrs({
          ...attrs,
          cx: String(item.x),
          cy: String(item.y),
          r: String(item.r),
          fill: item.color,
        }),
      )
  if (item.kind === 'dot')
    return h.circle.key(item.key).attrs({
      ...attrs,
      cx: String(item.x),
      cy: String(item.y),
      r: String(item.r),
      fill: item.pattern === undefined ? item.color : `url(#${paint}-${item.series ?? 'ghost'})`,
      stroke: item.pattern === undefined ? undefined : (item.pattern.stroke ?? item.color),
      'stroke-width': item.pattern === undefined ? undefined : '1',
      'data-radial-pattern': item.pattern === undefined ? undefined : '',
    })
  if (item.kind === 'label')
    return h
      .el('text')
      .key(item.key)
      .attrs({
        x: String(item.x),
        y: String(item.y),
        fill: item.color,
        opacity: String(item.opacity),
        'font-size': '11',
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
      })
      .children(item.text)
  return h.path.key(item.key).attrs({
    ...attrs,
    d: item.d,
    fill: item.color,
    stroke: item.stroke,
    'stroke-width': item.strokeWidth === undefined ? undefined : String(item.strokeWidth),
    'stroke-dasharray': item.dash,
    'stroke-linecap': 'round',
  })
}

function scrubberLayer<M>(
  h: Html.H<M>,
  scene: RadialScene,
  layer: Extract<RadialLayer, { kind: 'scrubber' }>['props'],
) {
  const inner = scene.radius * scene.layout.tickInner
  const outer = scene.radius * scene.layout.scrubberOuter
  const angle = scene.binStart(Math.min(scene.count, scene.now + 1))
  const id =
    'radial-scrubber-' +
    Array.from(scene.props.id, (char) => char.codePointAt(0)?.toString(16)).join('-')
  const color = layer.color ?? guide
  return h.g
    .attr('data-radial-scrubber', '')
    .attrs({
      transform: `rotate(${(angle * 180) / Math.PI})`,
      'aria-hidden': 'true',
    })
    .children(
      layer.variant === 'gradient' &&
        h.defs.children(
          h.linearGradient
            .attrs({ id, x1: '0', x2: '0', y1: '1', y2: '0' })
            .children(
              h.stop.attrs({ offset: '0%', 'stop-color': color, 'stop-opacity': '0' }),
              h.stop.attrs({ offset: '100%', 'stop-color': color, 'stop-opacity': '1' }),
            ),
        ),
      layer.variant === 'gradient'
        ? h.rect.attrs({
            x: '-1',
            y: String(-outer),
            width: '2',
            height: String(outer - inner),
            fill: `url(#${id})`,
          })
        : h.line.attrs({
            x1: '0',
            x2: '0',
            y1: String(-inner),
            y2: String(-outer),
            stroke: color,
            'stroke-width': '1.5',
            'stroke-dasharray': layer.variant === 'dashed' ? '3 4' : undefined,
          }),
      layer.variant !== 'gradient' &&
        layer.variant !== 'dashed' &&
        h.circle.attrs({ cx: '0', cy: String(-outer), r: '3', fill: color }),
    )
}

function layers<M>(
  h: Html.H<M>,
  scene: RadialScene,
  marks: ReadonlyArray<RadialMark>,
  index: number,
) {
  const id =
    'radial-pattern-' +
    Array.from(scene.props.id, (char) => char.codePointAt(0)?.toString(16)).join('-') +
    '-' +
    index
  const patterned = new Map<string, Extract<RadialMark, { kind: 'dot' }>>()
  const groups = new Map<number | undefined, RadialMark[]>()
  for (const mark of marks) {
    const items = groups.get(mark.bin) ?? []
    items.push(mark)
    groups.set(mark.bin, items)
    if (mark.kind === 'dot' && mark.pattern !== undefined)
      patterned.set(String(mark.series ?? 'ghost'), mark)
  }
  return [
    patterned.size > 0 &&
      h.defs.children(
        [...patterned].map(([key, mark]) => {
          const options = mark.pattern
          const up = 'M-.2,.2L.2,-.2M-.1,1.1L1.1,-.1M.8,1.2L1.2,.8'
          const down = 'M-.2,.8L.2,1.2M-.1,-.1L1.1,1.1M.8,-.2L1.2,.2'
          return h
            .el('pattern')
            .key(key)
            .attrs({
              id: id + '-' + key,
              width: '1',
              height: '1',
              patternUnits: 'objectBoundingBox',
              patternContentUnits: 'objectBoundingBox',
            })
            .children(
              options?.preset === 'dots'
                ? h.circle.attrs({ cx: '.5', cy: '.5', r: '.2', fill: mark.color })
                : h.path.attrs({
                    d:
                      options?.preset === 'diagonal-down'
                        ? down
                        : options?.preset === 'cross'
                          ? up + down
                          : up,
                    stroke: mark.color,
                    fill: 'none',
                    'stroke-width': String((options?.strokeWidth ?? 1) / Math.max(1, mark.r * 2)),
                  }),
            )
        }),
      ),
    ...[...groups].map(([bin, items]) =>
      h.g
        .key(String(bin))
        .attrs({
          'data-radial-enter-bin': bin === undefined ? undefined : String(bin),
        })
        .children(items.map((mark) => radialMark(h, mark, id))),
    ),
  ]
}

export function radialPlot<M>(h: Html.H<M>, scene: RadialScene) {
  const box = scene.viewBox
  return h.svg
    .attrs({
      role: 'img',
      'aria-label': scene.props.ariaLabel,
      tabindex: '0',
      viewBox: `${box.x} ${box.y} ${box.width} ${box.height}`,
      'data-radial-svg': '',
    })
    .class('block h-auto w-full touch-pan-y select-none overflow-visible focus-visible:outline-1')
    .children(
      scene.props.layers.map((layer, index) => {
        switch (layer.kind) {
          case 'axis':
            return axisLayer(h, scene, layer.props).key(String(index))
          case 'scrubber':
            return scrubberLayer(h, scene, layer.props).key(String(index))
          default: {
            const marks =
              layer.kind === 'dot-bar'
                ? radialDots(scene, layer.props)
                : layer.kind === 'bar' || layer.kind === 'ring-bar'
                  ? radialBars(scene, layer.props, layer.kind === 'ring-bar')
                  : radialSeriesMarks(scene, layer)
            const faded = 'fadedOpacity' in layer.props ? layer.props.fadedOpacity : undefined
            return h.g
              .key(String(index))
              .attrs({
                'data-radial-layer': layer.kind,
                'data-radial-faded': faded === undefined ? undefined : String(faded),
              })
              .children(layers(h, scene, marks, index))
          }
        }
      }),
    )
}
