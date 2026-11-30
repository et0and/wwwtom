// Built from shared Bklit TypeScript geometry, drawing and scoped lifecycles. MIT; see NOTICE.
// effect-ui/chart-core/kit/classes.ts
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
var cn = (...inputs) => twMerge(clsx(inputs));
// effect-ui/chart-core/legend/contexts.ts
var useLegend = function(context) {
  if (context === void 0)
    throw Error("useLegend must be used within a <Legend> component.");
  return context;
}, useLegendItem = function(context) {
  if (context === void 0)
    throw Error("useLegendItem must be used within a <LegendItem> component.");
  return context;
}, legendItemContext = function(item, index, hoveredIndex) {
  let maximum = item.maxValue;
  return {
    item,
    index,
    isHovered: hoveredIndex === index,
    isFaded: hoveredIndex !== null && hoveredIndex !== index,
    percentage: maximum === void 0 || maximum === 0 || Number.isNaN(maximum) ? 0 : item.value / maximum * 100
  };
}, chartLegendItemContext = function(item, index, hoveredIndex) {
  let maximum = item.maxValue ?? 0;
  return {
    item,
    index,
    isHovered: hoveredIndex === index,
    isFaded: hoveredIndex !== null && hoveredIndex !== index,
    percentage: maximum === 0 ? 0 : item.value / maximum * 100
  };
};
// effect-ui/chart-core/legend/progress.ts
var legendProgressState = function(value, maximum = 100) {
  if (!Number.isFinite(value))
    return {
      status: "indeterminate",
      percentage: null,
      value: null,
      ariaValueText: "indeterminate progress"
    };
  let raw = (value - 0) * 100 / (maximum - 0), percentage = clamp(Number.isNaN(raw) ? 0 : raw, 0, 100), clamped = clamp(value, 0, maximum);
  return {
    status: clamped === maximum ? "complete" : "progressing",
    percentage,
    value: clamped,
    ariaValueText: percent.format(percentage / 100)
  };
}, percent = new Intl.NumberFormat(void 0, { style: "percent" }), clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(value, maximum)), hasLegendMaximum = (maximum) => maximum !== void 0 && maximum !== 0 && !Number.isNaN(maximum);
// effect-ui/chart-core/legend/observation.ts
import { Effect, Queue, Schema, Stream } from "effect";
var observeLegend = function(element, states, measured, focused) {
  return states.pipe(Stream.switchMap((state) => state === "Live" ? Stream.callback((queue) => {
    let measure = () => {
      let root = element.getBoundingClientRect(), rows = legendRows(element).map((row) => {
        let rect = row.getBoundingClientRect();
        return {
          index: Number(row.attributes.getNamedItem("data-bkm-legend-index")?.value ?? null),
          x: rect.x - root.x,
          y: rect.y - root.y,
          width: rect.width,
          height: rect.height
        };
      });
      Queue.offerUnsafe(queue, measured({ width: root.width, height: root.height, rows }));
    }, observeFocus = (target) => {
      Queue.offerUnsafe(queue, focused(ownFocusIndex(element, target)));
    }, focusIn = (event) => {
      observeFocus(event.target);
    }, focusOut = (event) => {
      let FocusEventClass = element.ownerDocument.defaultView?.FocusEvent;
      observeFocus(FocusEventClass !== void 0 && event instanceof FocusEventClass ? event.relatedTarget : null);
    };
    return Effect.acquireRelease(Effect.sync(() => {
      let observer = new ResizeObserver(measure), observed = /* @__PURE__ */ new Set, synchronize = () => {
        let current = new Set(legendRows(element));
        for (let row of observed)
          if (!current.has(row))
            observer.unobserve(row), observed.delete(row);
        for (let row of current)
          if (!observed.has(row))
            observer.observe(row), observed.add(row);
        measure(), observeFocus(element.ownerDocument.activeElement);
      }, mutations = new MutationObserver(synchronize), release = () => {
        element.removeEventListener("focusin", focusIn), element.removeEventListener("focusout", focusOut), mutations.disconnect(), observer.disconnect(), observed.clear();
      };
      try {
        element.addEventListener("focusin", focusIn), element.addEventListener("focusout", focusOut), observer.observe(element), mutations.observe(element, { childList: !0, subtree: !0 }), synchronize();
      } catch (error) {
        throw release(), error;
      }
      return release;
    }), (release) => Effect.sync(release)).pipe(Effect.flatMap(() => Effect.never));
  }) : Stream.never));
}, legendRows = function(element) {
  return [...element.querySelectorAll("[data-bkm-legend-index]")].filter((row) => row.closest("[data-bkm-legend-owner]") === element);
}, ownFocusIndex = function(element, target) {
  let ElementClass = element.ownerDocument.defaultView?.Element;
  if (ElementClass === void 0 || !(target instanceof ElementClass) || target.closest("[data-bkm-legend-owner]") !== element)
    return null;
  let row = target.closest("[data-bkm-legend-index]");
  if (row === null || row.closest("[data-bkm-legend-owner]") !== element)
    return null;
  let index = Number(row.attributes.getNamedItem("data-bkm-legend-index")?.value ?? null);
  return Schema.is(Schema.Natural)(index) ? index : null;
}, LegendRectangle = Schema.Struct({
  index: Schema.Natural,
  x: Schema.Finite,
  y: Schema.Finite,
  width: Schema.Finite,
  height: Schema.Finite
}), LegendMeasurement = Schema.Struct({
  width: Schema.Finite,
  height: Schema.Finite,
  rows: Schema.Array(LegendRectangle)
});
// effect-ui/chart-core/legend/profit-loss-segments.ts
import { Schema as Schema2 } from "effect";

// effect-ui/chart-core/cartesian/source-date.ts
import { Predicate } from "effect";
var sourceDate = function(value) {
  if (Predicate.isDate(value))
    return value;
  return new globalThis.Date(value);
};

// effect-ui/chart-core/legend/profit-loss-segments.ts
var resolveSign = function(value, fallback) {
  if (value > 0)
    return "positive";
  return value < 0 ? "negative" : fallback;
}, findInitialSign = function(data, dataKey) {
  for (let row of data) {
    let value = row[dataKey];
    if (isNumber(value)) {
      if (value > 0)
        return "positive";
      if (value < 0)
        return "negative";
    }
  }
  return "positive";
}, splitProfitLossSegments = function({
  data,
  dataKey,
  xDataKey = "date",
  xAccessor
}) {
  let { 0: firstPoint } = data;
  if (!firstPoint)
    return [];
  let segments = [], currentSign = findInitialSign(data, dataKey), currentSegment = [firstPoint];
  for (let index = 0;index < data.length - 1; index += 1) {
    let a = data[index], b = data[index + 1];
    if (!(a && b))
      continue;
    let initialA = 0, initialB = 0, bIsNumber = !1, admitA = (input) => {
      if (!isNumber(input))
        return !1;
      return initialA = input, !0;
    }, admitB = (input) => {
      if (!isNumber(input))
        return !1;
      return initialB = input, bIsNumber = !0, !0;
    }, crossing;
    if (admitA(a[dataKey])) {
      if (admitB(b[dataKey]) && initialA !== 0 && initialB !== 0 && Math.sign(initialA) !== Math.sign(initialB)) {
        let freshA = a[dataKey], freshB = b[dataKey], t = freshA / (freshA - freshB), start = xAccessor(a).getTime(), end = xAccessor(b).getTime();
        crossing = { ...a, [xDataKey]: sourceDate(start + t * (end - start)), [dataKey]: 0 };
      }
    } else
      admitB(b[dataKey]);
    if (crossing !== void 0) {
      currentSegment.push(crossing), segments.push({ data: currentSegment, isPositive: currentSign === "positive" }), currentSegment = [crossing, b], currentSign = resolveSign(initialB, currentSign);
      continue;
    }
    if (currentSegment.push(b), bIsNumber && initialB !== 0)
      currentSign = resolveSign(initialB, currentSign);
  }
  return segments.push({ data: currentSegment, isPositive: currentSign === "positive" }), segments;
}, isNumber = Schema2.is(Schema2.Number);
// effect-ui/chart-core/cartesian/tooltip-box-resource.ts
import { attachSpring, cancelFrame, frame, motionValue } from "motion-dom-effect-ui-charts";

// effect-ui/chart-core/kit/html-motion.ts
import { HTMLVisualElement, createAnimationState } from "motion-dom-effect-ui-charts";
function mountHtmlMotion(element, initial, props, reducedMotion) {
  let visual = new HTMLVisualElement({
    visualState: {
      latestValues: initial,
      renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {} }
    },
    props,
    presenceContext: null,
    reducedMotionConfig: reducedMotion
  }), animation = createAnimationState(visual);
  return visual.animationState = animation, visual.mount(element), visual.render(), animation.animateChanges(), {
    render: () => {
      visual.render();
    },
    update(next) {
      visual.update(next, null), visual.render(), animation.animateChanges();
    },
    destroy() {
      for (let value of visual.values.values())
        value.stop();
      visual.unmount();
    }
  };
}

// effect-ui/chart-core/cartesian/tooltip-box-geometry.ts
function tooltipBoxTarget(props, size) {
  let offset = props.offset ?? 16, flipped = props.x + size.width + offset > props.containerWidth;
  return {
    left: Math.max(0, Math.min(flipped ? props.x - offset - size.width : props.x + offset, props.containerWidth - size.width)),
    top: Math.max(offset, Math.min(props.y - size.height / 2, props.containerHeight - size.height - offset)),
    flipped
  };
}

// effect-ui/chart-core/cartesian/tooltip-box-resource.ts
function measurementChanged(previous, next) {
  return !Object.is(previous.x, next.x) || !Object.is(previous.y, next.y) || !Object.is(previous.containerWidth, next.containerWidth) || !Object.is(previous.containerHeight, next.containerHeight) || !Object.is(previous.offset ?? 16, next.offset ?? 16) || !Object.is(previous.left, next.left) || !Object.is(previous.top, next.top) || previous.animate !== !1 !== (next.animate !== !1);
}
function mountOccurrence(element, body, first, capabilities) {
  let reducedMotion = capabilities.reducedMotion ?? "never", size = { width: 180, height: 80 }, measured = !1, disposed = !1, pendingFlipReconciliation = !0, observesSize = typeof ResizeObserver < "u", props = first, target = tooltipBoxTarget(props, size), flip = target.flipped, left = motionValue(target.left), top = motionValue(target.top), spring = props.springConfig ?? { stiffness: 100, damping: 20 }, releaseLeft = attachSpring(left, target.left, spring), releaseTop = attachSpring(top, target.top, spring), staticPosition = { left: props.x, top: props.y }, position = () => {
    if (props.entrance === !1)
      return staticPosition;
    return props.animate === !1 ? staticPosition : {
      left: props.left ?? capabilities.left?.get() ?? left.get(),
      top: props.top ?? capabilities.top?.get() ?? top.get()
    };
  }, paintPosition = () => {
    let current = position();
    element.style.left = `${current.left}px`, element.style.top = `${current.top}px`;
  }, schedulePosition = () => {
    if (props.entrance !== !1 && props.animate !== !1)
      frame.render(paintPosition);
  }, releaseLeftPaint = left.on("change", () => {
    if (props.left === void 0 && capabilities.left === void 0)
      schedulePosition();
  }), releaseTopPaint = top.on("change", () => {
    if (props.top === void 0 && capabilities.top === void 0)
      schedulePosition();
  }), releaseSourceLeft = capabilities.left?.on("change", () => {
    if (props.left === void 0)
      schedulePosition();
  }), releaseSourceTop = capabilities.top?.on("change", () => {
    if (props.top === void 0)
      schedulePosition();
  });
  paintPosition();
  let outerProps = () => ({
    initial: props.entrance === !1 ? !1 : { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.1 }
  }), enterOuter = () => {
    if (props.entrance === !1)
      return element.style.removeProperty("opacity"), null;
    return mountHtmlMotion(element, { opacity: 0 }, outerProps(), reducedMotion);
  }, outer = enterOuter(), paintOrigin = () => {
    body.style.transformOrigin = body.dataset.bkmTooltipTransformOrigin ?? (props.flipped ?? flip ? "right top" : "left top");
  }, paintPlainPanel = () => {
    body.style.opacity = body.dataset.bkmTooltipOpacity ?? "", body.style.transform = body.dataset.bkmTooltipTransform ?? "";
  }, enterBody = () => {
    let flipped = props.flipped ?? flip;
    if (paintOrigin(), props.entrance === !1)
      return paintPlainPanel(), null;
    let initial = { opacity: 0, scale: 0.85, x: flipped ? 20 : -20 };
    return mountHtmlMotion(body, initial, {
      initial,
      animate: { opacity: 1, scale: 1, x: 0 },
      transition: { type: "spring", stiffness: 300, damping: 25 }
    }, reducedMotion);
  }, inner = enterBody(), updatePosition = () => {
    if (props.animate === !1)
      staticPosition = target;
    else {
      if (props.left === void 0 && capabilities.left === void 0)
        left.set(target.left);
      if (props.top === void 0 && capabilities.top === void 0)
        top.set(target.top);
    }
  }, retarget = () => {
    target = tooltipBoxTarget(props, size), updatePosition(), paintPosition();
  }, reconcileFlip = (nextFlip, entranceChanged = !1) => {
    if (paintOrigin(), nextFlip !== flip || entranceChanged)
      flip = nextFlip, inner?.destroy(), inner = enterBody();
    element.dataset.placement = props.flipped ?? flip ? "left" : "right";
  }, readPositiveSize = () => ({
    width: element.offsetWidth || size.width,
    height: element.offsetHeight || size.height
  }), acceptObservedSize = () => {
    if (disposed)
      return;
    let nextSize = readPositiveSize();
    if (nextSize.width === size.width && nextSize.height === size.height && !pendingFlipReconciliation)
      return;
    size = nextSize, pendingFlipReconciliation = !1, retarget(), reconcileFlip(target.flipped);
  }, update = (next) => {
    let entranceChanged = props.entrance !== !1 !== (next.entrance !== !1), measure = !measured || !observesSize && measurementChanged(props, next);
    props = next;
    let nextFlip = tooltipBoxTarget(props, size).flipped, nextSpring = props.springConfig ?? { stiffness: 100, damping: 20 };
    if (spring.stiffness !== nextSpring.stiffness || spring.damping !== nextSpring.damping)
      releaseLeft(), releaseTop(), spring = nextSpring, releaseLeft = attachSpring(left, left.get(), spring), releaseTop = attachSpring(top, top.get(), spring);
    if (measure)
      size = readPositiveSize(), measured = !0;
    if (retarget(), entranceChanged)
      outer?.destroy(), outer = enterOuter();
    else
      outer?.update(outerProps());
    reconcileFlip(nextFlip, entranceChanged);
  };
  update(first);
  let sizeObserver = observesSize ? new ResizeObserver(acceptObservedSize) : void 0;
  if (sizeObserver)
    sizeObserver.observe(element, { box: "border-box" });
  else
    frame.read(acceptObservedSize, !0);
  return {
    update,
    restartEntrance() {
      outer?.destroy(), inner?.destroy(), outer = enterOuter(), inner = enterBody();
    },
    refreshPresentation() {
      if (paintOrigin(), props.entrance === !1)
        paintPlainPanel();
      else
        inner?.render();
    },
    destroy() {
      disposed = !0, sizeObserver?.disconnect(), cancelFrame(acceptObservedSize), releaseSourceLeft?.(), releaseSourceTop?.(), releaseLeftPaint(), releaseTopPaint(), cancelFrame(paintPosition), releaseLeft(), releaseTop(), outer?.destroy(), inner?.destroy(), left.destroy(), top.destroy();
    }
  };
}
function createTooltipBoxResource(element, capabilities = {}) {
  let body = element.querySelector(".ts-chart-tooltip__body");
  if (!body)
    throw TypeError("TooltipBox requires its view-owned panel");
  if (body.classList.add(..."min-w-[140px] overflow-hidden rounded-lg text-chart-tooltip-foreground shadow-lg".split(" ")), body.style.backgroundColor === "")
    body.classList.add("bg-chart-tooltip-background");
  if (body.style.backdropFilter === "")
    body.classList.add("backdrop-blur-md");
  element.dataset.bkmTooltipMotion = "", element.classList.add(..."pointer-events-none absolute z-50".split(" "));
  let occurrence, observer = new MutationObserver(() => {
    occurrence?.refreshPresentation();
  });
  return observer.observe(body, {
    attributes: !0,
    attributeFilter: [
      "data-bkm-tooltip-transform-origin",
      "data-bkm-tooltip-opacity",
      "data-bkm-tooltip-transform"
    ]
  }), {
    show(props, containerChanged = !1) {
      if (element.hidden = !1, occurrence) {
        if (occurrence.update(props), containerChanged)
          occurrence.restartEntrance();
      } else
        occurrence = mountOccurrence(element, body, props, capabilities);
    },
    hide() {
      occurrence?.destroy(), occurrence = void 0, element.hidden = !0;
    },
    destroy() {
      observer.disconnect(), occurrence?.destroy(), occurrence = void 0, element.hidden = !0, delete element.dataset.bkmTooltipMotion;
    }
  };
}
// effect-ui/chart-core/kit/loading/sweep-geometry.ts
import { area as d3Area, line as d3Line } from "d3-shape";

// effect-ui/chart-core/kit/loading/skeleton-heights.ts
var hashFract = (value) => {
  let x = Math.sin(value) * 43758.5453;
  return x - Math.floor(x);
}, getSkeletonHeights = (count, seed = 0, min = 20, max = 80) => Array.from({ length: count }, (_, index) => min + Math.floor(hashFract((index + 1) * 12.9898 + seed) * (max - min)));

// effect-ui/chart-core/kit/loading/sweep-geometry.ts
function barSkeletonRects({
  innerWidth,
  innerHeight,
  barCount = 12,
  baseline = "bottom",
  barFraction = 0.7
}, tick) {
  let heights = getSkeletonHeights(barCount, tick), signs = Array.from({ length: barCount }, (_, index) => {
    let x = Math.sin((index + 1) * 78.233 + tick) * 43758.5453;
    return x - Math.floor(x) < 0.5 ? -1 : 1;
  });
  if (innerWidth <= 0 || innerHeight <= 0)
    return null;
  let bandWidth = innerWidth / heights.length, width = bandWidth * barFraction, xOffset = bandWidth * (1 - barFraction) / 2, isCenter = baseline === "center", baselineY = isCenter ? innerHeight / 2 : innerHeight, halfBarH = isCenter ? innerHeight / 2 : innerHeight;
  return heights.map((value, index) => {
    let sign = isCenter ? signs[index] ?? 1 : 1, height = Math.max(1, halfBarH * (value / 100)), x = index * bandWidth + xOffset;
    return {
      key: `${x.toFixed(2)}-${value}`,
      width,
      height,
      x,
      y: sign === 1 ? baselineY - height : baselineY
    };
  });
}
// effect-ui/chart-core/kit/loading/bar-skeleton-preference.ts
import { Effect as Effect2, Option, Queue as Queue2, Stream as Stream2 } from "effect";
var currentPreference = function() {
  return typeof window > "u" ? !1 : window.matchMedia(QUERY).matches;
}, QUERY = "(prefers-reduced-motion: reduce)", initialReducedMotion = Effect2.sync(currentPreference), reducedMotionChanges = Stream2.callback((queue) => {
  let changed = () => {
    Queue2.offerUnsafe(queue, currentPreference());
  };
  return Effect2.acquireRelease(Effect2.sync(() => {
    if (typeof window > "u")
      return Option.none();
    let list = window.matchMedia(QUERY);
    return list.addEventListener("change", changed), Option.some(list);
  }), (acquired) => Effect2.sync(() => {
    if (Option.isSome(acquired))
      acquired.value.removeEventListener("change", changed);
  })).pipe(Effect2.andThen(Effect2.sync(changed)));
});
// effect-ui/chart-core/cartesian/style.ts
var chartStyleEntries = function(style) {
  let entries = [];
  for (let [name, value] of Object.entries(style ?? {})) {
    if (value === void 0)
      continue;
    let custom = name.startsWith("--"), property = custom ? name : name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`).replace(/^ms-/, "-ms-"), base = name.replace(/^(Webkit|Moz|ms|O)([A-Z])/, (_match, _prefix, letter) => letter.toLowerCase());
    entries.push([
      property,
      typeof value === "number" && value !== 0 && !custom && !unitless.has(base) ? `${value}px` : String(value)
    ]);
  }
  return entries;
}, applyChartStyle = function(element, style) {
  for (let [property, value] of chartStyleEntries(style))
    element.style.setProperty(property, value);
}, replaceChartStyle = function(element, previous, next) {
  let retained = new Set(chartStyleEntries(next).map(([name]) => name));
  for (let [name] of chartStyleEntries(previous))
    if (!retained.has(name))
      element.style.removeProperty(name);
  applyChartStyle(element, next);
};
var unitless = /* @__PURE__ */ new Set([
  "animationIterationCount",
  "aspectRatio",
  "borderImageOutset",
  "borderImageSlice",
  "borderImageWidth",
  "boxFlex",
  "boxFlexGroup",
  "boxOrdinalGroup",
  "columnCount",
  "columns",
  "fillOpacity",
  "floodOpacity",
  "flex",
  "flexGrow",
  "flexPositive",
  "flexShrink",
  "flexNegative",
  "flexOrder",
  "fontWeight",
  "gridArea",
  "gridRow",
  "gridRowEnd",
  "gridRowSpan",
  "gridRowStart",
  "gridColumn",
  "gridColumnEnd",
  "gridColumnSpan",
  "gridColumnStart",
  "lineClamp",
  "lineHeight",
  "opacity",
  "order",
  "orphans",
  "scale",
  "stopOpacity",
  "strokeDasharray",
  "strokeDashoffset",
  "strokeMiterlimit",
  "strokeOpacity",
  "strokeWidth",
  "tabSize",
  "widows",
  "zIndex",
  "zoom"
]);
var bklitSurfaceStyle = {
  "--ts-chart-tooltip-background": "var(--chart-tooltip-background)",
  "--ts-chart-tooltip-color": "var(--chart-tooltip-foreground)",
  "--ts-chart-tooltip-border": "0",
  "--ts-chart-tooltip-border-radius": "var(--radius-lg, 0.5rem)",
  "--ts-chart-tooltip-padding": "0",
  "--ts-chart-tooltip-max-width": "none",
  "--ts-chart-tooltip-shadow": "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
  "--ts-chart-tooltip-font": "400 0.875rem/1.25rem var(--font-sans, ui-sans-serif, system-ui, sans-serif)",
  "--ts-chart-focus-fill": "var(--chart-background)",
  "--ts-chart-crosshair-label-halo": "transparent"
}, chartStyleProperties = (style) => Object.fromEntries(chartStyleEntries(style));
// effect-ui/chart-core/legend/hover-contexts.ts
import { constVoid } from "effect/Function";
var ChartLegendHoverProvider = function(props) {
  return props.children({
    hoveredIndex: props.hoveredIndex,
    setHoveredIndex: props.onHoverChange
  });
}, ProfitLossLegendHoverProvider = function(props) {
  return props.children({ hoveredIndex: props.hoveredIndex });
}, noSeriesHover = {
  hoveredIndex: null,
  setHoveredIndex: constVoid
}, noProfitLossHover = { hoveredIndex: null };
function useChartLegendHover(context) {
  return context ?? noSeriesHover;
}
var useProfitLossLegendHover = (context) => context ?? noProfitLossHover;
export {
  ChartLegendHoverProvider,
  ProfitLossLegendHoverProvider,
  barSkeletonRects,
  chartLegendItemContext,
  chartStyleProperties,
  cn,
  createTooltipBoxResource,
  hasLegendMaximum,
  initialReducedMotion as initialBarLoadingSkeletonPreference,
  legendItemContext,
  legendProgressState,
  legendRows,
  observeLegend,
  reducedMotionChanges,
  splitProfitLossSegments,
  useChartLegendHover,
  useLegend,
  useLegendItem,
  useProfitLossLegendHover
};
