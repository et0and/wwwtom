# yufu

Client-rendered Effect UI SPA (Elm architecture on Effect). Reference:
`https://ui.effect.website` and the source of that page in
`Effect-TS/ui/examples/launch`.

## Project Notes

- `@tom/yufu` runs on port 3002.
- `src/routes.ts` holds the `AppRoute` union; `src/main.ts` is the routed root
  with its Schema, update and view. `src/pages` holds one component per page
  (`HomePage`, `ShaderPage`, `NotFoundPage`).
- `src/shader` holds the preset table and the WebGL2 fragment-shader mount:
  `presets.ts` owns the GLSL sources and parameter ranges, `RenderShader.ts`
  owns the canvas renderer.
- `src/home/chip.ts` generates deterministic black-and-white chip floorplan
  SVG artwork from the local time, timezone, user agent and day. The homepage
  generates four variants and cycles them every ten seconds.
- `src/ui/uicontext` is a vendored upstream subset of
  [checkfu/uicontext](https://github.com/checkfu/uicontext); do not edit it.
  See its `README.md` for the upstream commit and local adaptations.
- `src/entry.ts` mounts the root on the browser host with the Router and the
  DevTools layer.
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
