import { guideResourceView } from './guide-resource-view'
import { plotStyle, squarePatternId } from './plot-viewport'
import { Html } from '@effect/ui/html'
import { cartesianFrame, cartesianSquareGradients } from './bar-composed-engine.js'
import { serverScene } from './server-scene'
import { Schema } from 'effect'
import { BarChartProps, ComposedChartProps } from './bar-composed-props'

export function cartesianServer<M>(
  h: Html.H<M>,
  kind: 'bar' | 'composed',
  props: BarChartProps | ComposedChartProps,
) {
  const frame = cartesianFrame(kind, props)
  const xAxis = props.layers.find((item) => item.kind === 'barXAxis')?.props
  const yAxis = props.layers.find((item) => item.kind === 'barYAxis')?.props
  const spacing = Math.abs((frame.labelXs[1] ?? 0) - (frame.labelXs[0] ?? 0))
  const labelWidth = frame.categories.reduce(
    (width, label) => Math.max(width, label.length * 7.2),
    0,
  )
  const xStep =
    xAxis?.showAllLabels === true
      ? 1
      : Math.max(
          1,
          Math.ceil(frame.categories.length / (xAxis?.maxLabels ?? 12)),
          spacing > 0 ? Math.ceil((labelWidth + 8) / spacing) : 1,
        )
  const yStep =
    yAxis?.showAllLabels !== false || frame.categories.length <= (yAxis.maxLabels ?? 20)
      ? 1
      : Math.ceil(frame.categories.length / (yAxis.maxLabels ?? 20))
  return h.div
    .class(kind === 'bar' ? 'bkm-bar-server' : '', frame.scope)
    .attr('data-bkm-kit', props.id)
    .attr('data-bkm-bar', kind === 'bar' ? '' : undefined)
    .style({ position: 'relative', ...plotStyle(props, 320) })
    .children(
      guideResourceView(h, frame.guideResources),
      serverScene(h, frame.scene, props.id, props.ariaLabel).attr(
        'aria-description',
        props.ariaDescription ?? '',
      ),
      h.el('style').children(frame.frontCss),
      xAxis === undefined || xAxis.type === 'number' || !frame.bandWidth
        ? []
        : h.div
            .attr('data-bkm-bar-category-x-axis', '')
            .class('pointer-events-none absolute inset-0')
            .children(
              frame.categories.flatMap((text, index) =>
                index % xStep !== 0
                  ? []
                  : h.div
                      .key(`${text}-${frame.labelXs[index]}`)
                      .class(
                        'absolute left-[var(--bkm-category-x)] bottom-[12px] w-0 flex justify-center',
                      )
                      .style({ '--bkm-category-x': `${frame.labelXs[index] ?? 0}px` })
                      .children(
                        h.span
                          .class(
                            'whitespace-nowrap text-[color:var(--chart-label)] text-[length:var(--text-xs,.75rem)] [line-height:var(--tw-leading,var(--text-xs--line-height,calc(1_/_.75)))] opacity-[var(--bkm-category-opacity)]',
                          )
                          .style({ '--bkm-category-opacity': '1' })
                          .children(text),
                      ),
              ),
            ),
      yAxis === undefined || !frame.bandWidth
        ? []
        : h.div
            .attr('data-bkm-bar-category-y-axis', '')
            .class(
              'absolute pointer-events-none top-0 bottom-0 left-0 w-[var(--bkm-category-y-width)]',
            )
            .style({ '--bkm-category-y-width': `${frame.margin.left}px` })
            .children(
              frame.categories.flatMap((text, index) =>
                index % yStep !== 0
                  ? []
                  : h.div
                      .key(`${text}-${index}`)
                      .class(
                        'absolute right-0 flex items-center justify-end pr-[8px] text-right top-[var(--bkm-category-y)] h-[var(--bkm-category-height)]',
                      )
                      .style({
                        '--bkm-category-y': `${(frame.categoryStarts[index] ?? 0) + frame.margin.top}px`,
                        '--bkm-category-height': `${frame.bandWidth}px`,
                      })
                      .children(
                        h.span
                          .class(
                            'max-w-[70px] overflow-hidden text-ellipsis whitespace-nowrap text-[12px] leading-[16px]',
                          )
                          .style({
                            opacity: '0.7',
                            color: 'var(--chart-label, var(--color-zinc-500))',
                          })
                          .children(text),
                      ),
              ),
            ),
      frame.pulseClips.length === 0
        ? []
        : h.svg
            .class('absolute [width:0] [height:0] overflow-hidden')
            .attrs({ width: '0', height: '0', 'aria-hidden': 'true' })
            .children(
              h.el('style').children(frame.pulseCss),
              h.defs.children(
                frame.pulseClips.map((clip) =>
                  h.clipPath
                    .attrs({ id: clip.id, clipPathUnits: 'userSpaceOnUse' })
                    .children(h.path.attr('d', clip.path)),
                ),
              ),
            ),
    )
}
export function squareGradientResources<M>(h: Html.H<M>, props: BarChartProps) {
  const gradients = cartesianSquareGradients(props)
  const patterns = props.layers.flatMap((layer, index) =>
    layer.kind === 'barSquares' && layer.props.patternPreset === 'diagonal'
      ? [{ id: squarePatternId(props.id, index), color: layer.props.fill ?? 'var(--chart-1)' }]
      : [],
  )
  return gradients.length === 0 && patterns.length === 0
    ? []
    : h.svg
        .class('absolute w-0 h-0 overflow-hidden')
        .attrs({ width: '0', height: '0', 'aria-hidden': 'true' })
        .children(
          h.defs.children(
            patterns.map(({ id, color }) =>
              h
                .el('pattern')
                .key(id)
                .attrs({
                  id,
                  patternUnits: 'userSpaceOnUse',
                  width: '6',
                  height: '6',
                })
                .children(
                  h.path.attrs({
                    d: 'M-1,1l2,-2M0,6L6,0M5,7l2,-2',
                    stroke: color,
                    'stroke-width': '1',
                  }),
                ),
            ),
            gradients.map((gradient) =>
              h.linearGradient
                .key(gradient.id)
                .attrs({
                  id: gradient.id,
                  gradientUnits: 'userSpaceOnUse',
                  x1: '0',
                  x2: '0',
                  y1: String(gradient.baseline),
                  y2: String(gradient.top),
                })
                .children(
                  gradient.stops.map((stop, index) =>
                    h.stop
                      .key(String(index))
                      .attrs({ offset: `${stop.offset}%`, 'stop-color': stop.color }),
                  ),
                ),
            ),
          ),
        )
}

/** Keeps hidden scene compilation independent from hover state. */
export const BarServerFallback = Html.component({
  name: 'Bklit.BarServerFallback',
  props: BarChartProps,
  model: Schema.Void,
  message: Schema.Never,
}).make({
  init: () => undefined,
  update: ($) => $.model,
  view: (h) =>
    h.div.attr('data-cartesian-fallback', '').children(cartesianServer(h, 'bar', h.props)),
})
export const ComposedServerFallback = Html.component({
  name: 'Bklit.ComposedServerFallback',
  props: ComposedChartProps,
  model: Schema.Void,
  message: Schema.Never,
}).make({
  init: () => undefined,
  update: ($) => $.model,
  view: (h) =>
    h.div.attr('data-cartesian-fallback', '').children(cartesianServer(h, 'composed', h.props)),
})
