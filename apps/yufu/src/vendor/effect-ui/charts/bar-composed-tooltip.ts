import { Html } from '@effect/ui/html'
import type { BarChartProps, ComposedChartProps } from './bar-composed-props'
import { cartesianTooltipTitle, formattedCartesianRows } from './bar-composed-format'

/** Exact original tooltip hierarchy/classes; the chart mount owns only its position and visibility. */
export function cartesianTooltip<M>(
  h: Html.H<M>,
  kind: 'bar' | 'composed',
  props: BarChartProps | ComposedChartProps,
  index: number | null,
  ready: boolean,
) {
  const tooltip = props.layers.find((item) => item.kind === 'tooltip')?.props
  const row = index === null ? undefined : props.data[index]
  const title =
    row === undefined || tooltip === undefined
      ? ''
      : cartesianTooltipTitle(kind, props, tooltip, row)
  return h.div
    .attr('id', `${props.id}-tooltip`)
    .attr('data-cartesian-tooltip', '')
    .class(
      `ts-chart-tooltip absolute z-[50] max-w-none p-0 border-none rounded-none bg-transparent text-inherit shadow-none [font:inherit] pointer-events-none [overflow-wrap:anywhere] select-none data-[sticky=true]:pointer-events-auto data-[sticky=true]:select-text ${ready ? '' : 'invisible!'} ${tooltip?.className ?? ''}`,
    )
    .children(
      h.div
        .class(
          `ts-chart-tooltip__body min-w-[140px] overflow-hidden rounded-lg text-chart-tooltip-foreground shadow-lg backdrop-blur-md ${tooltip?.backgroundColor === undefined ? 'bg-chart-tooltip-background' : '[background-color:var(--bkm-tooltip-panel-background)]'}`,
        )
        .style(
          tooltip?.backgroundColor === undefined
            ? {}
            : { '--bkm-tooltip-panel-background': tooltip.backgroundColor },
        )
        .children(
          row === undefined || tooltip === undefined
            ? []
            : h.div.class('[min-width:140px] [padding:10px_12px] [font-size:14px]').children(
                title.trim() === ''
                  ? []
                  : h.div
                      .class(
                        '[font-size:12px] [line-height:16px] [font-weight:500] [margin-bottom:8px] [text-align:left]',
                      )
                      .children(title),
                h.div.class('flex flex-col [gap:6px]').children(
                  formattedCartesianRows(kind, props, tooltip, row).map((item, index) =>
                    h.div
                      .key(String(index))
                      .class('flex items-center [justify-content:space-between] [gap:16px]')
                      .children(
                        h.span
                          .class('flex items-center [gap:8px]')
                          .children(
                            item.color !== '' &&
                              h.span
                                .class(
                                  '[width:10px] [height:10px] shrink-0 [border-radius:50%] [background:var(--bkm-tooltip-row-color)]',
                                )
                                .style({ '--bkm-tooltip-row-color': item.color }),
                            h.span
                              .class(
                                '[color:var(--chart-tooltip-muted,_var(--chart-foreground-muted))] [line-height:20px]',
                              )
                              .children(item.label),
                          ),
                        h.span
                          .class(
                            '[font-variant-numeric:tabular-nums] [font-weight:500] [line-height:20px]',
                          )
                          .children(item.value),
                      ),
                  ),
                ),
              ),
        ),
    )
}
