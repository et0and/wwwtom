# yufu

Client-rendered Effect UI SPA (Elm architecture on Effect). Reference:
`https://ui.effect.website` and its source in `Effect-TS/ui/examples/launch`.

- `src/routes.ts` holds the `AppRoute` union; `src/main.ts` is the routed root
  and `src/pages` holds one component per page (`HomePage`, `ShaderPage`,
  `NotFoundPage`).
- `src/shader` holds the preset table and the WebGL2 renderer;
  `src/home/quotes.ts` holds the quotes the homepage advances through on each
  reload.
- `src/entry.ts` mounts the root on the browser host with the Router and the
  DevTools layer.
- `src/ui/uicontext` is a vendored upstream subset of
  [checkfu/uicontext](https://github.com/checkfu/uicontext); do not edit it.
  See its `README.md` for the upstream commit and local adaptations.
- Styling is StyleX (`src/styles.stylex.ts`); both Vite and Vitest load
  `stylex.vite(stylexOptions)` from `@tom/ui/stylex.config`.
- Tests drive `HtmlScene` under `Effect.runPromise`.
- `@effect/ui`, `-kit` and `-devtools` are one public-preview snapshot that
  needs `effect@4.1.4`, declared in this app only. Re-pin all three URLs
  together; `@tom/workflows` tests the parity.
