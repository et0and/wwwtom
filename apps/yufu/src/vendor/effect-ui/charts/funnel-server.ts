import type { Html } from '@effect/ui/html'
import {
  funnelScene,
  funnelEntranceVars,
  funnelHoverVars,
  funnelStageCss,
  popExtra,
} from './funnel-engine.js'
import type { FunnelChartProps } from './funnel-props'
import { serverScene } from './server-scene'

export function funnelServer<M>(h: Html.H<M>, props: FunnelChartProps) {
  if (props.data.length === 0) return []
  const horizontal = props.orientation !== 'vertical'
  return h.div
    .attrs({
      'data-bkm-chart': 'funnel',
      'data-slot': 'chart',
      'data-bkm-funnel-id': encodeURIComponent(props.id),
      class: `relative select-none w-full ${props.className ?? ''}`,
    })
    .style({
      aspectRatio: horizontal ? '2.2' : String(1 / 1.8),
      ...funnelHoverVars(Math.max(1, props.layers ?? 3), horizontal, popExtra),
      ...funnelEntranceVars({
        horizontal,
        durationSec: props.enterTransition?.duration ?? 1.1,
        ease: Array.isArray(props.enterTransition?.ease) ? props.enterTransition.ease : undefined,
        staggerDelaySec: props.staggerDelay ?? 0.12,
      }),
      ...props.style,
    })
    .children(
      h.el('style').children(funnelStageCss(props.id, props.data.length, props.layers ?? 3)),
      serverScene(h, funnelScene(props), props.id, props.ariaLabel ?? 'Funnel chart').attrs({
        'aria-description': props.ariaDescription,
      }),
    )
}
