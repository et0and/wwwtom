/* @license Ramka Effect UI port. MIT. Copyright (c) 2026 Artur Bień. */
import { Mount, UiSchema } from '@effect/ui'
import { Html } from '@effect/ui/html'
import { Effect, Queue, Schema, Stream } from 'effect'
import { attachMaximize } from './maximize-host.js'
import type { MaximizeFact } from './maximize-host.js'

export const Props = Schema.Struct({
  id: Schema.String,
  label: Schema.String,
  open: Schema.optionalKey(Schema.Boolean),
  openLabel: Schema.optionalKey(Schema.String),
  closeLabel: Schema.optionalKey(Schema.String),
  motion: Schema.optionalKey(Schema.Literals(['snapshot', 'live-content'])),
  viewTransition: Schema.optionalKey(
    Schema.Union([Schema.Boolean, Schema.Literals(['default', 'snappy', 'relaxed', 'spring'])]),
  ),
})
export const Model = Schema.Struct({
  open: Schema.Boolean,
  expanded: Schema.Boolean,
  phase: Schema.Literals(['Closed', 'Opening', 'Open', 'Closing']),
  generation: Schema.Natural,
})
export const Message = UiSchema.TaggedEnum({
  Opened: {},
  Dismissed: {},
  RequestedOpen: {},
  RequestedClose: {},
  Started: { generation: Schema.Natural, open: Schema.Boolean },
  LayoutCommitted: { generation: Schema.Natural, open: Schema.Boolean },
  Settled: { generation: Schema.Natural, open: Schema.Boolean },
  HostFailed: { generation: Schema.Natural, detail: Schema.String },
})
export const Event = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  OpenChanged: { open: Schema.Boolean },
  OpenChangeCompleted: { open: Schema.Boolean },
  Failed: { detail: Schema.String },
})

export const MaximizeMount = Mount.makeStream(
  'Ramka/Maximize',
  {
    args: {
      open: Schema.Boolean,
      motion: Props.fields.motion,
      viewTransition: Props.fields.viewTransition,
    },
  },
  (node: HTMLElement, initial, changes) =>
    Stream.callback<MaximizeFact | typeof Message.Type>((queue) =>
      Effect.gen(function* () {
        const resource = yield* Effect.acquireRelease(
          Effect.sync(() =>
            attachMaximize(node, (fact) => {
              Queue.offerUnsafe(queue, fact)
            }),
          ),
          (resource) => Effect.sync(() => resource.dispose()),
        )
        let open = false
        let generation = 0
        const reconcile = (state: typeof initial) =>
          Effect.sync(() => {
            if (open === state.open) return
            open = state.open
            generation += 1
            Queue.offerUnsafe(queue, Message.Started({ generation, open }))
            resource.reconcile({ ...state, generation })
          })
        yield* reconcile(initial)
        yield* Stream.runForEach(changes, reconcile).pipe(Effect.forkScoped)
      }),
    ),
)

/** The caller supplies one stable chart inside stage. Never branch content on open. */
export const Maximize = Html.component({
  name: 'RamkaMaximize',
  props: Props,
  model: Model,
  message: Message,
  events: Event,
  restore: false,
  shares: {
    value: ({ props, model }) => ({ open: props.open ?? model.open, expanded: model.expanded }),
    receives: ['RequestedOpen', 'RequestedClose'],
  },
}).make({
  init: () => ({ open: false, expanded: false, phase: 'Closed', generation: 0 }),
  update: ($, message) => {
    const accepted = $.props.open ?? $.model.open
    switch (message._tag) {
      case 'Opened':
      case 'RequestedOpen':
        if (accepted) return $.model
        return $.props.open === undefined
          ? $.evolve({ open: true }).emit(Event.RequestedOpen())
          : $.emit(Event.RequestedOpen())
      case 'Dismissed':
      case 'RequestedClose':
        if (!accepted) return $.model
        return $.props.open === undefined
          ? $.evolve({ open: false }).emit(Event.RequestedClose())
          : $.emit(Event.RequestedClose())
      case 'Started':
        if (message.open !== accepted || message.generation <= $.model.generation) return $.model
        return $.evolve({
          phase: message.open ? 'Opening' : 'Closing',
          generation: message.generation,
        }).emit(Event.OpenChanged({ open: message.open }))
      case 'LayoutCommitted':
        if (message.generation !== $.model.generation || message.open !== accepted) return $.model
        return $.evolve({ expanded: message.open })
      case 'Settled':
        if (message.generation !== $.model.generation || message.open !== accepted) return $.model
        return $.evolve({ expanded: message.open, phase: message.open ? 'Open' : 'Closed' }).emit(
          Event.OpenChangeCompleted({ open: message.open }),
        )
      case 'HostFailed':
        if (message.generation !== $.model.generation) return $.model
        return $.evolve({ open: false, expanded: false, phase: 'Closed' }).emit(
          Event.Failed({ detail: message.detail }),
        )
    }
  },
  parts: (p, model) => {
    const props = p.props
    const open = props.open ?? model.open
    return {
      open,
      expanded: model.expanded,
      phase: model.phase,
      root: p.part('div', (node) =>
        node
          .id(props.id)
          .attr('data-ramka-maximize', '')
          .onMount(
            MaximizeMount({
              open,
              ...(props.motion === undefined ? {} : { motion: props.motion }),
              ...(props.viewTransition === undefined
                ? {}
                : { viewTransition: props.viewTransition }),
            }),
          ),
      ),
      trigger: p.part('button', (node) =>
        node
          .attrs({
            type: 'button',
            'aria-label': props.openLabel ?? `Maximize ${props.label}`,
            'aria-haspopup': 'dialog',
            'aria-expanded': String(open),
            'aria-controls': `${props.id}-dialog`,
            'data-ramka-maximize-trigger': '',
          })
          .on('click', Message.Opened()),
      ),
      content: p.part('dialog', (node) =>
        node.id(`${props.id}-dialog`).attrs({
          'data-ramka-maximize-content': '',
          closedby: 'any',
          role: 'group',
          'aria-label': props.label,
          tabindex: '-1',
        }),
      ),
      close: p.part('button', (node) =>
        node
          .attrs({
            type: 'button',
            'data-ramka-maximize-close': '',
            autofocus: '',
            'aria-label': props.closeLabel ?? `Close ${props.label}`,
          })
          .on('click', Message.Dismissed()),
      ),
      stage: p.part('div', (node) =>
        node.attrs({
          'data-ramka-maximize-stage': '',
          'data-ramka-maximize-layout': model.expanded ? 'expanded' : 'inline',
        }),
      ),
    }
  },
})
export type { MaximizeState, MaximizeFact } from './maximize-host.js'
export type { MorphOptions } from './morph.js'
