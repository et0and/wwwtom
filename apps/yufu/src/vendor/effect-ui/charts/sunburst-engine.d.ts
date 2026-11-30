import type { SunburstChartProps, SunburstSnapshot } from './sunburst-props'
export declare const SUNBURST_DESCRIPTION: string
export declare function sunburstSnapshot(
  props: SunburstChartProps,
  focusId?: string | null,
  hoveredIndex?: number | null,
): SunburstSnapshot
export declare function sunburstGeometry(props: SunburstChartProps): {
  size: number
  paths: { id: string; d: string; fill: string }[]
}
export declare function mountSunburst(
  element: HTMLElement,
  initial: SunburstChartProps,
  observe: (snapshot: SunburstSnapshot) => void,
): {
  update(next: SunburstChartProps): void
  focus(id: string): void
  destroy(): void
}

export interface SunburstArc {
  readonly id: string
  readonly name: string
  readonly depth: number
  readonly value: number
  readonly categoryIndex: number
  readonly hasChildren: boolean
  readonly trail: ReadonlyArray<string>
  readonly parentId: string | null
  readonly a0: number
  readonly a1: number
  readonly arcIndex: number
  readonly color?: string | undefined
  readonly fill?: string | undefined
}
export type SunburstFocus = Pick<
  SunburstArc,
  'id' | 'name' | 'depth' | 'parentId' | 'categoryIndex' | 'a0' | 'a1'
>
export declare function buildSunburstArcs(data: SunburstChartProps['data']): {
  readonly arcs: ReadonlyArray<SunburstArc>
  readonly maxDepth: number
  readonly total: number
  readonly focusById: ReadonlyMap<string, SunburstFocus>
  readonly rootId: string
}
