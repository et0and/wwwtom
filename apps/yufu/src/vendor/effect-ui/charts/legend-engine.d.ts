import type { ClassValue } from 'clsx'
import type { Effect, Stream } from 'effect'
import type { MotionValue } from 'motion-dom-effect-ui-charts'
import type { TooltipBoxConfiguration } from './tooltip-box'
import type { BarLoadingSkeletonProps } from './bar-skeleton'

export interface LegendItemData {
  readonly label: string
  readonly value: number
  readonly maxValue?: number
  readonly color: string
}
export interface LegendContextValue<Item extends LegendItemData = LegendItemData, Action = void> {
  readonly items: ReadonlyArray<Item>
  readonly hoveredIndex: number | null
  readonly setHoveredIndex: (index: number | null) => Action
}
export interface LegendItemContextValue<Item extends LegendItemData = LegendItemData> {
  readonly item: Item
  readonly index: number
  readonly isHovered: boolean
  readonly isFaded: boolean
  readonly percentage: number
}
export declare function cn(...inputs: ClassValue[]): string
export declare function useLegend<Item extends LegendItemData, Action = void>(
  context?: LegendContextValue<Item, Action>,
): LegendContextValue<Item, Action>
export declare function useLegendItem<Item extends LegendItemData>(
  context?: LegendItemContextValue<Item>,
): LegendItemContextValue<Item>
export declare function chartLegendItemContext<Item extends LegendItemData>(
  item: Item,
  index: number,
  hoveredIndex: number | null,
): LegendItemContextValue<Item>
export declare function legendItemContext<Item extends LegendItemData>(
  item: Item,
  index: number,
  hoveredIndex: number | null,
): LegendItemContextValue<Item>
export declare function hasLegendMaximum(maximum: number | undefined): maximum is number
export declare function legendProgressState(
  value: number,
  maximum?: number,
):
  | {
      status: 'indeterminate'
      percentage: null
      value: null
      ariaValueText: string
    }
  | { status: 'progressing' | 'complete'; percentage: number; value: number; ariaValueText: string }
export interface LegendMeasurement {
  readonly width: number
  readonly height: number
  readonly rows: ReadonlyArray<{
    readonly index: number
    readonly x: number
    readonly y: number
    readonly width: number
    readonly height: number
  }>
}
export declare function observeLegend<MeasurementMessage, FocusMessage>(
  element: Element,
  states: Stream.Stream<'Live' | 'Paused'>,
  measured: (value: LegendMeasurement) => MeasurementMessage,
  focused: (index: number | null) => FocusMessage,
): Stream.Stream<MeasurementMessage | FocusMessage>
export declare function legendRows(element: Element): ReadonlyArray<Element>
export interface SplitProfitLossSegmentsOptions {
  data: Array<Record<string, unknown>>
  dataKey: string
  xDataKey?: string
  xAccessor: (row: Record<string, unknown>) => Date
}
export interface SplitProfitLossSegment {
  data: Array<Record<string, unknown>>
  isPositive: boolean
}
export declare function splitProfitLossSegments(
  options: SplitProfitLossSegmentsOptions,
): Array<SplitProfitLossSegment>
export interface TooltipBoxPositionSources {
  readonly left?: MotionValue<number>
  readonly top?: MotionValue<number>
}
export interface TooltipBoxMotionPolicy {
  readonly reducedMotion: 'never' | 'user' | 'always'
  readonly positions?: ReadonlyMap<string, TooltipBoxPositionSources>
}
export declare function createTooltipBoxResource(
  element: HTMLElement,
  capabilities?: TooltipBoxPositionSources & {
    readonly reducedMotion?: TooltipBoxMotionPolicy['reducedMotion']
  },
): {
  show(
    props: Omit<TooltipBoxConfiguration, 'containerId' | 'visible'>,
    containerChanged?: boolean,
  ): void
  hide(): void
  destroy(): void
}
export declare function barSkeletonRects(
  props: BarLoadingSkeletonProps,
  tick: number,
): Array<{ key: string; width: number; height: number; x: number; y: number }> | null
export declare const reducedMotionChanges: Stream.Stream<boolean>
export declare const initialBarLoadingSkeletonPreference: Effect.Effect<boolean>

export declare function chartStyleProperties(
  style: Readonly<Record<string, string | number | undefined>>,
): Record<string, string>

export interface ChartLegendHoverContextValue<Action = void> {
  readonly hoveredIndex: number | null
  readonly setHoveredIndex: (index: number | null) => Action
}
export interface ProfitLossLegendHoverContextValue {
  readonly hoveredIndex: number | null
}
export declare function ChartLegendHoverProvider<Action, Result>(props: {
  readonly hoveredIndex: number | null
  readonly onHoverChange: (index: number | null) => Action
  readonly children: (context: ChartLegendHoverContextValue<Action>) => Result
}): Result
export declare function ProfitLossLegendHoverProvider<Result>(props: {
  readonly hoveredIndex: number | null
  readonly children: (context: ProfitLossLegendHoverContextValue) => Result
}): Result
export declare function useChartLegendHover(): ChartLegendHoverContextValue
export declare function useChartLegendHover<Action>(
  context: ChartLegendHoverContextValue<Action>,
): ChartLegendHoverContextValue<Action>
export declare function useProfitLossLegendHover(
  context?: ProfitLossLegendHoverContextValue,
): ProfitLossLegendHoverContextValue
