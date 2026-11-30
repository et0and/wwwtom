# yufu

Client-rendered Effect UI SPA (Elm architecture on Effect) for the
YUFUGUMI HOLDINGS corporate surface. Reference for the Effect UI APIs:
`https://ui.effect.website` and the source of that page in
`Effect-TS/ui/examples/launch`. Visual reference for the monochrome
table layout: `https://remilia.org`.

The visual language is paper white, one black ink, 12px bold grotesk
type, 1px cell rules, a 720px centered column, inverted black-on-white
hover, halftone texture, and dense bilingual corporate labels. Keep it
fully monochrome: no color accents, no dark mode. The voice is a faux
corporate manifesto shaped by Zizek's big Other, Mark Fisher's cancelled
future, and early CCRU hyperstition. Keep the routes and the manga reader
intact when changing the surface.

## Effect UI discipline

- Extend the strictest TypeScript settings in `tsconfig.json`.
- Ban casting, `// @ts-ignore`, and `throw` in source code.
- Use one handler per message tag. No catch-all handlers.
- Keep Model as plain Schema data. Validate incoming data at boundaries
  with Schema.
- Keep I/O in Commands only. Every typed failure becomes a message at an
  explicit Effect boundary.

## Project Notes

- `@tom/yufu` runs on port 3002.
- `src/main.ts` holds the Home and Exam Components. `src/passport/PassportPage.ts`
  holds the NYAA passport application.
- `src/entry.ts` mounts it on the browser host with the DevTools layer.
- Tests live in `src/__tests__` and drive `HtmlScene` with `it.effect`.
- Styling is StyleX (`src/styles.stylex.ts`); both Vite and Vitest load
  `stylex.vite(stylexOptions)` from `@tom/ui/stylex.config`.
- `src/routes.ts` owns the typed routes: home, manga index, manga reader,
  passport application, entrance exam and a catch-all. `src/entry.ts` mounts
  with `BrowserRouter.layerHash` because the site is static hosting.
- `src/i18n/stringsdict.ts` is the single source for en, ja, ko, zh-Hans and
  zh-Hant. The App owns the locale and passes it to each page as props.
- The manga reader signs in with GitHub through the adapter `/auth` proxy.
  `src/auth/session.ts` reads the session; `src/auth/sign-in.ts` starts OAuth.
- Private CBR/CBZ archives come from the adapter's `/manga/*` routes. CBZ is
  decoded with `fflate`; CBR uses `node-unrar-js` and a bundled WASM file.
- `@effect/ui`, `@effect/ui-kit` and `@effect/ui-devtools` are pinned to one
  snapshot build of Effect UI, which is in public preview and not on npm yet.
  The snapshot requires Effect 4.1.4, so this app declares that version
  directly; the rest of the monorepo stays on the 4.1.2 catalog entry that
  Alchemy needs. Update all three URLs together when re-pinning.
