import type { ChartScene } from '@tanstack/charts'
import type {
  ChoroplethChartProps,
  ChoroplethObservation,
  ChoroplethGeometry,
} from './choropleth-props'
export declare function choroplethScene(props: ChoroplethChartProps): ChartScene
export declare function mountChoropleth(
  element: HTMLElement,
  initial: ChoroplethChartProps,
  observe: (event: ChoroplethObservation) => void,
): { update(props: ChoroplethChartProps): void; destroy(): void }

export declare function choroplethProjection(
  props: ChoroplethChartProps,
  viewport: { readonly width: number; readonly height: number },
): {
  readonly featurePaths: ReadonlyArray<string | null>
  readonly projectPoint: (point: readonly [number, number]) => [number, number] | null
  readonly unprojectPoint: (point: readonly [number, number]) => [number, number] | null
  readonly featurePath: (index: number) => string | undefined
  readonly geometryPath: (geometry: ChoroplethGeometry) => string | null
}
