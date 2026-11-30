import type { ChartRendererHostOptions } from '@tanstack/charts'
import type { GaugeProps, GaugeEnterTransition } from './gauge-props'
export interface GaugeRow {
  readonly index: number
  readonly active: boolean
  readonly startAngle: number
  readonly endAngle: number
  readonly x1: number
  readonly x2: number
  readonly y1: number
  readonly y2: number
  readonly activeFill: string
  readonly trackFill: string
}
export interface GaugeHost {
  readonly update: (props: GaugeProps) => void
  readonly destroy: () => void
}
export declare const mountGauge: (
  container: HTMLElement,
  props: GaugeProps,
  uid: string,
) => GaugeHost
export declare const gaugeOptions: (
  props: GaugeProps,
  uid: string,
  animate: boolean,
) => ChartRendererHostOptions<GaugeRow, number, number>
export declare const gaugeLayout: (props: GaugeProps) => {
  readonly linear: boolean
  readonly rootClass: string
  readonly rootStyle: string
  readonly boxClass: string
  readonly boxStyle: string
  readonly wrapperClass: string
  readonly wrapperStyle: string
  readonly linearTrackClass: string
  readonly linearLayoutClass: string
  readonly linearClipClass: string
  readonly linearClipStyle: string
  readonly labelFirst: boolean
}
export declare const gaugeLabelClasses: (
  props: GaugeProps,
  arc: boolean,
) => { readonly outer: string; readonly inner: string }
export interface NotchEnter {
  readonly durationMs: number
  readonly easing: string
}
export declare const toNotchEnter: (transition?: GaugeEnterTransition) => NotchEnter
export declare const buildEnterCss: (enter: NotchEnter) => string
export declare const gaugeEntranceKey: (enter: NotchEnter) => string
export declare const notchEntranceClass: string
export declare const notchEntranceStyle: (
  enter: NotchEnter,
  index: number,
  active: boolean,
) => string
export declare const clampStagger: (scale: number) => number
