import type { ChartScene } from '@tanstack/charts'
import type { PieChartProps, RingChartProps } from './pie-ring-props'
export interface PolarHost<Props> {
  readonly update: (props: Props) => void
  readonly destroy: () => void
}
export declare function mountPie(
  element: HTMLElement,
  props: PieChartProps,
  observe: (index: number | null) => void,
): PolarHost<PieChartProps>
export declare function mountRing(
  element: HTMLElement,
  props: RingChartProps,
  observe: (index: number | null) => void,
): PolarHost<RingChartProps>
export declare function pieScene(props: PieChartProps): ChartScene
export declare function ringScene(props: RingChartProps): ChartScene
export declare function ringCenterRadius(props: RingChartProps): number
