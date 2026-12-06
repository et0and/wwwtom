# wwwtom

pnpm + Turborepo monorepo: tom.so, sophie.st, api.tom.so.
Smallest correct change, follow local patterns, verify before handoff.
Improve existing code; avoid new abstractions.

## Shape

- `apps/web` — Solid 2.0 + Vite (Start mode, no SolidStart package), Workers. Posts and works come from are.na master channels (`@tom/arena/content`, adapter `/content/arena/*`, proxied to the api). Solid rules: `apps/web/AGENTS.md`.
- `apps/sophie` — Solid 2.0 SSR blog for sophie.st (posts, categories, editable About). Same Solid rules.
- `apps/editor` — Solid 2.0 Vite SPA (Tiptap CMS for Sophie Camus via `VITE_SOPHIE`/`VITE_AUTH_PROVIDER`), Cloudflare Website. Tom's editor is retired; the app serves Sophie. Same Solid rules.
- `apps/yufu` — Effect UI SPA (Elm architecture on Effect). Reference: https://ui.effect.website.
- `apps/api` — Elysia (`CloudflareAdapter`) + Effect, Workers. Serves Tom + Sophie tenants via `TENANT`, and owns are.na reads on its token-gated `/internal/arena/*` routes.
- `apps/adapter` — fediverse adapter, Elysia + Effect, Workers. Same tenant split; proxies are.na reads to the api over the `API` service binding.
- `apps/simulator` — dev-only Elysia/Effect tooling (tsx).
- `packages/*` — ui (TomUI components + OG templates; design rules: `packages/ui/src/AGENTS.md`), utils, types, db, arena, schemas, constants, workflows (GitHub Actions YAML generator; definitions: `packages/workflows/src/definitions`).
- `infra` — Alchemy 2.0.0-beta.85 + Effect 4.1.2 stacks: shared, turbo, api, adapter, web, sophie, yufu, storybook. `preview` owns the consolidated PR comment and deploys last, after every host it links is live; a failed redeploy rewrites the same comment as failed. The retired Tom editor stack stays only so `destroy:editor` can tear it down.

## Working rules

- one function unless composable/reusable
- reach for core Effect APIs (`Crypto`, `Random`, `Option`, `Result`, `Schema.is`,
  `Match`) before hand-rolling the same thing
- single-use `toX` converters/wrappers are almost always slop — inline them; keep
  one only when it enforces a contract (e.g. a wire-schema return type)
- no unnecessary destructuring; no `else` unless needed; no `try`/`catch` — use Effect
- no `any`; no `let` (oxlint `anti-slop/no-let`) — prefer `const`; descriptive names
- no Node-only APIs — Workers runtime; prefer web-standard/Worker-safe
- improve existing files, don't rewrite patterns

## Code layout

- one file, one `Context.Service`+`Layer`
- one file, one entrypoint+`Effect.provide`
- one file, one API route — a domain `index.ts` only composes route plugins
- route files are named `verb + full path`, params dropped: `get-content-feed.ts`,
  `list-content-posts.ts`, `get-arena-channel.ts` — not `feed.ts` or `content-posts.ts`
- `src/{domain}` not `src/{mechanism}` — e.g. `src/cms/list-posts.ts`, not
  `src/routes/cms.ts`. No `services/`, `routes/`, `integrations/` or `config/`
  dirs; shared per-domain runtime lives in `<domain>/shared.ts`
- domains by area: backend `apps/api|adapter|simulator/src/{cms,og,auth,arena,guestbook,health,queue,github,image}`;
  web/sophie/editor `src/{content,chrome,data,posts,media,garden,editor,brand,design}`
- exceptions: framework-mandated dirs (`apps/web|sophie/src/routes`, `app.tsx`,
  `middleware.ts`, entry files) and `packages/ui/src/components/*`

## Commands (root)

- `pnpm dev` (all via Turbo) | `dev:web` | `dev:sophie` | `dev:editor` | `dev:yufu` | `dev:api` | `dev:adapter`
- `pnpm build` | `lint` | `typecheck` | `test` (Turbo)
- `pnpm test:mutation` — Stryker mutation run for `packages/utils` (config in
  `packages/utils/stryker.config.mjs`; HTML report in `coverage/mutation`)
- `pnpm format` = `oxfmt --check .`; `pnpm write` = `oxfmt --write .`
- `pnpm workflows` — regenerate `.github/workflows/*.yml` + `.github/actions/*/action.yml` from `@tom/workflows` definitions (do not hand-edit generated files)
- `pnpm test:update` — snapshot update (web, utils, icons, workflows)
- `pnpm test:e2e` — Playwright fixture suite. Self-contained: the config's `webServer`
  boots simulator, adapter, web and editor, so no manual `pnpm dev` first
- `pnpm test:all` = `test` then `test:e2e`. A pre-push hook runs `test` always and
  `test:e2e` when `apps/{e2e,simulator,adapter,web,api}` or
  `packages/{schemas,utils,arena,ui}` changed — the surfaces the fixture stack serves
- `pnpm deploy` = shared → turbo → api → adapter → web → sophie → yufu → storybook (Alchemy; `ALCHEMY_STAGE` required)
- `pnpm deploy:shared|deploy:turbo|deploy:api|deploy:adapter|deploy:web|deploy:sophie|deploy:yufu|deploy:storybook`
- `pnpm deploy:edge` — zone rules, production dispatch only; `pnpm deploy:runner` — on-demand runner; `pnpm deploy:preview` — PR comment stack
- `pnpm destroy` — reverse deploy order plus the retired `editor` teardown

For any file search or grep in the current git-indexed directory, use fff tools.
Include the known directory or module in the first search. Use definitions_only
for declarations. Read more source only when the returned lines need context.

## App scripts

- web: `dev|build|start|typecheck|lint|test`
- editor: `dev|build|preview|typecheck|lint|test`
- api: `dev|build|deploy|test|typecheck|lint|cf-typegen`

## Single tests

- root filter: `pnpm test -- Nav.test.tsx`
- web: `cd apps/web && npx vitest run Nav.test.tsx` (or `src/chrome/__tests__/Nav.test.tsx`)
- utils: `cd packages/utils && pnpm vitest run __tests__/telegram.test.ts`

## Tests

- web: `apps/web/src/**/__tests__/*.test.tsx`; jsdom, globals, `src/test/setup.ts` (jest-dom, cleanup, matchMedia mock)
- sophie: `apps/sophie/src/**/__tests__/*`; same Solid setup as web
- editor: `apps/editor/src/**/__tests__/*.test.{ts,tsx}` (`.tsx` for JSX tests — `.ts` skips the JSX transform)
- api: `apps/api/src/__tests__/*`; takumi render stubbed in `src/test/setup.ts`, fonts stubbed per test
- adapter: `apps/adapter/src/__tests__/*`; `requestWithEnv` + `testEnv` in `src/test/helpers.ts`
- ui: `packages/ui/src/**/__tests__/*`
- utils: `packages/utils/__tests__/*`
- Solid UI: `@solidjs/testing-library`; wrap router deps in `Router`/`Route`; assert user-visible behavior; focused snapshots; narrowest relevant test first
- Solid 2.0 writes flush async — await state with `vi.waitFor`, never assert immediately after the action

## TypeScript

- strict; `exactOptionalPropertyTypes`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUncheckedIndexedAccess`; bundler resolution
- Effect language service plugin (TS 7 via `@effect/tsgo`; root `prepare: effect-tsgo patch --typescript --no-oxlint`)
- parse unknown input at boundaries; keep internal types trusted
- NEVER `Record<string, unknown|any>` (oxlint `typescript/no-restricted-types`) — model with Effect Schema in `@tom/schemas`; fully-typed records like `Record<string, string>` fine
- don't hand-edit generated `**/worker-configuration.d.ts` / `**/cloudflare-env.d.ts` (oxlint-ignored)

## Format / imports

- oxfmt + oxlint; 2-space indent, 80 cols, double quotes, semicolons, trailing commas
- external imports first, then internal; `@tom/*` for shared; `~/*` alias in web; tidy import blocks

## Naming / data flow

- names read like English; descriptive booleans (`isEnabled`, `hasAccess`); no multi-behavior flags
- no deprecation paths: never keep a "Deprecated, use X instead" variant or prop
  alongside its replacement. Update every caller in the same change and delete
  the old one. Zero callers means delete it outright
- explicit return types at boundaries; make invalid states hard to represent

## Effect

Pinned to `4.1.2` via the `effect` catalog entry, with `alchemy@2.0.0-beta.85`;
both move together — Alchemy imports `effect/process*` and `@effect/platform-*`,
so a lone bump breaks at runtime, not at typecheck. In Alchemy 2.0, providers are
their own packages: `@alchemy.run/cloudflare`, `@alchemy.run/github`,
`@alchemy.run/axiom`. Core (`Stack`, `Stage`, `RemovalPolicy`, `AdoptPolicy`,
`ALCHEMY_DEV`) stays in `alchemy`. `apps/yufu` is the exception: the pinned
Effect UI snapshot needs `effect@4.1.4`, declared in that app only.

`effect/crypto`, `effect/http` and `effect/observability` are still
`@stability unstable` in Effect 4.1, so every use warns. Every `tsconfig.json` that loads the Effect
language service sets `ignoreEffectWarningsInTscExitCode: true` to keep those
warnings visible without failing `pnpm typecheck`.

- `Effect.gen` | `Effect.succeed` | `Effect.fail` | `Effect.try` / `Effect.tryPromise`
- `Effect.catch` for recovery — `catchAll` does not exist in Effect 4
- errors in `@tom/types/errors`; `Redacted.make()` for secrets/tokens; never swallow errors

## Logging (Effect apps)

Standard lives in `@tom/utils/logging` (`withLogging`/`LogContext`); worker entries attach context in `onRequest`.

- log via `Effect.log*`; never `console.*` in app code
- every effect run goes through `runEffect`/`runAdapter` with a `LogContext` from `logContextFromRequest(request, "<service>")` — annotations `requestId`, `sessionId` (guestbook token, else visitor `tom_session` cookie), `userId` (signed-in guestbook handle)
- spans via `Effect.fn` (`Service.operation`) / `Effect.withSpan("<service>.<operation>")` — named effects are the span standard
- output: `Logger.consoleStructured` always (Workers Logs); when `OTEL_ENDPOINT` + `AXIOM_TOKEN` are set, spans + logs export to Axiom (traces/logs datasets, default `tom-traces`/`tom-logs`, override with `OTEL_TRACES_DATASET`/`OTEL_LOGS_DATASET`)
- level defaults to Info; `LOG_LEVEL=Debug` for verbose output
- never log secrets or tokens; tokens stay in `Redacted`

<!-- effect-solutions:start -->

## Effect Best Practices

**IMPORTANT:** Always consult effect-solutions before writing Effect code.

1. Run `effect-solutions list` to see available guides
2. Run `effect-solutions show <topic>...` for relevant patterns (supports multiple topics)
3. Search `~/.local/share/effect-solutions/effect` for real implementations

Topics: quick-start, project-setup, tsconfig, basics, services-and-layers, data-modeling, error-handling, config, testing, cli.

Never guess at Effect patterns - check the guide first.

<!-- effect-solutions:end -->

## Solid (full rules: `apps/web/AGENTS.md`)

- components = setup fns, run once, not render loops
- signals as fns: `count()`; one signal per value
- derivations in `createMemo`/derived fns — never `createEffect` that sets state
- `createEffect(compute, effect)` is two-arg; side effects only; return cleanup from the effect callback (`onCleanup` there never runs)
- `onSettled` for mount work (no `onMount`); return cleanup from the callback
- props via `props.x` (no destructure); `merge` for defaults, `omit` for rest
- `<For>`/`<Show>`/`<Switch>`, never `.map()` in JSX; `<Loading>` for async (no `Suspense`, no `createResource`)
- `class` not `className`; template strings for reactive classes (no `classList`); boolean attrs as `"true"`/`"false"` strings

## API

- api: Elysia + Effect, Worker runtime; tsconfig `jsxImportSource: "solid-js"` — preserve

## Infra

- Alchemy deploy order shared → turbo → api → adapter → web → sophie → yufu → storybook (then `preview` on a PR); `ALCHEMY_STAGE` required
- PR previews skip turbo and storybook; Tom's only remaining storage is the Better Auth D1 database, isolated per stage (`wwwtom-cms-d1-pr-<n>`) and destroyed with the stage; Tom R2 is dead and no media bucket is declared; `preview` owns the single success/failure comment and no Cloudflare resource
- production adopts existing `wwwtom`/`apitom` Workers, custom domains, `guestbook-hyperdrive`, `TOM_FRAME_KV`
- `TOM_SECRETS` is read from Infisical by the repo-local `Infisical.SecretBundle` provider (`INFISICAL_*` env in the deploy env) and written to the account-level Cloudflare Secrets Store; Workers read the binding at runtime; no prod secrets in Wrangler config; Alchemy state holds the bundle under a `Redacted` marker (log-hiding only); the state store encrypts at rest with a key in the account Secrets Store
- per-tenant bundle keys (`TOM_*`/`SOPHIE_*`) resolve under shared names with shared-value fallback; explicit worker env wins over the bundle; Sophie allowlist + Google keys are fail-closed
- `CMS_AUTH_PROVIDERS` enforces github-only (Tom) / google-only (Sophie) per API worker
- Sophie binds no Hyperdrive (CMS is D1+R2; nothing reads `databaseUrl`)
- web deploys via `Cloudflare.Website.Vite` (`nodejs_compat`); no web Wrangler config; don't reintroduce Vinxi
- yufu deploys via `Cloudflare.Website.Vite` (client-only SPA)

## Rule files

- no `.cursor/` rules, `.cursorrules`, `.github/copilot-instructions.md`, or `CLAUDE.md`

## Branches / PRs

- `dev` is the integration branch; treat it as main — branch off `dev` and target PRs at `dev`. `main` is unused.

## Commits

- conventional commits: `feat|fix|chore|refactor(scope):`; breaking = `BREAKING CHANGE:` body or `!`; PR titles same format

## Sites

- web `https://tom.so`, api `https://api.tom.so`
- sophie `https://sophie.st`, sophie api `https://api.sophie.st`
- if unsure, read nearest package or app config before changing patterns
