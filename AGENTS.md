# wwwtom

pnpm + Turborepo monorepo. Smallest correct change, follow local patterns,
verify before handoff (`pnpm lint`, `pnpm typecheck`, `pnpm test`).
Improve existing files; do not rewrite patterns or add abstractions.

## Shape

`apps/web` tom.so, `apps/sophie` sophie.st, `apps/editor` the Camus CMS,
`apps/yufu` an Effect UI SPA, `apps/api` and `apps/adapter` Elysia + Effect
Workers (one codebase, two tenants via `TENANT`), `apps/simulator` and
`apps/e2e` dev and test tooling. Shared code is in `packages/*`; infrastructure
is Alchemy in `infra`.

Long-form notes are read on demand, never kept in context:

- `apps/web/SOLID.md` — Solid 2.0 reactivity, props, control flow, JSX
- `packages/ui/src/DESIGN.md` — TomUI typography, spacing, StyleX
- `apps/yufu/README.md` — the Effect UI snapshot pin
- `README.md`, `infra/README.md`, `apps/e2e/README.md` — architecture and
  deployment

Read the nearest one before changing that area.

## Judgment

- one function unless it is composable or reused
- reach for the core Effect API (`Crypto`, `Random`, `Option`, `Result`,
  `Schema.is`, `Match`) before hand-rolling the same thing
- a single-use `toX` converter is slop; inline it unless it enforces a contract
  such as a wire-schema return type
- parse unknown input at the boundary; keep internal types trusted, and make
  invalid states hard to represent
- no unnecessary destructuring; no `else` unless it clarifies; never swallow an
  error
- names read like English; booleans read as assertions (`isEnabled`)
- pick the domain by the area it serves; a new area gets a new directory

## Security

- PR previews use `CLOUDFLARE_PREVIEW_API_TOKEN` and the throwaway `preview`
  Infisical environment; they never read or write the production secret
  bundle. Production credentials live on the protected `production`
  environment.

## Delivery

- `dev` is the integration branch: branch off it, target PRs at it
- conventional commits (`feat|fix|chore|refactor(scope):`); breaking changes use
  a `!` or a `BREAKING CHANGE:` body. PR titles follow the same format
- read the nearest package config before changing a pattern
