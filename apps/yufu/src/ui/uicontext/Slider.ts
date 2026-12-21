import type { Html } from "@effect/ui/html";
import { Slider as KitSlider } from "@effect/ui-kit";
import * as stylex from "@stylexjs/stylex";
import { formatNumber } from "./domain/Format.ts";
import { type Style, sx } from "./Sx.ts";
import { touchArea } from "./touch.stylex.ts";
import { color, corner, density, elevation, font, motion, space } from "./tokens.stylex.ts";

const styles = stylex.create({
  root: { display: "grid", gap: space.sm, minInlineSize: 0, inlineSize: "100%" },
  head: {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: space.lg,
    minInlineSize: 0,
  },
  label: {
    minInlineSize: 0,
    overflowWrap: "anywhere",
    fontSize: font.sm,
    fontWeight: 500,
    color: color.fg,
  },
  value: {
    flexShrink: 0,
    fontSize: font.sm,
    color: color.muted,
    fontVariantNumeric: "tabular-nums",
  },
  disabled: { opacity: 0.5 },
  control: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    blockSize: {
      default: `calc(${density.control} - 8px)`,
      "@media (pointer: coarse)": density.control,
    },
    touchAction: "pan-y",
    cursor: { default: "pointer", ":is([data-disabled])": "not-allowed" },
    userSelect: "none",
  },
  track: {
    position: "relative",
    flexGrow: 1,
    blockSize: 4,
    borderRadius: corner.pill,
    backgroundColor: color.selected,
  },
  indicator: {
    position: "absolute",
    insetBlock: 0,
    // eslint-disable-next-line no-restricted-syntax -- the kit measures from the left
    left: "var(--slider-indicator-start)",
    inlineSize: "var(--slider-indicator-size)",
    borderRadius: "inherit",
    backgroundColor: color.accent,
  },
  thumb: {
    position: "absolute",
    insetBlockStart: "50%",
    // eslint-disable-next-line no-restricted-syntax -- the kit measures from the left
    left: "var(--slider-thumb-position)",
    boxSizing: "border-box",
    inlineSize: 16,
    blockSize: 16,
    // eslint-disable-next-line no-restricted-syntax -- centers on a position measured from the left
    marginLeft: -8,
    marginBlockStart: -8,
    borderRadius: corner.pill,
    borderWidth: 2,
    borderStyle: "solid",
    borderColor: color.accent,
    backgroundColor: color.panel,
    boxShadow: elevation.control,
    cursor: {
      default: "grab",
      ":is([data-dragging])": "grabbing",
      ":is([data-disabled])": "not-allowed",
    },
    transform: { default: "none", ":is([data-dragging])": "scale(1.15)" },
    transitionProperty: "transform, box-shadow",
    transitionDuration: motion.fast,
    transitionTimingFunction: motion.easeOut,
    outline: { default: "none", ":has(input:focus-visible)": `2px solid ${color.focusRing}` },
    outlineOffset: 2,
    "::before": {
      content: '""',
      position: "absolute",
      inset: `min(-10px, ${touchArea.reach})`,
      borderRadius: corner.pill,
    },
  },
  bubble: {
    position: "absolute",
    insetBlockEnd: "calc(100% + 8px)",
    // eslint-disable-next-line no-restricted-syntax -- centered over the thumb, the same either way
    left: "50%",
    paddingBlock: space.xxs,
    paddingInline: space.sm,
    borderRadius: corner.tag,
    backgroundColor: color.fg,
    color: color.app,
    fontSize: font.xs,
    fontWeight: 500,
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
    pointerEvents: "none",
    transformOrigin: "bottom center",
    transitionProperty: "opacity, transform",
    transitionDuration: motion.fast,
    transitionTimingFunction: motion.easeOut,
  },
  bubbleShown: {
    opacity: {
      default: 0,
      ":is([data-show] > *, :has(> input:focus-visible) > *)": 1,
      "@media (hover: hover) and (pointer: fine)": {
        default: 0,
        ":is([data-show] > *, :has(> input:focus-visible) > *, :hover > *)": 1,
      },
    },
    transform: {
      default: `translateX(-50%) scale(${motion.pop})`,
      ":is([data-show] > *, :has(> input:focus-visible) > *)": "translateX(-50%)",
      "@media (hover: hover) and (pointer: fine)": {
        default: `translateX(-50%) scale(${motion.pop})`,
        ":is([data-show] > *, :has(> input:focus-visible) > *, :hover > *)": "translateX(-50%)",
      },
    },
  },
  marks: {
    position: "relative",
    blockSize: "1.4em",
    marginInline: 0,
    fontSize: font.xs,
    color: color.muted,
  },
  tick: {
    position: "absolute",
    insetBlockStart: "50%",
    inlineSize: 4,
    blockSize: 4,
    marginInlineStart: -2,
    marginBlockStart: -2,
    borderRadius: corner.pill,
    backgroundColor: color.controlLine,
    pointerEvents: "none",
  },
  tickIn: { backgroundColor: color.accentFg, opacity: 0.7 },
  markLabel: {
    position: "absolute",
    insetBlockStart: 0,
    transform: "translateX(-50%)",
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
  },
  markFirst: { transform: "none" },
  markLast: { transform: { default: "translateX(-100%)", ":dir(rtl)": "translateX(100%)" } },
  hidden: {
    position: "absolute",
    inlineSize: 1,
    blockSize: 1,
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
  },
});

const place = stylex.create({ at: (start: string) => ({ insetInlineStart: start }) });

export interface SliderMark {
  readonly value: number;
  readonly label?: string;
}

type Range = readonly [number, number];

export interface SliderOptions<M, V extends number | Range> {
  readonly key?: string;
  readonly label: string;
  readonly hideLabel?: boolean;
  readonly value: V;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly largeStep?: number;
  readonly minStepsBetween?: number;
  readonly marks?: ReadonlyArray<SliderMark>;
  readonly format?: (value: number) => string;
  readonly showValue?: boolean;
  readonly bubble?: "auto" | "never";
  readonly disabled?: boolean;
  readonly name?: string;
  readonly onMove: (value: V) => M;
  readonly onCommit?: (value: V) => M;
  readonly style?: Style;
}

const percent = (value: number, min: number, max: number) =>
  max === min ? 0 : ((value - min) / (max - min)) * 100;

export const Slider = <M, V extends number | Range>(h: Html.H<M>, options: SliderOptions<M, V>) => {
  const min = options.min ?? 0;
  const max = options.max ?? 100;
  const step = options.step ?? 1;
  const format = options.format ?? ((n: number) => formatNumber(n));
  const range = Array.isArray(options.value);
  const labelId = h.id("slider-label", options.key ?? "");
  const asValue = (value: number | ReadonlyArray<number>): V =>
    (Array.isArray(value) ? [value[0] ?? min, value[1] ?? max] : value) as V;
  return KitSlider(h, {
    ...(options.key === undefined ? {} : { key: options.key }),
    props: {
      value: options.value as number | ReadonlyArray<number>,
      min,
      max,
      step,
      largeStep: options.largeStep ?? step * 10,
      ...(options.minStepsBetween === undefined
        ? {}
        : { minStepsBetweenValues: options.minStepsBetween }),
      disabled: options.disabled === true,
    },
    onEmit: {
      Moved: ({ value }) => options.onMove(asValue(value)),
      Committed: ({ value }) =>
        options.onCommit === undefined ? undefined : options.onCommit(asValue(value)),
    },
    view: (slider) => {
      const values = slider.values;
      const low = values[0] ?? min;
      const high = values[values.length - 1] ?? min;
      const shown = range ? `${format(low)} – ${format(high)}` : format(low);
      const marks = options.marks ?? [];
      const thumb = (index: number) => {
        const value = values[index] ?? min;
        const name = range ? `${options.label}, ${index === 0 ? "minimum" : "maximum"}` : undefined;
        return slider
          .thumb({
            index,
            element: h.span.key(String(index)).attrs({
              "data-show": slider.dragging && slider.activeThumbIndex === index ? "" : undefined,
              ...sx(styles.thumb),
            }),
            input: h.input.attrs({
              name: options.name,
              "aria-label": name,
              "aria-labelledby": name === undefined ? labelId : undefined,
              "aria-valuetext": format(value),
            }),
          })
          .children(
            options.bubble === "never"
              ? null
              : h.span
                  .attrs({ "aria-hidden": "true", ...sx(styles.bubble, styles.bubbleShown) })
                  .children(format(value)),
          );
      };
      return slider
        .root(h.div)
        .attrs({
          "aria-disabled": slider.disabled ? "true" : undefined,
          ...sx(styles.root, slider.disabled && styles.disabled, options.style),
        })
        .children(
          h.div
            .attrs(
              sx(
                options.hideLabel === true && options.showValue === false
                  ? styles.hidden
                  : styles.head,
              ),
            )
            .children(
              h.span
                .attrs({
                  id: labelId,
                  ...sx(options.hideLabel === true ? styles.hidden : styles.label),
                })
                .children(options.label),
              options.showValue === false
                ? null
                : slider.value(h.output).attrs(sx(styles.value)).children(shown),
            ),
          slider
            .control(h.div)
            .attrs(sx(styles.control))
            .children(
              slider
                .track(h.div)
                .attrs(sx(styles.track))
                .children(
                  slider.indicator(h.div).attrs(sx(styles.indicator)),
                  marks.map((mark) => {
                    const inside = mark.value >= (range ? low : min) && mark.value <= high;
                    return h.span
                      .key(`tick-${mark.value}`)
                      .attrs(
                        sx(
                          styles.tick,
                          inside && styles.tickIn,
                          place.at(`${percent(mark.value, min, max)}%`),
                        ),
                      );
                  }),
                  values.map((_, index) => thumb(index)),
                ),
            ),
          marks.some((mark) => mark.label !== undefined)
            ? h.div.attrs({ "aria-hidden": "true", ...sx(styles.marks) }).children(
                marks.map((mark) => {
                  const at = percent(mark.value, min, max);
                  return mark.label === undefined
                    ? null
                    : h.span
                        .key(`label-${mark.value}`)
                        .attrs(
                          sx(
                            styles.markLabel,
                            at <= 0 && styles.markFirst,
                            at >= 100 && styles.markLast,
                            place.at(`${at}%`),
                          ),
                        )
                        .children(mark.label);
                }),
              )
            : null,
        );
    },
  });
};
