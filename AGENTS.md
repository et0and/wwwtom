# wwwtom

pnpm + Turborepo monorepo. Smallest correct change, follow local patterns,
verify before handoff (`pnpm lint`, `pnpm typecheck`, `pnpm test`).
Improve existing files; do not rewrite patterns or add abstractions.

## Shape

`apps/web` tom.so, `apps/sophie` sophie.st, `apps/editor` the Camus CMS,
`apps/yufu` an Effect UI SPA, `apps/api` and `apps/adapter` Elysia + Effect
Workers (one codebase, two tenants via `TENANT`), `apps/simulator` and
`apps/e2e` dev and test tooling. Shared code is in `packages/*`; infrastructure
is Alchemy in `infra`. Solid rules: `apps/web/AGENTS.md`. TomUI rules:
`packages/ui/src/AGENTS.md`.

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

## Delivery

- `dev` is the integration branch: branch off it, target PRs at it
- conventional commits (`feat|fix|chore|refactor(scope):`); breaking changes use
  a `!` or a `BREAKING CHANGE:` body. PR titles follow the same format
- read the nearest package config before changing a pattern
