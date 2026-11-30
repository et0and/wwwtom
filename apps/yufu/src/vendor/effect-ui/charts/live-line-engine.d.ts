import type { LiveLineFact, LiveLineProps } from './live-line-props'
export declare const mountLiveLine: (
  element: HTMLElement,
  props: LiveLineProps,
  notify: (fact: LiveLineFact) => void,
) => { update(props: LiveLineProps): void; destroy(): void }
