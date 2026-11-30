import { DateTime } from 'effect'
import type {
  ChartPoint,
  TimeSeriesDefinition,
  TimeSeriesProps,
  TimeSeriesUnit,
} from './time-series-props'
export const resolvedSeries: (props: TimeSeriesProps) => ReadonlyArray<TimeSeriesDefinition> = (
  props,
) =>
  props.series ?? [
    { dataKey: 'value', kind: props.kind, color: props.color ?? 'var(--chart-1, #6366f1)' },
  ]

const number = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })
const currency = new Intl.NumberFormat('en', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})
/** Mirrors the checked Agent Stats formatting contract: percent values are points. */
export const formatTimeSeriesValue = (value: unknown, unit: TimeSeriesUnit = 'number') =>
  typeof value !== 'number' || !Number.isFinite(value)
    ? 'Unknown'
    : unit === 'currency'
      ? currency.format(value)
      : `${number.format(value)}${unit === 'percent' ? '%' : ''}`

export const seriesUnit = (props: TimeSeriesProps, series: TimeSeriesDefinition) => {
  const axis = String(series.yAxisId ?? 'left')
  return (
    series.unit ??
    props.yAxes?.find((item) => String(item.yAxisId ?? 'left') === axis)?.unit ??
    (axis === 'right' ? props.secondaryUnit : props.unit)
  )
}
export function timeSeriesTooltipRows(props: TimeSeriesProps, row: ChartPoint) {
  const detailKey = props.tooltip?.detailDataKey ?? 'detail'
  const detail = row[detailKey]
  if (props.tooltip?.rows !== undefined) {
    return props.tooltip.rows.flatMap((item) => {
      const raw = item.value ?? (item.dataKey === undefined ? '' : row[item.dataKey])
      const series =
        item.dataKey === undefined
          ? undefined
          : resolvedSeries(props).find((series) => series.dataKey === item.dataKey)
      const label =
        item.labelDataKey === undefined
          ? (item.label ?? series?.label ?? item.dataKey ?? '')
          : String(row[item.labelDataKey] ?? '')
      if (
        item.hideIfMissing &&
        (raw === undefined || raw === null || (item.labelDataKey !== undefined && label === ''))
      )
        return []
      return [
        {
          label,
          color:
            item.colorDataKey === undefined
              ? (item.color ?? series?.color ?? '')
              : String(row[item.colorDataKey] ?? ''),
          value:
            typeof raw === 'string'
              ? raw
              : formatTimeSeriesValue(
                  raw,
                  item.unit ?? (series === undefined ? props.unit : seriesUnit(props, series)),
                ),
        },
      ]
    })
  }
  return [
    ...resolvedSeries(props).map((item) => ({
      label: item.label ?? item.dataKey,
      color: item.color ?? props.color ?? 'var(--chart-1, #6366f1)',
      value: formatTimeSeriesValue(row[item.dataKey], seriesUnit(props, item)),
    })),
    ...(props.bands ?? []).flatMap((band) => {
      if (band.showInTooltip === false) return []
      const low = row[band.lowerKey],
        high = row[band.upperKey]
      if (
        typeof low !== 'number' ||
        !Number.isFinite(low) ||
        typeof high !== 'number' ||
        !Number.isFinite(high)
      )
        return []
      const unit =
        props.yAxes?.find(
          (axis) => String(axis.yAxisId ?? 'left') === String(band.yAxisId ?? 'left'),
        )?.unit ?? props.unit
      return [
        {
          label:
            band.label ??
            (band.upperKey === band.lowerKey
              ? band.upperKey
              : `${band.lowerKey} – ${band.upperKey}`),
          color: band.fill ?? 'var(--chart-line-primary)',
          value: `${formatTimeSeriesValue(low, unit)} – ${formatTimeSeriesValue(high, unit)}`,
        },
      ]
    }),
    ...(props.tooltip?.includeDetail !== false && typeof detail === 'string'
      ? [{ label: detail, color: '', value: '' }]
      : []),
  ]
}
export function timeSeriesTooltipTitle(props: TimeSeriesProps, row: ChartPoint) {
  if (props.tooltip?.titleDataKey !== undefined)
    return String(row[props.tooltip.titleDataKey] ?? '')
  const value = row[props.xDataKey ?? 'date']
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(
    DateTime.toDateUtc(
      DateTime.makeUnsafe(
        typeof value === 'number' || typeof value === 'string' ? value : Number.NaN,
      ),
    ),
  )
}
