import { DateTime, Option } from 'effect'
import type { BarLayer, ComposedLayer } from './bar-composed-props'
import type { BarChartProps, ComposedChartProps } from './bar-composed-props'
import { cartesianTooltipRows } from './bar-composed-engine.js'
import { formatTimeSeriesValue } from './time-series-format'

type CartesianProps = BarChartProps | ComposedChartProps
type Layer = typeof BarLayer.Type | typeof ComposedLayer.Type
type Tooltip = Extract<Layer, { kind: 'tooltip' }>['props']
type Row = CartesianProps['data'][number]

const defaultFormat = new Intl.NumberFormat('en-US')
const dateFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})

export function cartesianTooltipTitle(
  kind: 'bar' | 'composed',
  props: CartesianProps,
  tooltip: Tooltip,
  row: Row,
) {
  if (tooltip.titleDataKey !== undefined) return String(row[tooltip.titleDataKey] ?? '')
  const value = row[props.xDataKey ?? (kind === 'bar' ? 'name' : 'date')]
  if (kind === 'bar') return String(value ?? '')
  return typeof value === 'string' || typeof value === 'number'
    ? Option.match(DateTime.make(value), {
        onNone: () => '',
        onSome: (date) => dateFormat.format(DateTime.toDateUtc(date)),
      })
    : ''
}

export function formattedCartesianRows(
  kind: 'bar' | 'composed',
  props: CartesianProps,
  tooltip: Tooltip,
  row: Row,
) {
  const named = props.layers.flatMap((layer) => {
    switch (layer.kind) {
      case 'bar':
      case 'barSquares':
      case 'seriesBar':
      case 'line':
      case 'area':
        return [layer.props]
      default:
        return []
    }
  })
  const axes = props.layers.filter((layer) => layer.kind === 'yAxis')
  const categoryAxis = props.layers.find((layer) => layer.kind === 'barXAxis')?.props
  const horizontalUnit = categoryAxis?.type === 'number' ? categoryAxis.unit : undefined
  const annotated =
    props.unit !== undefined ||
    props.secondaryUnit !== undefined ||
    axes.some(({ props }) => props.unit !== undefined) ||
    horizontalUnit !== undefined ||
    named.some((series) => series.label !== undefined || series.unit !== undefined)
  const source = cartesianTooltipRows(kind, props, row, annotated || tooltip.rows !== undefined)
  const colorFor = (dataKey: string) => source.find((item) => item.label === dataKey)?.color
  const seriesFor = (dataKey: string) => named.find((series) => series.dataKey === dataKey)
  const unitFor = (dataKey: string) => {
    const series = seriesFor(dataKey)
    const axis = String(series?.yAxisId ?? 'left')
    return (
      series?.unit ??
      axes.find(({ props }) => String(props.yAxisId ?? 'left') === axis)?.props.unit ??
      (axis === 'right' ? props.secondaryUnit : (horizontalUnit ?? props.unit))
    )
  }
  const labelFor = (dataKey: string) => seriesFor(dataKey)?.label ?? dataKey
  if (tooltip.rows !== undefined) {
    return tooltip.rows.flatMap((item) => {
      const raw = item.value ?? (item.dataKey === undefined ? '' : row[item.dataKey])
      const label =
        item.labelDataKey === undefined
          ? (item.label ?? (item.dataKey === undefined ? '' : labelFor(item.dataKey)))
          : String(row[item.labelDataKey] ?? '')
      if (item.hideIfMissing && (raw == null || (item.labelDataKey !== undefined && label === '')))
        return []
      return [
        {
          label,
          color: item.color ?? (item.dataKey === undefined ? '' : colorFor(item.dataKey)) ?? '',
          value:
            typeof raw === 'string'
              ? raw
              : formatTimeSeriesValue(
                  raw,
                  item.unit ?? (item.dataKey === undefined ? props.unit : unitFor(item.dataKey)),
                ),
        },
      ]
    })
  }
  const detail = row[tooltip.detailDataKey ?? 'detail']
  return [
    ...source.map((item) => ({
      color: item.color,
      label: labelFor(item.label),
      value: annotated
        ? formatTimeSeriesValue(row[item.label], unitFor(item.label))
        : defaultFormat.format(item.value),
    })),
    ...props.layers.flatMap((layer) => {
      if (layer.kind !== 'band' || layer.props.showInTooltip === false) return []
      const band = layer.props,
        low = row[band.lowerKey],
        high = row[band.upperKey]
      if (
        typeof low !== 'number' ||
        !Number.isFinite(low) ||
        typeof high !== 'number' ||
        !Number.isFinite(high)
      )
        return []
      return [
        {
          label: band.label ?? `${band.lowerKey} – ${band.upperKey}`,
          color: band.fill ?? 'var(--chart-line-primary)',
          value: `${formatTimeSeriesValue(low, props.unit)} – ${formatTimeSeriesValue(high, props.unit)}`,
        },
      ]
    }),
    ...(tooltip.includeDetail !== false && typeof detail === 'string'
      ? [{ label: detail, color: '', value: '' }]
      : []),
  ]
}
