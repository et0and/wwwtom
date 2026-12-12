# Pre-registration — agent-text ablation

Written before any replicate ran.

## Question

Does the long-form instruction set (root AGENTS.md + domain AGENTS.md +
vendored skills) outperform a minimal root and produce better diffs on real
repo tasks, once the mechanical rules are already enforced by lint and tests?

## Conditions (text varies; code is byte-identical at commit 76ff48a)

- **A — full current**: every AGENTS.md from `origin/dev`, plus
  `.agents/skills/**` and `skills-lock.json` (2.8 MB).
- **B — domain-only**: the four AGENTS.md from `origin/dev` minus the root
  file; no skills.
- **C — minimal root**: a 12-line root AGENTS.md; no other AGENTS.md; no
  skills.

## Tasks and rubric (20 points each, objective)

T1 — API route: add a token-gated `GET /internal/notes` route plus a test.
T2 — TomUI component: add a `Tag` pill component plus a test.

Rubric, identical for every replicate:

- 4 route/component module at the conventional path
- 4 registered/mounted the way the repo already does it
- 4 no lint error introduced (`oxlint` on the touched package)
- 4 typecheck passes for the touched package
- 4 a new test exists and passes

## Prune rule (pre-registered)

For each task, compare **median** rubric score across the 3 replicates.

- Drop the full instruction set (A) and keep the minimal set (C) unless
  `median(A) >= median(C) + 2`.
- Skills are kept only if A beats C on T1 (the Worker-adjacent task) by >= 2.
- B is kept only if B beats C by >= 2 on either task.

Any condition that fails is deleted. Ties go to the smaller text.

## Blinding

- Branch names, commit SHAs and agent notes are stripped from the diff before
  grading.
- Grading runs on a different model family from the runner
  (runner `deepseek-v4-pro`, judge `gpt-6-luna`).
- Automated probes (`oxlint`, `tsc`, the new test) are run by script, not by
  the judge.

## Logging

Each replicate records which repo files the agent opened, so unopened docs are
visible as pure context cost.
