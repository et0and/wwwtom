/* @license Ramka Effect UI port. MIT. Copyright (c) 2026 Artur Bień. */
import { Option } from 'effect'
import type { Model } from './protocol.js'
import { minZoom, maxZoom } from './state.js'
import { resolveViewTransitionTiming } from '../morph/vt-timing.js'

/** Pure DOM contract shared by the native parts; browser resources consume these markers. */
export function galleryParts(
  model: Model,
  labels: {
    readonly label: string
    readonly carouselLabel: string
    readonly thumbnailsLabel?: string
    readonly closeLabel?: string
    readonly previousLabel?: string
    readonly nextLabel?: string
    readonly zoomInLabel?: string
    readonly zoomOutLabel?: string
  },
) {
  const present =
    model.phase === 'Preparing' ||
    model.phase === 'Opening' ||
    model.phase === 'Open' ||
    (model.phase === 'Closing' && (model.open || model.retainedPortal))
  const preparing =
    model.phase === 'Preparing' || (model.phase === 'Closing' && model.retainedPortal)
  const parked = !present
  const hidden = preparing || parked
  const timing = resolveViewTransitionTiming(model.options.viewTransition)
  const minimum = minZoom(model)
  const maximum = maxZoom(model)
  const target = Option.getOrUndefined(model.zoomAnimationTarget)
  const zoomProgress = Math.max(
    0,
    Math.min(1, (model.zoom - minimum) / Math.max(0.01, Math.min(maximum, minimum + 1) - minimum)),
  )
  const zoomed = zoomProgress > 0 || (target !== undefined && target.changesZoom)
  const pulling =
    model.open &&
    model.phase !== 'Closing' &&
    model.pullActive &&
    Option.isNone(model.pullAnimation)
  const pullSnapping = Option.isSome(model.pullAnimation)
  const direction = model.options.dir === undefined ? {} : { dir: model.options.dir }
  const action = (name: string) => ({ 'data-ramka-action': name })
  const flag = (name: string, enabled: boolean) => (enabled ? { [name]: '' } : {})
  const control = (identity: string, name: string, disabled: boolean, label: string) => ({
    type: 'button',
    [identity]: '',
    ...flag('data-disabled', disabled),
    ...action(name),
    disabled: disabled ? '' : undefined,
    'aria-label': label,
  })
  return {
    present,
    preparing,
    parked,
    portal: {
      'data-ramka-portal': '',
      ...direction,
      style: `--lightbox-vt-duration:${timing.duration}ms;--lightbox-vt-easing:${timing.cssEasing};--lightbox-vt-root-easing:${timing.cssRootEasing};${hidden ? 'visibility:hidden;pointer-events:none;' : ''}`,
    },
    content: {
      id: `${model.id}-content`,
      'data-ramka-content': '',
      role: 'dialog',
      ...direction,
      ...flag(model.open ? 'data-open' : 'data-closed', true),
      ...(hidden ? { 'aria-hidden': 'true', inert: '' } : { 'aria-modal': 'true', tabindex: '-1' }),
      'aria-label': labels.label,
      ...flag('data-pulling', pulling),
      ...flag('data-pull-snapping', pullSnapping),
      ...flag('data-pull-dismissing', model.phase === 'Closing' && model.pullActive),
      ...flag('data-zooming', model.gestureZooming),
      ...flag('data-zoomed', zoomed),
      style: `--lightbox-pull-progress:${pullSnapping ? 0 : model.pullProgress};${zoomed ? `--lightbox-zoom-progress:${zoomProgress};` : ''}${Option.isSome(model.pullAnimation) ? `--lightbox-pull-snap-duration:${model.pullAnimation.value.duration}ms;--lightbox-pull-snap-easing:${model.pullAnimation.value.easing};` : ''}${hidden ? 'visibility:hidden;pointer-events:none;' : ''}`,
    },
    backdrop: {
      'data-ramka-backdrop': '',
      'aria-hidden': 'true',
      inert: parked ? '' : undefined,
      ...flag(model.open ? 'data-open' : 'data-closed', true),
      ...flag('data-pulling', pulling),
      ...flag('data-pull-snapping', pullSnapping),
      ...action('close'),
      ...(hidden ? { style: 'visibility:hidden;pointer-events:none;' } : {}),
    },
    close: control('data-ramka-close', 'close', false, labels.closeLabel ?? 'Close'),
    previous: control(
      'data-ramka-previous',
      'previous',
      !model.options.loop && model.index <= 0,
      labels.previousLabel ?? 'Previous',
    ),
    next: control(
      'data-ramka-next',
      'next',
      !model.options.loop && model.index >= model.items.length - 1,
      labels.nextLabel ?? 'Next',
    ),
    zoomIn: control(
      'data-ramka-zoom-in',
      'zoom-in',
      !model.hasZoom || (target?.zoom ?? model.zoom) >= maximum,
      labels.zoomInLabel ?? 'Zoom in',
    ),
    zoomOut: control(
      'data-ramka-zoom-out',
      'zoom-out',
      !model.hasZoom || (target?.zoom ?? model.zoom) <= minimum,
      labels.zoomOutLabel ?? 'Zoom out',
    ),
    stage: { 'data-ramka-stage': '' },
    slides: {
      'data-ramka-slides': '',
      'data-active-index': String(model.index),
      'data-direction': model.direction,
      'data-orientation': 'horizontal',
      ...direction,
      ...flag('data-ssr-shift', model.initialPaint),
      ...(model.initialPaint
        ? {
            style: `--lightbox-ssr-index:${model.index};--lightbox-ssr-shift-sign:${model.options.dir === 'rtl' ? 1 : -1};`,
          }
        : {}),
      role: 'group',
      'aria-label': labels.carouselLabel,
      'aria-roledescription': 'carousel',
    },
    counter: { 'data-ramka-counter': '', 'aria-live': 'polite', 'aria-atomic': 'true' },
    caption: {
      'data-ramka-caption': '',
      'aria-live': 'polite',
      'aria-atomic': 'true',
      ...flag('data-has-caption', model.items[model.index]?.caption !== undefined),
    },
    thumbnailStrip: {
      'data-ramka-thumbnail-strip': '',
      ...flag('data-scrubbing', model.thumbnailScrubbing),
      ...flag('data-positioned', model.thumbnailPositioned),
    },
    thumbnailGroup: (id = `${model.id}-thumbnail-group-0`, strip = false) => ({
      'data-ramka-thumbnail-group': '',
      'data-ramka-group-id': id,
      ...flag('data-ramka-thumbnail-strip-track', strip),
      ...flag('data-focus-within', model.focusedThumbnailGroup === id),
      role: 'tablist',
      'aria-orientation': 'horizontal',
      ...direction,
      'aria-label': labels.thumbnailsLabel ?? labels.carouselLabel,
    }),
    trigger: (
      index: number,
      id = `${model.id}-trigger-${index}`,
      crossfade?: 'open' | 'close' | 'both',
      overflowItemIds?: readonly string[],
    ) => {
      const active = model.open && index === model.index
      const morphTargetIndex =
        model.options.morphTo === 'origin'
          ? model.origin
          : model.options.morphTo === 'closest'
            ? (model.triggers.find((trigger) => trigger.id === model.morphTargetId)?.index ??
              model.index)
            : model.index
      return {
        type: 'button',
        id,
        'data-ramka-trigger': '',
        'data-index': String(index),
        'aria-haspopup': 'dialog',
        'aria-expanded': String(model.open && id === model.triggerId),
        ...(model.open ? { 'aria-controls': `${model.id}-content` } : {}),
        ...flag('data-popup-open', model.open),
        ...flag('data-active', active),
        ...flag(
          'data-morph-target',
          model.initialPaint
            ? active && model.options.morphTo !== 'origin'
            : model.open &&
                (model.morphTargetId ? id === model.morphTargetId : index === morphTargetIndex),
        ),
        ...(crossfade === undefined ? {} : { 'data-crossfade': crossfade }),
        ...(overflowItemIds?.length
          ? {
              'data-ramka-overflow-item-ids': overflowItemIds
                .map((id) => JSON.stringify(id))
                .join('\n'),
            }
          : {}),
        ...action('open'),
        'data-ramka-index': String(index),
        'data-ramka-trigger-id': id,
      }
    },
    slide: (index: number) => ({ 'data-ramka-slide': '', 'data-index': String(index) }),
    item: (index: number, label = `${index + 1} / ${model.items.length}`) => ({
      id: `${model.id}-panel-${index}`,
      'data-ramka-item': '',
      'data-index': String(index),
      ...flag('data-active', index === model.index),
      ...flag('data-ssr-active', index === model.index && model.initialPaint),
      ...(model.hasThumbnails
        ? { role: 'tabpanel', 'aria-labelledby': `${model.id}-tab-${index}` }
        : { role: 'group' }),
      'aria-label': label,
      'aria-hidden': String(index !== model.index),
      inert: index !== model.index ? '' : undefined,
    }),
    itemVisible: (
      index: number,
      preload = model.options.preload === 'all' ? Infinity : (model.options.preload ?? 1),
    ) => {
      const linear = Math.abs(index - model.index)
      return (
        (model.options.loop && model.items.length
          ? Math.min(linear, model.items.length - linear)
          : linear) <= preload
      )
    },
    media: (index: number) => {
      const item = model.items[index]
      const width = item?.width,
        height = item?.height
      const fit = width !== undefined && height !== undefined && width > 0 && height > 0
      return {
        'data-ramka-media': '',
        ...flag('data-placeholder', model.placeholderIndices.includes(index)),
        ...(fit
          ? {
              'data-width': String(width),
              'data-height': String(height),
              style: `width:min(100cqw, calc(100cqh * ${width / height}));aspect-ratio:${width} / ${height};`,
            }
          : {}),
      }
    },
    zoom: (index: number) => {
      const active = index === model.index
      const restingMin = Math.max(
        0.1,
        model.items[index]?.zoom?.minZoom ?? model.options.minZoom ?? 1,
      )
      const zoom = active ? (target?.zoom ?? model.zoom) : restingMin
      return {
        'data-ramka-zoom': '',
        ...flag('data-zoom', zoom > 1),
        ...flag('data-dragging', active && model.dragging),
        style: `touch-action:${zoom > restingMin ? 'none' : 'pan-x pan-y'};`,
      }
    },
    transform: (index: number) => ({
      'data-lightbox-transform': '',
      style: `transform:scale(${index === model.index ? model.zoom : Math.max(0.1, model.items[index]?.zoom?.minZoom ?? model.options.minZoom ?? 1)}) translate(${index === model.index ? model.x : 0}px, ${index === model.index ? model.y : 0}px);will-change:${index === model.index ? 'transform' : 'auto'};`,
    }),
    thumbnail: (index: number, label = `${index + 1} / ${model.items.length}`) => ({
      type: 'button',
      role: 'tab',
      id: `${model.id}-tab-${index}`,
      'data-ramka-thumbnail': '',
      'data-index': String(index),
      ...flag('data-active', index === model.index),
      'aria-controls': `${model.id}-panel-${index}`,
      'aria-selected': String(index === model.index),
      tabindex: String(index === model.index ? 0 : -1),
      'aria-label': label,
      ...action('navigate'),
      'data-ramka-index': String(index),
      'data-ramka-source': 'thumbnail',
    }),
  }
}
