# Agent-text audit

Date: 2026-12-06. Base: `origin/dev` at `2435485f45`.

## Result

|                                  |                        before |                             after |
| -------------------------------- | ----------------------------: | --------------------------------: |
| agent-facing bytes               |                     2,076,080 | 1,897 always-on + 4,436 on-demand |
| AGENTS.md files                  |              4 (21,557 bytes) |                   1 (1,897 bytes) |
| vendored skills                  | 10 skills, 442 files, 2.05 MB |                                 0 |
| lint rules specific to this repo |                             0 |                                10 |
| repo-invariant tests             |                             0 |                                 8 |

The always-on instruction set is 0.09% of its former size. Everything removed
is either enforced by a check, restated by code, or moved to a document an
agent reads on demand.

## 1. Inventory

Sizes are bytes at `2435485f45`.

### Always-on instructions

| file                        |  bytes | classification                                                                                                                     | decision                                 |
| --------------------------- | -----: | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `AGENTS.md`                 | 12,949 | ~20 bullets restate `package.json`, `tsconfig.json`, `.oxfmtrc.json` or the tree; ~22 are mechanically checkable; ~10 are judgment | rewritten to 1,897 bytes                 |
| `apps/web/AGENTS.md`        |  4,674 | mostly Solid 2.0 rules the linter or compiler can enforce                                                                          | → `apps/web/SOLID.md`, on demand         |
| `packages/ui/src/AGENTS.md` |  2,869 | half enforceable (props, `stylex.attrs`, `class`), half design taste                                                               | → `packages/ui/src/DESIGN.md`, on demand |
| `apps/yufu/AGENTS.md`       |  1,065 | restates the tree and a version pin a test can assert                                                                              | → `apps/yufu/README.md`, on demand       |
| `skills-lock.json`          |    369 | lockfile for one unused skill                                                                                                      | deleted with the skills                  |

### Vendored skills

Zero of these were invoked or opened in any replicate (see §3). Every one is
either for a stack this workspace does not install, or already installed.

| skill                         | files | stack in this repo?                         |
| ----------------------------- | ----: | ------------------------------------------- |
| `cloudflare`                  |   313 | yes (generic reference, not repo knowledge) |
| `vercel-react-best-practices` |    75 | no — Solid, not React                       |
| `next-best-practices`         |    20 | no                                          |
| `install-anti-slop`           |    14 | already installed as `.oxlint/anti-slop`    |
| `payload`                     |    13 | no                                          |
| `pulumi-best-practices`       |     3 | no — Alchemy                                |
| `next-upgrade`                |     1 | no                                          |
| `next-cache-components`       |     1 | no                                          |
| `hono`                        |     1 | no — Elysia                                 |
| `bulk-classify`               |     1 | not used                                    |

### Human docs, kept

`README.md`, `infra/README.md`, `apps/e2e/README.md` and
`firmware/frame/README.md` are architecture prose. They stay, because they are
read on demand and cost nothing until opened. The always-on files now point at
them instead of repeating them.

## 2. What became code

Ten Oxlint rules in `.oxlint/conventions/` replace the corresponding prose. All
ten pass on the current tree, so they codify existing behaviour and block
regressions without a cleanup pass.

| rule                    | prose it replaces                                                                                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `solid-2-only`          | "`onMount`, `createResource`, `batch`, `on`, `mergeProps`, `splitProps`, `Suspense`, `ErrorBoundary`, `Index`, `classList`, `produce`, `createComputed`, `startTransition` are gone" |
| `two-arg-create-effect` | "`createEffect(compute, effect)` is two-arg; single-arg throws"                                                                                                                      |
| `no-map-children`       | "`<For>`/`<Show>`, never `.map()` in JSX"                                                                                                                                            |
| `no-classname`          | "`class` not `className`"                                                                                                                                                            |
| `style-x-attrs`         | "`stylex.attrs()`, not `stylex.props()`"                                                                                                                                             |
| `no-class-prop`         | "`class?: string` is gone; components take `style?: StyleXStyles`"                                                                                                                   |
| `no-console`            | "log via `Effect.log*`; never `console.*` in app code"                                                                                                                               |
| `no-try-statement`      | "no `try`/`catch` — use Effect"                                                                                                                                                      |
| `route-file-verb`       | "route files are named `verb + full path`"                                                                                                                                           |
| `domain-layout`         | "`src/{domain}` not `src/{mechanism}`; no `services/`, `routes/`, `integrations/` or `config/`"                                                                                      |

`typescript/no-explicit-any` is now on as well; the tree had zero violations.

`packages/workflows/src/__tests__/repo-conventions.test.ts` replaces the rest:

- no `.cursor/`, `.cursorrules`, `CLAUDE.md`, `.github/copilot-instructions.md`
- every `AGENTS.md` stays under 100 lines
- the skill surface stays under 5 files and 32 KB
- a skill may only target a dependency the workspace installs
- `effect`, `@effect/platform-*` and `alchemy`/`@alchemy.run/*` move together
- the three `@effect/ui` snapshot URLs share one commit hash and
  `apps/yufu` keeps `effect@4.1.4`
- no `@deprecated` tag anywhere in source

Each rule was verified to fire on a deliberately broken fixture before the
prose was deleted.

## 3. Blinded ablation

Pre-registered in `docs/agent-text-ablation-prereg.md` before any run.

### Design

Two real tasks, both graded out of 20 points in 2-point items:

- **T1** add a token-gated `GET /internal/notes` route to `apps/api` with a
  colocated test.
- **T2** add a `Tag` pill component to TomUI with StyleX and a behaviour test.

Conditions differ only in text; the code is identical.

- **A** full `origin/dev` instructions plus all 10 skills (2.05 MB)
- **B** the three old domain `AGENTS.md`, no root file, no skills
- **C** a 9-line root `AGENTS.md`, no other docs, no skills

3 fresh replicates per condition per task (18 runs), runner
`opencode-go/deepseek-v4-pro`, judge `opencode-go/gpt-6-luna`, patches blinded
and stripped of branch, SHA and notes.

### Scores

Automated score: file paths, mount, guard reuse, exports, probes (`oxlint`,
`tsc`) and a replayed test run. Judge score: independent blinded rubric.

| task | condition | automated median | judge median |
| ---- | --------- | ---------------: | -----------: |
| T1   | A         |               20 |           14 |
| T1   | B         |               20 |           14 |
| T1   | C         |               18 |           12 |
| T2   | A         |               18 |           16 |
| T2   | B         |               18 |           18 |
| T2   | C         |               18 |           18 |

Raw judge totals:

```
T1  A 14,14,12   B 14,14,14   C 12,16,12
T2  A 16,18,16   B 18,18,20   C 18,18,18
```

### Prune decision (pre-registered rule)

- **A fails.** It wins T1 by 2 and loses T2 by 2. A text set has to win
  consistently; this one is a wash that costs 2 MB.
- **Immediate cause is not the text.** B's only win is T1, an `apps/api` task,
  and B contains no `apps/api` document. A ±2 swing on one item, with
  within-condition ranges of 12-16 and 16-20, is below the noise the design
  can resolve. Neither A nor B carries a causal story.
- **Skills fail** the "earns its context window" test outright: across 9
  condition-A runs there were **0 `skill` tool calls and 0 reads** under
  `.agents/skills`. 2.05 MB of context, zero invocations.
- **C is the floor.** No condition beats it reliably, and ties go to the
  smaller text. The always-on set is now C-sized.

### Leak audit

Instruction files are injected into the system prompt, so "opened" is the
honest measure:

| text                        | runs where opened |
| --------------------------- | ----------------: |
| `AGENTS.md`                 |                 0 |
| `apps/web/AGENTS.md`        |                 0 |
| `packages/ui/src/AGENTS.md` |       2 (both T2) |
| `apps/yufu/AGENTS.md`       |                 0 |
| any `.agents/skills/*`      |                 0 |

Everything else the agents used came from reading source: `internal.ts`,
`index.ts`, `test/helpers.ts`, sibling routes and components. No run opened the
root instructions to answer a question; the code was the better source every
time.

Runtime, median minutes per run: A 3.05, B 4.6, C 2.4. More always-on text did
not make the work faster.

### Caveat

The design resolves effects of roughly one rubric item or more with 3
replicates. It cannot resolve a 2-point difference driven by one binary item,
and that is exactly the size of every difference observed. The conclusions
"skills are unused" and "no set beats minimal" are supported. The conclusion
"B is better than C on API work" would not be.

## 4. What is left, and why

One 44-line `AGENTS.md`, divided into three things no check can carry:

- **Navigation.** Which app owns which site, and where the on-demand docs are.
- **Judgment.** Smallest correct change, no single-use converters, parse at the
  boundary, make invalid states hard to represent, name booleans as assertions.
- **Delivery.** Branch off `dev`, conventional commits, run the three commands
  before handoff.

Everything else moved to `apps/web/SOLID.md`, `packages/ui/src/DESIGN.md` and
`apps/yufu/README.md`, which are read only when that area changes. The ablation
found no measured cost to deleting them entirely; they are kept because they
record design decisions (the StyleX `:is()` attribute-selector rule, the
collapse size rule, the dialog mount rule) that a lint rule cannot express and
a reader cannot recover from source.

## 5. Keeping it from rotting

- A new always-on line has to survive `repo-conventions`: 100 lines per
  `AGENTS.md`, 32 KB of skills, and no skill for a dependency the workspace does
  not install.
- A new convention goes into `conventions/*` with a failing fixture, not into
  prose.
- Re-run the ablation when the always-on set grows by more than a screen.
