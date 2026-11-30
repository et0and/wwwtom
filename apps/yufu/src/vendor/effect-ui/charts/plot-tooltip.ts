import { Html } from '@effect/ui/html'

interface TooltipRow {
  readonly label: string
  readonly value: number
  readonly color?: string
}

const formatValue = new Intl.NumberFormat('en-US')
const formatDate = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

export function plotTooltip<Msg>(
  h: Html.H<Msg>,
  id: string,
  date: number | undefined,
  rows: ReadonlyArray<TooltipRow>,
) {
  return h.div
    .id(id + '-tooltip')
    .attr('data-plot-tooltip', '')
    .class('ts-chart-tooltip pointer-events-none absolute z-50')
    .children(
      h.div
        .class(
          'ts-chart-tooltip__body min-w-[140px] overflow-hidden rounded-lg bg-chart-tooltip-background text-chart-tooltip-foreground shadow-lg backdrop-blur-md',
        )
        .children(
          date === undefined
            ? false
            : h.div.class('px-3 py-2.5 text-sm').children(
                h.div.class('mb-2 text-xs font-medium').children(formatDate.format(date)),
                h.div.class('flex flex-col gap-1.5').children(
                  rows.map(({ label, value, color }, index) =>
                    h.div
                      .key(String(index))
                      .class('flex items-center justify-between gap-4')
                      .children(
                        h.span
                          .class(
                            'flex items-center gap-2 text-[color:var(--chart-tooltip-muted,_var(--chart-foreground-muted))]',
                          )
                          .children(
                            color === undefined
                              ? false
                              : h.span
                                  .attr('aria-hidden', 'true')
                                  .class('size-2.5 rounded-full')
                                  .style({ backgroundColor: color }),
                            label,
                          ),
                        h.span
                          .class('font-medium tabular-nums')
                          .children(formatValue.format(value)),
                      ),
                  ),
                ),
              ),
        ),
    )
}
