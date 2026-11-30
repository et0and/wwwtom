import type { ChartScene } from '@tanstack/charts'
import type { HeatmapChartProps } from './heatmap-props'
export declare function mountHeatmap(
  element: HTMLElement,
  initial: HeatmapChartProps,
  observe: (index: number | null) => void,
): { update(next: HeatmapChartProps): void; destroy(): void }
export declare function heatmapScene(props: HeatmapChartProps): ChartScene
