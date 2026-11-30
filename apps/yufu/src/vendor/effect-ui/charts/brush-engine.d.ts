import type { ChartScene } from '@tanstack/charts'
import type { BrushFact, BrushProps } from './brush-props'
import type { GuideResources } from './guide-resource-view'
export declare const brushFrame: (props: BrushProps) => {
  scene: ChartScene
  guideResources: GuideResources
}
export declare const mountBrush: (
  element: HTMLElement,
  props: BrushProps,
  observe: (fact: BrushFact) => void,
) => { update(props: BrushProps): void; destroy(): void }
