import type { Html } from '@effect/ui/html'
import { formatToData } from 'number-flow/lite'
import { pieScene, ringScene, ringCenterRadius } from './pie-ring-engine.js'
import type { PieChartProps, RingChartProps } from './pie-ring-props'
import { serverScene } from './server-scene'

type Polar =
  | { readonly family: 'pie'; readonly props: PieChartProps }
  | { readonly family: 'ring'; readonly props: RingChartProps }
export function polarServer<M>(h: Html.H<M>, chart: Polar) {
  const props = chart.props
  const size = props.size || 640
  const fixed = props.size !== undefined && props.size !== 0
  const scene = chart.family === 'pie' ? pieScene(chart.props) : ringScene(chart.props)
  const radius =
    chart.family === 'pie' ? (chart.props.innerRadius ?? 0) : ringCenterRadius(chart.props)
  const index = props.geometryScrubbing ? null : props.hoveredIndex
  const datum = index == null ? undefined : props.data[index]
  return h.div
    .attrs({
      'data-bkm-chart': chart.family,
      'data-slot': 'chart',
      class: `items-center flex justify-center relative ${fixed ? '' : '[aspect-ratio:1_/_1] w-full'} ${props.className ?? ''}`,
    })
    .style({ ...(fixed ? { width: `${size}px`, height: `${size}px` } : {}), ...props.style })
    .children(
      h.div
        .class('ts-chart-host relative w-full h-full')
        .children(
          serverScene(
            h,
            scene,
            props.id,
            props.ariaLabel ?? (chart.family === 'pie' ? 'Pie chart' : 'Ring chart'),
          ).attrs({ 'aria-description': props.ariaDescription }),
        ),
      chart.family === 'pie'
        ? h.svg
            .attrs({ 'aria-hidden': 'true', width: '0', height: '0', class: 'absolute' })
            .children(
              h.defs.children(
                (chart.props.resources ?? []).map((resource) =>
                  h.linearGradient
                    .attrs({
                      id: `${props.id}-${resource.id}`,
                      x1: resource.x1,
                      y1: resource.y1,
                      x2: resource.x2,
                      y2: resource.y2,
                    })
                    .children(
                      resource.stops.map((stop) =>
                        h.stop.attrs({
                          offset: stop.offset,
                          'stop-color': stop.color,
                          'stop-opacity':
                            stop.opacity === undefined ? undefined : String(stop.opacity),
                        }),
                      ),
                    ),
                ),
              ),
            )
        : [],
      radius <= 0
        ? []
        : h.div
            .class('items-center flex inset-0 justify-center pointer-events-none absolute')
            .children(
              (props.centers ?? []).map((options) => {
                const side = radius * 2 - 16
                const data = formatToData(
                  datum?.value ?? props.data.reduce((sum, value) => sum + value.value, 0),
                  new Intl.NumberFormat(
                    undefined,
                    options.formatOptions ?? { maximumFractionDigits: 0, notation: 'standard' },
                  ),
                  options.prefix,
                  options.suffix,
                )
                return h.div
                  .attr('data-slot', 'center-stat')
                  .class(
                    `ts-bkm-center-stat items-center flex justify-center flex-col text-center ${options.className ?? ''}`,
                  )
                  .style({ '--bkm-center-side': side >= 0 ? `${side}px` : '100%' })
                  .children(
                    h.span
                      .class(options.valueClassName ?? 'ts-bkm-center-stat-value')
                      .children(
                        h.span
                          .attr('role', 'img')
                          .attr('aria-label', data.valueAsString)
                          .children(data.valueAsString),
                      ),
                    h.span
                      .class(options.labelClassName ?? 'ts-bkm-center-stat-label')
                      .children(datum?.label ?? options.defaultLabel ?? 'Total'),
                  )
              }),
            ),
    )
}
