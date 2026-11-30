import type { ChartScene } from '@tanstack/charts'
import type { ScatterProps } from './scatter-props'
interface Gradient {
  readonly id: string
  readonly from: string
  readonly to: string
  readonly y1: number
}
export declare const scatterScene: (props: ScatterProps) => {
  scene: ChartScene
  paint: { readonly gradients: ReadonlyArray<Gradient> } | undefined
  css: string
}
export declare const mountScatter: (
  surface: HTMLElement,
  initial: ScatterProps,
  panel?: HTMLElement,
  observe?: (index: number | null) => void,
) => { update(props: ScatterProps): void; destroy(): void }
