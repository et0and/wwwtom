# yufu

Client-rendered Effect UI SPA (Elm architecture on Effect). Reference:
`https://ui.effect.website` and its source in `Effect-TS/ui/examples/launch`.

- `src/main.ts` holds the single Component: its Schema, update and view.
- `src/entry.ts` mounts it on the browser host with the DevTools layer.
- Tests drive `HtmlScene` under `Effect.runPromise`.
- `@effect/ui`, `-kit` and `-devtools` are one public-preview snapshot that
  needs `effect@4.1.4`, declared in this app only. Re-pin all three URLs
  together; `@tom/workflows` tests the parity.
