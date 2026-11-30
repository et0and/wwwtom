/* @license Ramka Effect UI port. MIT. Copyright (c) 2026 Artur Bień. */
import { Mount } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Option, Queue, Schema, Stream } from 'effect'
import { Config, Event, Message, Model } from './protocol.js'
import { Environment } from './environment.js'
import { attachGallery } from './runtime.js'
import { initialModel, reduce } from './reducer.js'
import { galleryParts } from './parts.js'

export const LightboxProps = Schema.Struct({
  ...Config.fields,
  label: Schema.String,
  carouselLabel: Schema.String,
  closeLabel: Schema.optionalKey(Schema.String),
  previousLabel: Schema.optionalKey(Schema.String),
  nextLabel: Schema.optionalKey(Schema.String),
  zoomInLabel: Schema.optionalKey(Schema.String),
  zoomOutLabel: Schema.optionalKey(Schema.String),
  thumbnailsLabel: Schema.optionalKey(Schema.String),
})
export interface LightboxProps extends Schema.Schema.Type<typeof LightboxProps> {}

/** One owner, one scoped physical resource; model acknowledgements cross its native DOM boundary. */
export const ObserveGallery = Mount.makeStream(
  'Ramka/Lightbox',
  { args: { config: Config } },
  (node: HTMLElement, _initial, changes) =>
    Stream.callback<typeof Message.Type>((queue) =>
      Effect.gen(function* () {
        const environment = yield* Effect.serviceOption(Environment)
        yield* Effect.acquireRelease(
          Effect.sync(() =>
            attachGallery(
              node,
              Option.isSome(environment) ? environment.value.forInstance(_initial.config.id) : {},
              (message) => {
                Queue.offerUnsafe(queue, message)
              },
            ),
          ),
          (release) => Effect.sync(release),
        )
        yield* Stream.runForEach(changes, ({ config }) =>
          Queue.offer(queue, Message.Configured({ config })),
        ).pipe(Effect.forkScoped)
      }),
    ),
)

/** Headless native parts. Keep Portal inside root in the view: the scoped host owns physical placement. */
export const Lightbox = Html.component({
  name: 'RamkaLightbox',
  props: LightboxProps,
  model: Model,
  message: Message,
  events: Event,
  restore: false,
  shares: {
    value: ({ model }) => ({ open: model.open, index: model.index, zoom: model.zoom }),
    receives: [
      'RequestedOpen',
      'RequestedClose',
      'RequestedNavigate',
      'RequestedNext',
      'RequestedPrevious',
      'RequestedZoom',
      'RequestedZoomIn',
      'RequestedZoomOut',
      'RequestedZoomReset',
      'InformedOfOpen',
      'InformedOfValue',
      'InformedOfControl',
      'InformedOfItems',
      'InformedOfOptions',
    ],
  },
}).make({
  init: ($) => initialModel($.props),
  update: ($, message) => {
    const result = reduce($.model, message)
    const next = $.set(result.model)
    return result.outMessage === undefined ? next : next.emit(result.outMessage)
  },
  parts: (p, model) => {
    const props = p.props
    const parts = galleryParts(model, props)
    return {
      model,
      open: model.open,
      index: model.index,
      phase: model.phase,
      present: parts.present,
      itemVisible: parts.itemVisible,
      root: p.part('div', (node) =>
        node
          .attrs({
            id: `${model.id}-root`,
            'data-ramka-root': '',
            'data-ramka-container': '__inline__',
            'data-ramka-model': JSON.stringify(Schema.encodeSync(Model)(model)),
          })
          .onMount(ObserveGallery({ config: props })),
      ),
      portal: p.part('div', (node) => node.attrs(parts.portal)),
      content: p.part('dialog', (node) =>
        node.attrs(parts.content).modal(model.open).on('cancel', Message.Dismissed()),
      ),
      backdrop: p.part('div', (node) => node.attrs(parts.backdrop)),
      close: p.part('button', (node) => node.attrs(parts.close)),
      previous: p.part('button', (node) => node.attrs(parts.previous)),
      next: p.part('button', (node) => node.attrs(parts.next)),
      zoomIn: p.part('button', (node) => node.attrs(parts.zoomIn)),
      zoomOut: p.part('button', (node) => node.attrs(parts.zoomOut)),
      stage: p.part('div', (node) => node.attrs(parts.stage)),
      slides: p.part('div', (node) => node.attrs(parts.slides)),
      counter: p.part('div', (node) => node.attrs(parts.counter)),
      caption: p.part('div', (node) => node.attrs(parts.caption)),
      thumbnailStrip: p.part('div', (node) => node.attrs(parts.thumbnailStrip)),
      thumbnailGroup: (id?: string) =>
        p.part('div', (node) => node.attrs(parts.thumbnailGroup(id))),
      thumbnailStripTrack: (id?: string) =>
        p.part('div', (node) => node.attrs(parts.thumbnailGroup(id, true))),
      trigger: (
        index: number,
        id?: string,
        crossfade?: 'open' | 'close' | 'both',
        overflowItemIds?: readonly string[],
      ) =>
        p.part('button', (node) =>
          node.attrs(parts.trigger(index, id, crossfade, overflowItemIds)),
        ),
      openAt: (index: number) =>
        p.part('button', (node) =>
          node
            .attrs({ type: 'button', 'aria-haspopup': 'dialog' })
            .on('click', Message.RequestedOpen({ index })),
        ),
      slide: (index: number) => p.part('div', (node) => node.attrs(parts.slide(index))),
      item: (index: number, label?: string) =>
        p.part('div', (node) => node.attrs(parts.item(index, label))),
      media: (index: number) => p.part('div', (node) => node.attrs(parts.media(index))),
      zoom: (index: number) => p.part('div', (node) => node.attrs(parts.zoom(index))),
      transform: (index: number) => p.part('div', (node) => node.attrs(parts.transform(index))),
      thumbnail: (index: number, label?: string) =>
        p.part('button', (node) => node.attrs(parts.thumbnail(index, label))),
    }
  },
})
export {
  Event as LightboxEvent,
  Message as LightboxMessage,
  Model as LightboxModel,
  Config as LightboxConfig,
  Options as LightboxOptions,
  ItemDefinition as LightboxItem,
  NavigationSource,
} from './protocol.js'
export {
  Environment as LightboxEnvironment,
  environmentLayer,
  defaultEnvironmentLayer,
} from './environment.js'
export type { HostOptions as LightboxHostOptions } from './environment.js'
