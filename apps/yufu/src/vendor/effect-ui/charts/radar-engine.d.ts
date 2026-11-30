import type { ChartScene } from '@tanstack/charts'
import type { RadarProps } from './radar-props'
export declare const radarScene: (props: RadarProps) => ChartScene
export declare const mountRadar: (
  element: HTMLElement,
  initial: RadarProps,
  observe: (index: number | null) => void,
) => { update(props: RadarProps): void; destroy(): void }
