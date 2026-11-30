import type { ChartScene } from '@tanstack/charts'
import type { FunnelChartProps } from './funnel-props'
export interface FunnelHost {
  readonly update: (props: FunnelChartProps) => void
  readonly destroy: () => void
}
export declare function mountFunnel(
  element: HTMLElement,
  props: FunnelChartProps,
  observe: (index: number | null) => void,
): FunnelHost
export declare function funnelScene(props: FunnelChartProps): ChartScene
export declare function funnelHoverVars(
  layers: number,
  horizontal: boolean,
  pop: (layer: number, layers: number) => number,
): Readonly<Record<string, string | number>>
export declare function funnelEntranceVars(input: {
  readonly horizontal: boolean
  readonly staggerDelaySec: number
  readonly durationSec: number
  readonly ease: ReadonlyArray<number> | undefined
}): Readonly<Record<string, string | number>>
export declare function funnelStageCss(id: string, stages: number, layers: number): string
export declare function popExtra(layer: number, layers: number): number
