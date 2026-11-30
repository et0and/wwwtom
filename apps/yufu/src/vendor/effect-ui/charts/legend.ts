import { Component, Mount } from '@effect/ui'
import type { View } from '@effect/ui'
import type { Html } from '@effect/ui/html'
import { Effect, Schema, Stream } from 'effect'
import {
  cn,
  chartLegendItemContext,
  legendItemContext,
  observeLegend,
  legendRows,
} from './legend-engine.js'
import type { LegendItemData, LegendItemContextValue, LegendContextValue } from './legend-engine.js'
export type { LegendItemData, LegendItemContextValue, LegendContextValue }
export { useLegend, useLegendItem, splitProfitLossSegments } from './legend-engine.js'
export type { SplitProfitLossSegment, SplitProfitLossSegmentsOptions } from './legend-engine.js'

import {
  LegendItemComponent,
  LegendMarker,
  LegendLabel,
  LegendValue,
  LegendProgress,
  legendProgress,
  formatLegendValue,
} from './legend-parts'
import type {
  LegendMarkerProps,
  LegendLabelProps,
  LegendValueProps,
  LegendProgressProps,
} from './legend-parts'
export * from './legend-parts'

const LegendMeasurement = Schema.Struct({
  width: Schema.Finite,
  height: Schema.Finite,
  rows: Schema.Array(
    Schema.Struct({
      index: Schema.Natural,
      x: Schema.Finite,
      y: Schema.Finite,
      width: Schema.Finite,
      height: Schema.Finite,
    }),
  ),
})

const Observation = Schema.Union([
  Schema.TaggedStruct('Measured', LegendMeasurement.fields),
  Schema.TaggedStruct('Focused', { index: Schema.NullOr(Schema.Natural) }),
])
const Observe = Mount.makeStream(
  'Bklit.ObserveLegend',
  {
    args: {
      focus: Schema.optionalKey(
        Schema.Struct({ index: Schema.NullOr(Schema.Int), epoch: Schema.Number }),
      ),
    },
  },
  (element: Element, _first, changes) =>
    Stream.merge(
      observeLegend(
        element,
        Stream.succeed('Live'),
        (measurement) => Observation.members[0].make(measurement),
        (index) => Observation.members[1].make({ index }),
      ),
      changes.pipe(
        Stream.mapEffect(({ focus }) =>
          Effect.sync(() => {
            if (focus === undefined) return
            const ElementClass = element.ownerDocument.defaultView?.HTMLElement
            if (!ElementClass) return
            if (focus.index === null) {
              const active = element.ownerDocument.activeElement
              if (
                active instanceof ElementClass &&
                active.closest('[data-bkm-legend-owner]') === element
              )
                active.blur()
            } else {
              const row = legendRows(element).find(
                (node) => node.getAttribute('data-bkm-legend-index') === String(focus.index),
              )
              const target = row?.matches('button,[href],input,select,textarea,[tabindex]')
                ? row
                : row?.querySelector('button,[href],input,select,textarea,[tabindex]')
              if (target instanceof ElementClass) target.focus()
            }
          }),
        ),
        Stream.drain,
      ),
    ),
)

interface LegendOwnerProps<M, Item extends LegendItemData> {
  readonly id: string
  readonly items: ReadonlyArray<Item>
  readonly hoveredIndex: number | null
  readonly onHoverChange: (index: number | null) => M
  readonly onLayoutMeasured?: (measurement: typeof LegendMeasurement.Type) => M
  readonly onFocusObserved?: (index: number | null) => M
  /** Change epoch to repeat a focus request for the same index. */
  readonly requestedFocus?: { readonly index: number | null; readonly epoch: number }
  readonly title?: string
  readonly titleClassName?: string
  readonly className?: string
}
export interface ChartLegendProps<
  M,
  Item extends LegendItemData = LegendItemData,
  R = never,
> extends LegendOwnerProps<M, Item> {
  readonly showProgress?: boolean
  readonly showMarker?: boolean
  readonly showValue?: boolean
  readonly showPercentage?: boolean
  readonly formatValue?: (value: number) => string
  readonly itemClassName?: string
  readonly labelClassName?: string
  readonly valueClassName?: string
  readonly renderItem?: (context: LegendItemContextValue<Item>) => View.Input<M, R>
}
function root<M, Item extends LegendItemData>(
  h: Html.H<M>,
  props: LegendOwnerProps<M, Item>,
  chart: boolean,
) {
  return h.div
    .attrs({
      id: props.id,
      'data-bkm-legend-owner': props.id,
      class: cn('legend-container bk-legend', props.className ?? ''),
      'data-hovered-any': props.hoveredIndex === null ? undefined : '',
      'data-slot': chart ? 'legend' : undefined,
    })
    .onMount(
      Observe(props.requestedFocus === undefined ? {} : { focus: props.requestedFocus }).pipe(
        Mount.map((message) =>
          message._tag === 'Measured'
            ? (props.onLayoutMeasured?.(message) ?? Component.noop)
            : (props.onFocusObserved?.(message.index) ?? Component.noop),
        ),
      ),
    )
}
function title<M>(
  h: Html.H<M>,
  props: { readonly title?: string; readonly titleClassName?: string },
) {
  return props.title === undefined || props.title === ''
    ? []
    : h.h3
        .class(cn('bk-legend-title', props.titleClassName ?? 'bk-text-sm bk-font-semibold'))
        .children(props.title)
}

/** Native buttons retain keyboard activation, focus events, accessible names and exact source recipes. */
export function ChartLegend<M, Item extends LegendItemData, R = never>(
  h: Html.H<M>,
  props: ChartLegendProps<M, Item, R>,
) {
  return root(h, props, true).children(
    title(h, props),
    props.items.map((item, index) => {
      const context = chartLegendItemContext(item, index, props.hoveredIndex)
      const row = h.button
        .key(`legend-${item.label}-${item.value}`)
        .attrs({
          id: `${props.id}-item-${index}`,
          type: 'button',
          'aria-label': item.label,
          'data-bkm-legend-index': String(index),
          'data-hovered': context.isHovered ? '' : undefined,
        })
        .on('mouseenter', props.onHoverChange(index))
        .on('mouseleave', props.onHoverChange(null))
        .on('focus', props.onHoverChange(index))
        .on('blur', props.onHoverChange(null))
      if (props.renderItem)
        return row
          .class(
            '[border:none] text-inherit [cursor:inherit] [font:inherit] [margin:0] [padding:0] [text-align:left]',
          )
          .children(props.renderItem(context))
      const marker =
        props.showMarker === false
          ? null
          : LegendMarker(h, context, { className: 'bk-marker-size' })
      const value =
        props.showValue === false
          ? null
          : h.span
              .class(cn('bk-legend-muted-fg', props.valueClassName ?? 'bk-text-sm bk-tabular-nums'))
              .children((props.formatValue ?? formatLegendValue)(item.value))
      const labelClass = props.labelClassName ?? 'bk-text-sm bk-font-medium'
      const body =
        props.showProgress === true && (item.maxValue ?? 0) !== 0
          ? legendProgress(h, item, {
              rootClassName: 'bk-legend-progress',
              slot: 'legend-item',
              label: item.label,
              labelId: `${props.id}-progress-label-${index}`,
              labelClassName: labelClass,
              trackClassName: 'bk-legend-progress-track',
              indicatorClassName: 'bk-legend-indicator',
              children: [marker],
              afterLabel: [value],
              after: [
                (props.showPercentage ?? props.showProgress) &&
                  h.span
                    .class('bk-legend-progress-percent')
                    .children(`${context.percentage.toFixed(0)}%`),
              ],
            })
          : h.div
              .class('bk-legend-row')
              .attr('data-slot', 'legend-item')
              .children(
                marker,
                h.span.class(cn('bk-legend-grow bk-legend-fg', labelClass)).children(item.label),
                value,
              )
      return row
        .class(
          cn(
            '[border:none] text-inherit [font:inherit] [margin:0] [text-align:left] box-border cursor-pointer [border-radius:var(--radius,_0.5rem)] [padding-block:0.375rem] [padding-inline:0.5rem] bg-transparent [transition-property:all] [transition-timing-function:cubic-bezier(0,_0,_0.2,_1)] [transition-duration:150ms]',
            context.isHovered && '[background-color:var(--legend-muted)]',
            context.isFaded && 'bk-faded',
            props.itemClassName ?? '',
          ),
        )
        .children(body)
    }),
  )
}

export interface LegendParts<M> {
  readonly marker: (props?: LegendMarkerProps) => View.Content<M>
  readonly label: (props?: LegendLabelProps) => View.Content<M>
  readonly value: (props?: LegendValueProps) => View.Content<M>
  readonly progress: (props?: LegendProgressProps) => View.Content<M> | null
}
export interface LegendItemProps<M, Item extends LegendItemData = LegendItemData, R = never> {
  readonly className?: string
  readonly children: (
    context: LegendItemContextValue<Item>,
    parts: LegendParts<M>,
    legend: LegendContextValue<Item, M>,
    h: Html.H<M>,
  ) => View.Input<M, R>
}
export interface LegendProps<
  M,
  Item extends LegendItemData = LegendItemData,
  R = never,
> extends LegendOwnerProps<M, Item> {
  readonly children:
    | LegendItemProps<M, Item, R>
    | ((
        context: LegendContextValue<Item, M>,
        item: (index: number, props: LegendItemProps<M, Item, R>) => View.Input<M, R>,
        h: Html.H<M>,
      ) => View.Input<M, R>)
}
export function Legend<M, Item extends LegendItemData, R = never>(
  h: Html.H<M>,
  props: LegendProps<M, Item, R>,
) {
  const context = {
    items: props.items,
    hoveredIndex: props.hoveredIndex,
    setHoveredIndex: props.onHoverChange,
  }
  const itemRow = (index: number, itemProps: LegendItemProps<M, Item, R>) => {
    const item = props.items[index]
    if (item === undefined || !Number.isInteger(index)) return null
    const itemContext = legendItemContext(item, index, props.hoveredIndex)
    return LegendItemComponent(
      h,
      itemContext,
      { pointer: props.onHoverChange, focus: props.onHoverChange },
      {
        ...(itemProps.className === undefined ? {} : { className: itemProps.className }),
        children: itemProps.children(
          itemContext,
          {
            marker: (p) => LegendMarker(h, itemContext, p),
            label: (p) => LegendLabel(h, itemContext, p),
            value: (p) => LegendValue(h, itemContext, p),
            progress: (p) => LegendProgress(h, itemContext, p),
          },
          context,
          h,
        ),
      },
      item.label,
    )
  }
  const children = props.children
  return root(h, props, false).children(
    title(h, props),
    typeof children === 'function'
      ? children(context, itemRow, h)
      : props.items.map((_, index) => itemRow(index, children)),
  )
}

export const PROFIT_LOSS_POSITIVE_COLOR = 'var(--color-emerald-500, oklch(69.6% 0.17 162.48))'
export const PROFIT_LOSS_NEGATIVE_COLOR = 'var(--color-red-500, oklch(63.7% 0.237 25.331))'
export const PROFIT_LOSS_TOOLTIP_LABEL_FALLBACK = 'Profit/Loss'
export const PROFIT_LOSS_LEGEND_ITEMS: readonly [LegendItemData, LegendItemData] = [
  { label: 'Profit', value: 0, color: PROFIT_LOSS_POSITIVE_COLOR },
  { label: 'Loss', value: 0, color: PROFIT_LOSS_NEGATIVE_COLOR },
]
export const profitLossColor = (value: number) =>
  value >= 0 ? PROFIT_LOSS_POSITIVE_COLOR : PROFIT_LOSS_NEGATIVE_COLOR
export const resolveProfitLossTooltipLabel = (label: string) =>
  label.trim() || PROFIT_LOSS_TOOLTIP_LABEL_FALLBACK
export interface ProfitLossLegendProps {
  readonly align?: 'start' | 'center' | 'end'
  readonly className?: string
}
export function ProfitLossLegend<M>(
  h: Html.H<M>,
  props: Omit<LegendOwnerProps<M, LegendItemData>, 'items'> & ProfitLossLegendProps,
) {
  const alignment = {
    start: 'bk-justify-start',
    center: 'bk-justify-center',
    end: 'bk-justify-end',
  }
  return h.div
    .class(cn('bk-pl-legend', alignment[props.align ?? 'start'], props.className))
    .children(
      Legend(h, {
        ...props,
        items: PROFIT_LOSS_LEGEND_ITEMS,
        className: 'bk-legend-inline',
        children: {
          className: 'bk-legend-item-flex',
          children: (_context, parts) => [
            parts.marker({ className: 'bk-marker-size' }),
            parts.label({ className: 'bk-text-xs' }),
          ],
        },
      }),
    )
}

export {
  ChartLegendHoverProvider,
  ProfitLossLegendHoverProvider,
  useChartLegendHover,
  useProfitLossLegendHover,
} from './legend-engine.js'
export type {
  ChartLegendHoverContextValue,
  ProfitLossLegendHoverContextValue,
} from './legend-engine.js'
export type LegendItem = LegendItemData
export interface ProfitLossSegment<Row = object> {
  readonly data: ReadonlyArray<Row>
  readonly isPositive: boolean
}
