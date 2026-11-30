import type { GuideResources } from './guide-resource-view'
import type { DomChartDefinition, ChartScene } from '@tanstack/charts'
import type {
  ChartPoint,
  TimeSeriesDefinition,
  TimeSeriesProps,
  TimeSeriesFact,
} from './time-series-props'
export type EnginePoint = ChartPoint
export type EngineSeries = TimeSeriesDefinition
export type EngineConfiguration = Omit<TimeSeriesProps, 'data'>
export declare const definition: (
  rows: ReadonlyArray<EnginePoint>,
  config: EngineConfiguration,
) => DomChartDefinition<EnginePoint, Date, number>
export declare const timeSeriesFrame: (props: TimeSeriesProps) => {
  scene: ChartScene
  guideResources: GuideResources
}
export declare const timeSeriesScene: (props: TimeSeriesProps) => ChartScene
export declare const timeSeriesScope: (id: string) => string
export declare function mountTimeSeries(
  element: HTMLElement,
  props: TimeSeriesProps,
  panel: HTMLElement,
  notify: (fact: TimeSeriesFact) => void,
): { update(props: TimeSeriesProps): void; destroy(): void }
