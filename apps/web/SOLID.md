# Solid Rules (apps/web, apps/sophie, apps/editor, packages/ui)

Solid 2.0. The removed 1.x API surface, `<For>` over `.map()`, `class` over
`className`, and two-arg `createEffect` are enforced by `conventions/*` in
`.oxlintrc.json`, so they are not repeated here.

- Components are setup functions: they run once, not per render.
- Reactive work lives in primitives (`createMemo`, `createEffect`, `<Show>`,
  `<For>`), never in the component body.
- Read a signal only inside a reactive context (JSX expression, effect, memo).
  `count()` — signals are functions.
- One signal per value. A single state object loses granularity.
- A plain derived function is enough for cheap derivations; `createMemo` only
  pays for expensive or frequently-read ones.
- `createEffect` is for side effects only — never write state from it. Return
  the cleanup from the effect callback.
- `onSettled` for mount work; refs connect after render, so read them there.
- Do not destructure props; read `props.x`.
- Boolean attributes take the strings `"true"` / `"false"`.
- `onClick` for delegated handlers, `on:click` for native listeners that need
  `stopPropagation`, capture or passive.
- Writes commit asynchronously. Assert state with `vi.waitFor`, never
  immediately after the action.
