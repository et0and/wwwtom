import type { ChartScene } from '@tanstack/charts'
import type { SankeyChartProps } from './sankey-props'
export type SankeyFocus = {
  readonly kind: 'node' | 'link' | 'none'
  readonly index: number | null
}
export declare function mountSankey(
  element: HTMLElement,
  initial: SankeyChartProps,
  observe: (focus: SankeyFocus) => void,
): { update(next: SankeyChartProps): void; destroy(): void }
export declare function sankeyScene(props: SankeyChartProps): ChartScene
