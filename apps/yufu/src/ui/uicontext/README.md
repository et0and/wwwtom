# uicontext vendor

UI subset of [checkfu/uicontext](https://github.com/checkfu/uicontext), vendored so yufu owns the
source it builds the shader editor with.

Upstream commit: `fabaa9952a75a3433935bb053681a43c2592621d`

## Files

Copied from upstream `src/`, except `LICENSE` from the repository root:

- `LICENSE`
- `tokens.stylex.ts`
- `Sx.ts`
- `variants.ts`
- `button.stylex.ts`
- `Button.ts`
- `Toggle.ts`
- `touch.stylex.ts`
- `domain/Format.ts`
- `Slider.ts`
- `SegmentedControl.ts`

Local additions: `field.ts` (see adaptation 2) and this `README.md`.

## Adaptations

1. Module specifiers rewritten only: `effect/ui` to `@effect/ui`, `effect/ui/html` to
   `@effect/ui/html`, and `effect/ui/kit` to `@effect/ui-kit`. The code is otherwise unchanged
   apart from repository formatting.
2. `field.ts` holds the `FieldControlAttrs` type copied verbatim from upstream
   `src/FormControls.ts` (lines 268-275), and `SegmentedControl.ts` imports it from `./field.ts`
   instead of `./FormControls.ts`.

## LightningCSS

`tokens.stylex.ts` uses `light-dark()`. Keep `apps/yufu/.browserslistrc` targeting browsers that
support it natively. Older targets make `@stylexjs/unplugin` lower `light-dark()` per module, and
the token variables become invalid two-color values, leaving every token surface transparent.
