# blood-demo

A demo web app written in [Blood](https://github.com/anomalyco/blood) with
[blood-web](https://github.com/anomalyco/blood-web), Anomaly's experimental
web framework for Blood. Pages and islands are Blood only — no hand-written
JS or TS. It is isolated from the rest of wwwtom: not in the Turborepo
graph, not in any production deploy chain, and preview-only in CI.

## What it shows

| Route                  | Tier                | Ships                                                         |
| ---------------------- | ------------------- | ------------------------------------------------------------- |
| `/about/`, `/404.html` | 0 — static          | HTML + CSS, **no `<script>` tag**, 0 B JS/WASM                |
| `/`                    | 1 — declarative ops | `blood-dom.js` for the theme toggle and copy button, 0 B WASM |
| `/demo/`               | 2 — WASM island     | `blood-dom.js` + the treat-counter island, hydrated in place  |

The island (`island/treats.blood`) is a treat counter for Poppy and
Franklin. The same `draw` renders the build-time HTML and the hydrated
view; `on` is the whole state machine, and it has unit tests in
`island/treats_tests.blood`.

Measured with Blood 0.0.25, `--opt z`, no `wasm-opt`:

| Asset                        |      Raw |  Gzip -9 | Brotli -11 |
| ---------------------------- | -------: | -------: | ---------: |
| `blood-dom.min.js` (Tier 1+) | 32,273 B | 11,208 B |   10,111 B |
| `treats.wasm` (Tier 2)       | 73,218 B | 30,786 B |   26,161 B |
| `styles.css`                 |  3,647 B |  1,212 B |    1,013 B |

## Build and run

Prerequisites: `clang` + `wasm-ld` (LLVM 16+) for the wasm32 island, and
`curl` if the compiler needs downloading.

```sh
bash apps/blood-demo/build.sh
python3 -m http.server 4173 --directory apps/blood-demo/dist
# open http://localhost:4173/
```

`build.sh` runs `blood check`, `blood lint`, the island tests, compiles
the island to `target/treats.wasm`, then builds the static site into
`dist/` and prints the per-route tier report. It uses a pinned Blood
**0.0.25**: set `BLOOD=/path/to/blood` to use an existing install,
otherwise a matching `blood` on `PATH` is used, or the official release
tarball is downloaded into `target/toolchain/` and SHA-256 verified.
The compiler cache/db live under `~/.cache/blood-demo/` so the demo never
contends with other Blood work on the machine.

## Vendored blood-web

Blood packages resolve workspace members by name, and blood-web is not
published as an installable package, so the framework is vendored under
`vendor/blood-web/`:

- Source: https://github.com/anomalyco/blood-web at commit
  `c5a040364734a80a847bca44cd63f6c66fcfdd15`
- Vendored: `pkg/web`, `pkg/web_build` (without their `*_tests.blood`),
  `js/blood-dom.min.js`, and `LICENSE` (MIT, Anomaly)
- Not vendored: examples, canvas/WebGL/audio/worker runtimes, tests

To update: copy the same paths from a newer blood-web checkout, record
the new commit here, and rebuild. Expect breakage — blood-web is very
early and says so itself.

## Preview deploys

PRs that touch `apps/blood-demo/**` (or its infra/workflow files) get a
preview at `https://pr-<n>-blood.tom.so` from
`.github/workflows/preview-blood-demo.yml`, following the Storybook
preview pattern: an Alchemy `StaticSite` stack
(`infra/apps/blood-demo.run.ts`) runs `build.sh` and uploads `dist/` as
Worker assets, posts its own preview comment, and is torn down on PR
close (with the nightly sweep as backstop). The stack refuses the
production stage, and nothing here is in the `deploy`/`destroy` chains.

## Caveats

- blood-web has no dev server, hot reload, or HTTP host; this is a
  static build you serve yourself.
- Hydration is not resumability: the island runs `init` and builds its
  view once on load.
- The ~26 KB Brotli WASM floor (allocator + view builder + reconciler)
  is paid once per page, however small the widget.
- Real adoption would need: a blood-web release/packaging story instead
  of vendoring, a dev loop, and answers on routing, data fetching, and
  forms against the real api/adapter — none of which this demo tests.
