import type { View } from '@effect/ui'
import type { Html } from '@effect/ui/html'
import { cn, hasLegendMaximum, legendProgressState } from './legend-engine.js'
import type { LegendItemContextValue } from './legend-engine.js'

export interface LegendMarkerProps {
  readonly className?: string
}
export interface LegendLabelProps {
  readonly className?: string
}
export interface LegendValueProps {
  readonly className?: string
  readonly showPercentage?: boolean
  readonly percentageClassName?: string
  readonly formatValue?: (value: number) => string
  readonly formatPercentage?: (percentage: number) => string
}
export interface LegendProgressProps {
  readonly trackClassName?: string
  readonly indicatorClassName?: string
  readonly height?: string
}
export const legendCssVars = {
  background: 'var(--legend)',
  foreground: 'var(--legend-foreground)',
  muted: 'var(--legend-muted)',
  mutedForeground: 'var(--legend-muted-foreground)',
  track: 'var(--legend-track)',
}
const integerFormat = new Intl.NumberFormat('en-US')
export const formatLegendValue = (value: number) => integerFormat.format(value)

export function LegendMarker<M>(
  h: Html.H<M>,
  context: LegendItemContextValue,
  props: LegendMarkerProps = {},
) {
  return h.div
    .class(
      cn(
        'bk-legend-marker [background-color:var(--bkm-legend-marker-color)]',
        props.className ?? 'bk-marker-size',
      ),
    )
    .attr('style', `--bkm-legend-marker-color:${context.item.color}`)
}
export function LegendLabel<M>(
  h: Html.H<M>,
  context: LegendItemContextValue,
  props: LegendLabelProps = {},
) {
  return h.span
    .class(cn('bk-legend-fg', props.className ?? 'bk-text-sm bk-font-medium'))
    .children(context.item.label)
}
export function LegendValue<M>(
  h: Html.H<M>,
  context: LegendItemContextValue,
  props: LegendValueProps = {},
) {
  return h.span
    .class(cn('bk-legend-value', props.className ?? 'bk-text-sm bk-tabular-nums'))
    .children(
      h.span.children((props.formatValue ?? formatLegendValue)(context.item.value)),
      props.showPercentage === true &&
        hasLegendMaximum(context.item.maxValue) &&
        h.span
          .class(props.percentageClassName ?? 'bk-text-xs bk-tabular-nums')
          .children(
            (props.formatPercentage ?? ((value) => `${value.toFixed(0)}%`))(context.percentage),
          ),
    )
}
interface ProgressParts<M, R = never> {
  readonly trackClassName: string
  readonly indicatorClassName: string
  readonly rootClassName?: string
  readonly label?: string
  readonly labelId?: string
  readonly labelClassName?: string
  readonly children?: View.Children<M, R>
  readonly afterLabel?: View.Children<M, R>
  readonly after?: View.Children<M, R>
  readonly slot?: string
}
export function legendProgress<M, R = never>(
  h: Html.H<M>,
  item: import('./legend-engine.js').LegendItemData,
  props: ProgressParts<M, R>,
) {
  const maximum = item.maxValue ?? 100
  const state = legendProgressState(item.value, maximum)
  const status = { [`data-${state.status}`]: '' }
  return h.div
    .attrs({
      role: 'progressbar',
      ...status,
      'aria-valuemax': String(maximum),
      'aria-valuemin': '0',
      'aria-valuetext': state.ariaValueText,
      'aria-valuenow': state.value === null ? undefined : String(state.value),
      'aria-label': props.labelId === undefined ? item.label : undefined,
      'aria-labelledby': props.labelId,
      class: props.rootClassName,
      'data-slot': props.slot,
    })
    .children(
      props.children,
      props.label === undefined
        ? []
        : h.span
            .attrs({
              role: 'presentation',
              ...status,
              id: props.labelId,
              class: cn('bk-legend-fg', props.labelClassName ?? ''),
            })
            .children(props.label),
      props.afterLabel,
      h.div
        .class(props.trackClassName)
        .attrs(status)
        .children(
          h.div.attrs({
            ...status,
            class: [
              props.indicatorClassName,
              '[background-color:var(--bkm-legend-color)]',
              state.percentage === null
                ? ''
                : '[inset-inline-start:0] [height:inherit] [width:var(--bkm-legend-percentage)]',
            ]
              .filter(Boolean)
              .join(' '),
            style: `--bkm-legend-color:${item.color};${state.percentage === null ? '' : `--bkm-legend-percentage:${state.percentage}%`}`,
          }),
        ),
      props.after,
      h.span
        .attrs({
          role: 'presentation',
          class:
            '[clip-path:inset(50%)] overflow-hidden whitespace-nowrap border-0 p-0 [width:1px] [height:1px] fixed m-0 top-0 left-0',
        })
        .children('x'),
    )
}
export function LegendProgress<M>(
  h: Html.H<M>,
  context: LegendItemContextValue,
  props: LegendProgressProps = {},
) {
  return hasLegendMaximum(context.item.maxValue)
    ? legendProgress(h, context.item, {
        trackClassName: cn(
          'bk-legend-track',
          props.height ?? 'bk-h-1-5',
          props.trackClassName ?? '',
        ),
        indicatorClassName: cn('bk-legend-indicator', props.indicatorClassName ?? ''),
      })
    : null
}

export interface LegendRowMessages<M> {
  readonly pointer: (index: number | null) => M
  readonly focus: (index: number | null) => M
}
export function LegendItemComponent<M, R = never>(
  h: Html.H<M>,
  context: LegendItemContextValue,
  messages: LegendRowMessages<M>,
  props: { readonly className?: string; readonly children: View.Input<M, R> },
  key: string,
) {
  return h.div
    .key(key)
    .attrs({
      class: cn(
        'bk-legend-item bg-transparent',
        context.isHovered && 'bk-legend-item-hovered',
        props.className ?? '',
      ),
      'data-bkm-legend-index': String(context.index),
      'data-hovered': context.isHovered ? '' : undefined,
    })
    .on('mouseenter', messages.pointer(context.index))
    .on('mouseleave', messages.pointer(null))
    .children(props.children)
}
