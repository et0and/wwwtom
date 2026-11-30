import type { GuideResources } from './guide-resource-view'
import type { ChartScene } from '@tanstack/charts'
import type { BarChartProps, ComposedChartProps } from './bar-composed-props'
import type { CartesianFact } from './bar-composed-props'
export declare function cartesianScene(kind: 'bar', props: BarChartProps): ChartScene
export declare function cartesianScene(kind: 'composed', props: ComposedChartProps): ChartScene
export declare function mountCartesian(
  kind: 'bar',
  element: HTMLElement,
  props: BarChartProps,
  panel?: HTMLElement,
  notify?: (fact: CartesianFact) => void,
): { update(props: BarChartProps): void; destroy(): void }
export declare function mountCartesian(
  kind: 'composed',
  element: HTMLElement,
  props: ComposedChartProps,
  panel?: HTMLElement,
  notify?: (fact: CartesianFact) => void,
): { update(props: ComposedChartProps): void; destroy(): void }
export declare function cartesianTooltipRows(
  kind: 'bar' | 'composed',
  props: BarChartProps | ComposedChartProps,
  row: Readonly<Record<string, string | number | null>>,
  includeMissing?: boolean,
): ReadonlyArray<{ readonly color: string; readonly label: string; readonly value: number }>
export declare function cartesianFrame(
  kind: 'bar' | 'composed',
  props: BarChartProps | ComposedChartProps,
): {
  guideResources: GuideResources
  scene: ChartScene
  scope: string
  frontCss: string
  pulseCss: string
  pulseClips: ReadonlyArray<{ id: string; className: string; path: string }>
  categories: ReadonlyArray<string>
  labelXs: ReadonlyArray<number>
  categoryStarts: ReadonlyArray<number>
  bandWidth: number
  margin: { top: number; right: number; bottom: number; left: number }
}
export declare function cartesianSquareGradients(props: BarChartProps): ReadonlyArray<{
  id: string
  baseline: number
  top: number
  stops: ReadonlyArray<{ offset: number; color: string }>
}>
