# yufu

Client-rendered Effect UI SPA (Elm architecture on Effect). Reference:
`https://ui.effect.website` and the source of that page in
`Effect-TS/ui/examples/launch`.

## Project Notes

- `@tom/yufu` runs on port 3002.
- `src/main.ts` holds the single Component: its Schema, update and view.
- `src/entry.ts` mounts it on the browser host with the DevTools layer.
- Tests live in `src/__tests__` and drive `HtmlScene` with `it.effect`.
- Styling is StyleX (`src/styles.stylex.ts`); both Vite and Vitest load
  `stylex.vite(stylexOptions)` from `@tom/ui/stylex.config`.
- `src/routes.ts` owns the typed routes: home, manga index, manga reader,
  visuals and a catch-all. `src/entry.ts` mounts with `BrowserRouter.layerHash`
  because the site is static hosting, and provides `BrowserHost.layer` for the
  document events and animation frames that mounts and subscriptions use.
- `src/visuals/` demonstrates Fluid controls, Bklit charts and Ramka at
  `/visuals`. The Fluid, charts and Ramka stylesheets are imported once in
  `src/entry.ts` after the StyleX module graph. StyleX is the only styling
  tool in this app.
- The manga reader signs in with GitHub through the adapter `/auth` proxy.
  `src/auth/session.ts` reads the session; `src/auth/sign-in.ts` starts OAuth.
- Private CBR/CBZ archives come from the adapter's `/manga/*` routes. CBZ is
  decoded with `fflate`; CBR uses `node-unrar-js` and a bundled WASM file.
- `@effect/ui`, `@effect/ui-kit` and `@effect/ui-devtools` are pinned to the
  verified Effect UI preview cohort (`22128c6`), which is not on npm yet. The
  cohort requires Effect 4.1.6, so this app declares that version directly;
  the rest of the monorepo stays on the 4.1.2 catalog entry that Alchemy needs.
  Update all three URLs together when re-pinning. The UI Kit keyboard patch and
  the `@effect/ui` override live in the root `pnpm-workspace.yaml`.
