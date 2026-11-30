import type { ChartScene } from '@tanstack/charts'
import type { CandlestickProps } from './candlestick-props'
export declare const candlestickScene: (props: CandlestickProps) => ChartScene
export declare const mountCandlestick: (
  surface: HTMLElement,
  initial: CandlestickProps,
  panel?: HTMLElement,
  observe?: (index: number | null) => void,
) => {
  update(props: CandlestickProps): void
  destroy(): void
}
