# TomUI

Design rules. `class` props and React-style attributes are lint errors, so they
are not repeated here.

## Components

- no escape-hatch props: no `DANGEROUS_*`, no "merge last, bypasses the
  cascade" variant. A caller with a one-off need passes `style`, which merges
  with the component's own `stylex.create` styles. Zero callers means delete
  the prop.

## Text

- content 14px; headings 16px and up. Sizes come from
  `styles/typography.stylex.ts`.
- body text inherits line height from its block: set spacing on the parent.
- headings sentence case; product names title case. Headings `font-semibold`,
  inline emphasis `font-medium`, inline mono `text-[0.9em]`.

## Spacing, borders, radius

Spacing comes from `layout` and `spacing` in `styles/primitives.stylex.ts`.
Compose those styles instead of restating values, since StyleX cannot merge a
runtime class string.

- related text tight: `layout.gap1_5` inside a `layout.gap6` group.
- vertical padding smaller than horizontal: `spacing.px5` with `spacing.py4`,
  never one uniform padding.
- a sticky element gets a bottom hairline: `borderBottomWidth: 1`,
  `borderBottomStyle: "solid"`, `borderColor: colors["--color-tomui-line"]`.
- no color transitions on hover; the change is immediate.
- never a border plus a shadow. A ring is
  `boxShadow: "0 0 0 1px " + colors["--color-tomui-line"]`.
- concentric radii: outer = inner + padding. Steps come from `radius` in
  `primitives.stylex.ts`.
- never nest `LayerCard` in `LayerCard`.

## Icons, collapse, dialog

- an inline icon matches the text size and centers on the first line: wrap it
  in `layout.inlineFlexRowCentered` and give the icon `overflow.noShrink`.
- a collapse keeps its content size while closing: fixed inner width.
- dialogs are always mounted and controlled by `open`, never conditionally
  rendered.

## StyleX

Styling is StyleX, not Tailwind. Spread a `stylex.attrs()` result:
`<div {...stylex.attrs(styles.root, props.style)} />`.

- components take `style?: StyleXStyles`, not `class`. An inline object literal
  is silently ignored; callers pass a compiled `stylex.create` style.
- never index a StyleX namespace at runtime: it types as one opaque object. Use
  flat keys (`sizeXs`, `bold`) or a plain record map.
- the StyleX babel plugin resolves a style key statically. A nested ternary or
  a derived function's return value does not compile; use one ternary over a
  direct `merge()` prop, or a flat map indexed by one.
- attribute states use `:is([data-state=open])`; StyleX rejects a bare
  `[data-state=open]`. Compound selectors work inside the same `:is()`.
- ancestor states use `stylex.when.ancestor(":hover")`, not `group-*`.
- `:has()` is preferred over `has-[...]`.
- extra custom properties go through `cssVars`, not `style`. A `defineVars` key
  resolves to a value, so use `customPropertyName()` when you need a property
  name. `defineVars` must be a named export in a `.stylex.ts` file.

Tests cannot assert computed style: jsdom loads no stylesheet. Assert the class
list, the `style` attribute, and behaviour.
