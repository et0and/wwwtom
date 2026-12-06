# yufu

Client-rendered Effect UI SPA (Elm architecture on Effect). Reference:
`https://ui.effect.website` and the source of that page in
`Effect-TS/ui/examples/launch`.

## Project Notes

- `@tom/yufu` runs on port 3002.
- `src/main.ts` holds the single Component: its Schema, update and view.
- `src/entry.ts` mounts it on the browser host with the DevTools layer.
- Tests live in `src/__tests__` and drive `HtmlScene` under `Effect.runPromise`.
- Styling is StyleX (`src/styles.stylex.ts`); both Vite and Vitest load
  `stylex.vite(stylexOptions)` from `@tom/ui/stylex.config`.
- `@effect/ui`, `@effect/ui-kit` and `@effect/ui-devtools` are pinned to one
  snapshot build of Effect UI, which is in public preview and not on npm yet.
  The snapshot requires Effect 4.1.4, so this app declares that version
  directly; the rest of the monorepo stays on the 4.1.2 catalog entry that
  Alchemy needs. The snapshot packages and `effect@4.1.4` sit in
  `minimumReleaseAgeExclude` because they are not on the registry. Update all
  three URLs together when re-pinning.
