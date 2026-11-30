// Built from shared Bklit TypeScript geometry, drawing and scoped lifecycles. MIT; see NOTICE.
// effect-ui/chart-core/cartesian/native-tooltip.ts
import { orderChartTooltipPoints, resolveChartTooltipAnchor } from "@tanstack/charts/tooltip/model";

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

// effect-ui/chart-core/cartesian/native-tooltip.ts
var nativeTooltip = function(element, horizontalBars = () => !1, park = () => {}) {
  return {
    id: "bklit-native-tooltip",
    __chartExtensionType: "tooltip",
    __chartTooltipHost: "dom",
    create(context) {
      context.container.append(element);
      let options = {}, resource = createTooltipBoxResource(element);
      return element.classList.add(...nativeTooltipClasses.split(" ")), element.setAttribute("role", "status"), element.setAttribute("aria-live", "polite"), element.hidden = !0, {
        update: (next) => {
          options = next;
        },
        paint: (next) => {
          element.hidden = !1;
          let points = orderChartTooltipPoints(next.points, next.scene, options.sort), anchor = resolveChartTooltipAnchor(next.point, points, next.scene, next.pointer, options, next.focus);
          if (horizontalBars())
            anchor = { x: Math.max(0, ...points.map((point) => point.x)), y: next.point.y };
          element.dataset.sticky = String(next.pinned);
          let { motion } = options, geometry = {
            x: anchor.x,
            y: anchor.y,
            containerWidth: next.scene.width,
            containerHeight: next.scene.height,
            offset: options.offset ?? 16,
            animate: motion !== !1 && !(motion?.type === "tween" && motion.duration === 0),
            springConfig: motion !== !1 && motion !== void 0 && motion.type === "spring" ? { stiffness: motion.stiffness ?? 100, damping: motion.damping ?? 20 } : { stiffness: 100, damping: 20 }
          };
          resource.show(horizontalBars() ? geometry : { ...geometry, top: anchor.y });
        },
        hide: () => {
          resource.hide();
        },
        contains: (target) => target instanceof Node && element.contains(target),
        destroy: () => {
          resource.destroy(), park();
        }
      };
    }
  };
}, nativeTooltipClasses = "absolute z-[50] max-w-none p-0 border-none rounded-none bg-transparent text-inherit shadow-none [font:inherit] pointer-events-none [overflow-wrap:anywhere] select-none data-[sticky=true]:pointer-events-auto data-[sticky=true]:select-text";

// effect-ui/chart-core/cartesian/tooltip-attachment.ts
function acquireTooltipAttachment(surface, element) {
  let origin = element.ownerDocument.createComment("Chart tooltip origin");
  element.before(origin);
  let released = !1, attach = () => {
    if (!released && element.parentElement !== surface)
      surface.append(element);
  };
  return attach(), {
    attach,
    park: () => {
      if (!released)
        origin.after(element);
    },
    release: () => {
      if (released)
        return;
      released = !0, origin.replaceWith(element);
    }
  };
}

// effect-ui/charts/plot-viewport.ts
var responsive = (props) => props.responsive === !0 && props.width === void 0, ratio = (props) => props.height === void 0 ? props.aspectRatio : void 0;
function plotServerSize(props, defaultHeight) {
  let width = props.width ?? 640, aspect = ratio(props), height = props.height ?? (aspect === void 0 ? defaultHeight : width / aspect);
  return { width, height };
}
function plotHostSize(props, defaultHeight) {
  let aspect = ratio(props);
  return {
    ...responsive(props) ? {} : { width: props.width ?? 640 },
    ...aspect === void 0 ? { height: props.height ?? defaultHeight } : { aspectRatio: aspect }
  };
}
function plotStyle(props, defaultHeight) {
  let aspect = ratio(props);
  return {
    width: responsive(props) ? "100%" : `${props.width ?? 640}px`,
    height: aspect === void 0 ? `${props.height ?? defaultHeight}px` : "",
    aspectRatio: aspect === void 0 ? "" : String(aspect),
    maxWidth: "100%"
  };
}
var squarePatternId = (id, index) => `square-pattern-${Array.from(id, (character) => character.codePointAt(0)?.toString(16)).join("-")}-${index}`;

// effect-ui/charts/candlestick-engine-entry.ts
import { Option as Option3 } from "effect";

// effect-ui/charts/motion-renderer.ts
import { motion } from "@tanstack/charts/motion";

class CartesianMotionRenderer {
  #key = "null";
  #renderer = motion({ respectReducedMotion: !0 });
  get(options, configuredDuration) {
    let duration = options?.duration === "configuration" ? configuredDuration : options?.duration, key = JSON.stringify([options?.initial, duration]);
    if (this.#key !== key)
      this.#key = key, this.#renderer = motion({
        respectReducedMotion: !0,
        ...options?.initial === void 0 ? {} : { initial: options.initial },
        ...duration === void 0 ? {} : { transition: { type: "tween", duration } }
      });
    return this.#renderer;
  }
}

// effect-ui/charts/candlestick-engine-entry.ts
import { createChartRuntime } from "@tanstack/charts/runtime";

// effect-ui/chart-core/cartesian/viewport-renderer.ts
import { mountChartRenderer } from "@tanstack/charts/renderer";
function mountSceneViewport(container, options, runtime) {
  let withViewport = (options) => options.width === void 0 ? {
    ...options,
    onRender: (context) => {
      let { surface, scene } = context, svg = surface.defaultElement ?? surface.element;
      if (svg instanceof SVGSVGElement)
        svg.style.width = `${scene.width}px`, svg.style.height = `${scene.height}px`;
      options.onRender?.(context);
    }
  } : options, host = mountChartRenderer(container, withViewport(options), runtime);
  return {
    ...host,
    update: (options) => host.update(withViewport(options))
  };
}

// effect-ui/chart-core/cartesian/y-axis-control.ts
import { scaleLinear } from "d3-scale";

// effect-ui/chart-core/cartesian/series.ts
import { DateTime } from "effect";
import { curveLinear, curveMonotoneX, curveNatural } from "d3-shape";

// effect-ui/chart-core/cartesian/table.ts
function propsFor(children, kind) {
  return children.filter((child) => child.kind === kind).map((child) => child.props);
}

// effect-ui/chart-core/cartesian/series.ts
var resolveMarker = function(style, seriesStroke, animate = !0) {
  let fill = style?.fill ?? seriesStroke, stroke = style?.stroke ?? fill;
  return {
    fill,
    stroke,
    strokeWidth: style?.strokeWidth ?? 2,
    ringGap: style?.ringGap ?? 2,
    outlineWidth: style?.outlineWidth ?? 0,
    outlineColor: style?.outlineColor ?? stroke,
    radius: style?.radius ?? 5,
    fadeOnHover: style?.fadeOnHover ?? !0,
    inactiveOpacity: style?.inactiveOpacity ?? 0.5,
    inactiveBlur: style?.inactiveBlur ?? 2,
    enterBlur: style?.enterBlur ?? 2,
    showActiveHighlight: style?.showActiveHighlight ?? !0,
    animate
  };
}, resolveSeries = function(table, chartLoading = !1) {
  let out = [], counts = { line: 0, area: 0, pattern: 0 }, base = (kind, props, fallbackCurve) => {
    let color = props.stroke ?? props.fill ?? DEFAULT_LINE_STROKE, stroke = chartLoading ? "transparent" : color, index = counts[kind];
    return counts[kind] = index + 1, {
      kind,
      id: `${kind}:${props.dataKey}`,
      dataKey: props.dataKey,
      stroke,
      strokeWidth: props.strokeWidth ?? (kind === "line" ? 2.5 : 2),
      curve: props.curve ?? fallbackCurve,
      yAxisId: axisId(props.yAxisId),
      fadeEdges: props.fadeEdges ?? kind === "line",
      dashFromIndex: props.dashFromIndex,
      dashArray: props.dashArray ?? "6,4",
      showMarkers: (kind === "line" || !chartLoading) && (props.showMarkers ?? !1),
      marker: resolveMarker(props.markers, color, props.animate),
      showHighlight: !chartLoading && (props.showHighlight ?? !0),
      index,
      loading: loadingOf(props, chartLoading)
    };
  };
  for (let p of propsFor(table, "patternArea")) {
    let preset = p.patternPreset ?? "diagonal";
    out.push({
      ...base("pattern", { dataKey: p.dataKey, stroke: p.patternColor ?? p.fill, curve: p.curve }, curveMonotoneX),
      id: `pattern-${preset}:${p.dataKey}`,
      fill: p.fill ?? p.patternColor ?? DEFAULT_LINE_STROKE,
      fillOpacity: 1,
      showLine: !1,
      pattern: {
        preset: p.patternPreset ?? "diagonal",
        color: p.patternColor ?? p.fill ?? DEFAULT_LINE_STROKE
      }
    });
  }
  for (let a of propsFor(table, "area")) {
    let stroke = a.stroke ?? a.fill ?? DEFAULT_LINE_STROKE;
    out.push({
      ...base("area", a, curveMonotoneX),
      fill: chartLoading ? "transparent" : a.fill ?? stroke,
      fillOpacity: chartLoading ? 0 : a.fillOpacity ?? 0.4,
      gradientToOpacity: a.gradientToOpacity ?? 0,
      gradientSpan: a.gradientSpan ?? 1,
      showLine: a.showLine ?? !0
    });
  }
  for (let l of propsFor(table, "line"))
    out.push(base("line", l, curveNatural));
  for (let p of propsFor(table, "profitLossLine")) {
    let positive = p.positiveColor ?? "var(--color-emerald-500, oklch(69.6% 0.17 162.48))", negative = p.negativeColor ?? "var(--color-red-500, oklch(63.7% 0.237 25.331))";
    out.push({
      ...base("line", {
        dataKey: p.dataKey,
        stroke: positive,
        strokeWidth: p.strokeWidth,
        curve: p.curve,
        fadeEdges: p.fadeEdges ?? !1,
        showHighlight: !1
      }, curveLinear),
      profitLoss: { positive, negative }
    });
  }
  for (let m of propsFor(table, "seriesMarkers")) {
    let at = out.findIndex((s) => s.dataKey === m.dataKey && s.kind !== "pattern"), target = at === -1 ? void 0 : out[at];
    if (target)
      out[at] = { ...target, showMarkers: !0, marker: resolveMarker(m, target.stroke, m.animate) };
  }
  return out;
}, toDate = function(value) {
  return value instanceof Date ? value : DateTime.toDateUtc(DateTime.makeUnsafe(typeof value === "string" || typeof value === "number" ? value : Number.NaN));
}, DEFAULT_LINE_STROKE = "var(--chart-line-primary)", DEFAULT_Y_AXIS_ID = "left", loadingOf = (props, chartLoading) => {
  if (props.loading === !1 || props.loading !== !0 && props.loadingPulseMode === void 0 && !chartLoading)
    return;
  return {
    followsPhase: props.loadingPulseMode === void 0 && props.loading !== !0,
    onCycleComplete: props.onLoadingPulseCycleComplete,
    mode: props.loadingPulseMode ?? "loop",
    style: props.loadingStyle ?? "pulse",
    stroke: props.loadingStroke ?? "var(--chart-foreground)",
    strokeOpacity: props.loadingStrokeOpacity ?? 0.5
  };
}, axisId = (value) => value === void 0 ? DEFAULT_Y_AXIS_ID : String(value);

// effect-ui/chart-core/cartesian/y-axis-control.ts
var sourceYAxisControl = function({
  id,
  axes,
  referenceAreas,
  horizontalBarDomains
}) {
  let controlId = `${id}:source-y-axes`;
  return {
    id: controlId,
    resolve: ({ chart, scales, theme }) => {
      let occurrences = /* @__PURE__ */ new Map, labels = [];
      for (let axis of axes) {
        let canonicalId = axisId(axis.yAxisId), occurrence = occurrences.get(canonicalId) ?? 0;
        occurrences.set(canonicalId, occurrence + 1);
        let scaleId = canonicalId === DEFAULT_Y_AXIS_ID ? "y" : `y:${canonicalId}`, scale = horizontalBarDomains === void 0 ? scales[scaleId] ?? scales.y : scales.x;
        if (scale === void 0)
          continue;
        let domain = horizontalBarDomains === void 0 ? scale.domain.filter((value) => typeof value === "number") : horizontalBarDomains[canonicalId] ?? horizontalBarDomains.left ?? [0, 100];
        if (domain.length === 0)
          continue;
        let ticks = scaleLinear().domain(domain).ticks(axis.numTicks === void 0 || !Number.isFinite(axis.numTicks) ? 5 : axis.numTicks), low = Math.min(domain[0] ?? 0, domain.at(-1) ?? 100), high = Math.max(domain[0] ?? 0, domain.at(-1) ?? 100), side = axis.orientation ?? (canonicalId === DEFAULT_Y_AXIS_ID ? "left" : "right"), map = scale.map;
        for (let value of ticks) {
          let reference = referenceAreas.find((area) => {
            if (area.yAxisId !== canonicalId || area.axisLabelColor === null || area.axisLabelColor === "")
              return !1;
            let start = area.y1 ?? low, end = area.y2 ?? high;
            return value >= Math.min(start, end) && value <= Math.max(start, end);
          });
          labels.push({
            kind: "label",
            key: `${scale.id}-tick-label:${JSON.stringify([controlId, canonicalId, occurrence, value])}`,
            x: side === "left" ? chart.x - 4 : chart.x + chart.width + 4,
            y: horizontalBarDomains === void 0 ? map(value) : map(value) - chart.x + chart.y,
            text: axis.formatValue?.(value) ?? (axis.formatLargeNumbers !== !1 && Math.abs(value) >= 1000 ? `${(value / 1000).toFixed(0)}k` : String(value)),
            anchor: side === "left" ? "end" : "start",
            baseline: "middle",
            fontSize: 12,
            style: { fill: reference?.axisLabelColor ?? theme.muted, opacity: 1 }
          });
        }
      }
      return {
        nodes: axes.length === 0 ? [] : [
          {
            kind: "group",
            key: controlId,
            className: "ts-chart__axes",
            ariaHidden: !0,
            children: labels
          }
        ]
      };
    }
  };
};

// effect-ui/chart-core/cartesian/reference-area.ts
import { DateTime as DateTime2, Predicate } from "effect";
import { createMark, lineY, rect } from "@tanstack/charts";
import { text } from "@tanstack/charts/text";
import { decorative as decorative2 } from "@tanstack/charts/mark/decorative";

// effect-ui/chart-core/cartesian/build-state.ts
import { decorative } from "@tanstack/charts/mark/decorative";
var pushDecorative = (marks, mark) => {
  marks.push(decorative(mark));
}, keyAttr = (value) => value.replaceAll(/["\\\n]/g, String.raw`\$&`), yScaleForAxis = (value) => {
  let id = axisId(value);
  return { yScale: id === DEFAULT_Y_AXIS_ID ? "y" : `y:${id}` };
}, yScaleOf = (series) => yScaleForAxis(series.yAxisId);

// effect-ui/chart-core/kit/pattern/presets.ts
import { Match } from "effect";

// effect-ui/chart-core/kit/pattern/pattern-geometry.ts
var DEFAULT_PATTERN_SCALE = 1;

// effect-ui/chart-core/kit/pattern/pattern-preset-helpers.ts
var patternPresetTileSize = (preset, scale = DEFAULT_PATTERN_SCALE) => {
  let base = { height: 6, strokeWidth: 1, width: 6 };
  if (preset === "dots")
    base = { height: 10, strokeWidth: 0, width: 10 };
  else if (preset === "cross")
    base = { height: 8, strokeWidth: 1, width: 8 };
  else if (preset === "circles")
    base = { height: 6, strokeWidth: 1, width: 6 };
  return {
    height: base.height * scale,
    strokeWidth: base.strokeWidth * scale,
    width: base.width * scale
  };
};

// effect-ui/chart-core/kit/pattern/primitives.ts
import { absurd } from "effect";

// effect-ui/chart-core/kit/classes.ts
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
var cn = (...inputs) => twMerge(clsx(inputs));

// effect-ui/chart-core/kit/pattern/resources-runtime.ts
var scopedPatternId = (prefix, id) => id.startsWith(`${prefix}-`) ? id : `${prefix}-${id}`;

// effect-ui/chart-core/cartesian/reference-area.ts
var referenceAreaConfigs = function(children) {
  return children.flatMap((child) => {
    if (child.kind !== "referenceArea")
      return [];
    let { props } = child;
    return [
      {
        yAxisId: contextAxis(props.yAxisId),
        y1: contextBound(props.y1),
        y2: contextBound(props.y2),
        axisLabelColor: props.axisLabelColor ?? null
      }
    ];
  });
};
var contextBound = function(value) {
  if (value === void 0 || !Number.isFinite(value))
    return null;
  return value === 0 ? 0 : value;
};
var referencePatternId = (index) => `refarea-pattern-${index}`, usesPattern = (props) => props.pattern !== void 0 && props.pattern !== "none", contextAxis = (value) => Predicate.isNumber(value) && !Number.isFinite(value) ? "left" : String(value ?? "left");
function referenceMarkers({ id, mid, size, fill, yScaleId, top, bottom }) {
  let triangle = (x, key, y, direction) => ({
    kind: "area",
    key: `${id}:${key}`,
    points: [
      [x - size / 2, y],
      [x + size / 2, y],
      [x, y + direction * size]
    ],
    style: { fill, stroke: "none" }
  });
  return decorative2(createMark(() => ({
    id,
    channels: {},
    render: ({ scales }) => {
      let xScale = scales.x, yScale = scales[yScaleId] ?? scales.y;
      if (xScale === void 0 || yScale === void 0)
        return { nodes: [], points: [] };
      let x = xScale.map(mid), topY = yScale.map(top), bottomY = yScale.map(bottom);
      if (!Number.isFinite(x) || !Number.isFinite(topY) || !Number.isFinite(bottomY))
        return { nodes: [], points: [] };
      return {
        nodes: [
          {
            kind: "group",
            key: id,
            ariaHidden: !0,
            children: [triangle(x, "top", topY, 1), triangle(x, "bottom", bottomY, -1)]
          }
        ],
        points: []
      };
    }
  })));
}
function referenceAreaMarks(props, { index, uid, xDomain, yDomain }) {
  let x1 = props.x1 === void 0 ? xDomain[0] : toDate(props.x1), x2 = props.x2 === void 0 ? xDomain[1] : toDate(props.x2), top = props.y2 ?? yDomain[1], bottom = props.y1 ?? yDomain[0], axis = yScaleForAxis(props.yAxisId), fade = props.fadeEdges === !1 ? "-solid" : "", dash = (props.strokeStyle ?? "dashed") === "dashed" ? (props.strokeDasharray ?? "4,4").replace(",", " ") : void 0, marks = [
    decorative2(rect([props], {
      id: `refarea${fade}:${index}:fill`,
      ...axis,
      x1: () => x1,
      x2: () => x2,
      y1: () => bottom,
      y2: () => top,
      fill: usesPattern(props) ? `url(#${scopedPatternId(uid, referencePatternId(index))})` : props.fill ?? "color-mix(in oklch, var(--chart-foreground-muted) 12%, transparent)",
      fillOpacity: props.fillOpacity ?? 1,
      inset: 0
    })),
    ...["top", "bottom"].map((edge) => {
      let options = {
        id: `refarea${fade}:${index}:${edge}`,
        ...axis,
        x: (value) => value,
        y: () => edge === "top" ? top : bottom,
        stroke: props.stroke ?? "var(--chart-foreground-muted)",
        strokeWidth: props.strokeWidth ?? 1,
        lineCap: "butt"
      };
      return decorative2(lineY([x1, x2], dash === void 0 ? options : { ...options, strokeDasharray: dash }));
    })
  ], label = props.label === void 0 ? [] : [
    decorative2(text([props.label], {
      id: `refarea-label:${index}`,
      ...axis,
      x: () => x2,
      y: () => top,
      dy: -6,
      fontSize: 11,
      anchor: "end",
      fill: props.axisLabelColor ?? "var(--chart-label)",
      text: (label) => label
    }))
  ];
  if (props.showMarkers !== !0)
    return [...marks, ...label];
  return [
    ...marks,
    ...label,
    referenceMarkers({
      id: `refarea-marker:${index}`,
      mid: DateTime2.toDateUtc(DateTime2.makeUnsafe((x1.getTime() + x2.getTime()) / 2)),
      size: props.markerSize ?? 6,
      fill: props.markerColor ?? "var(--chart-1)",
      yScaleId: axis.yScale,
      top,
      bottom
    })
  ];
}

// effect-ui/chart-core/kit/gradient-resources-runtime.ts
var scopedGradientId = function(prefix, id) {
  let safePrefix = prefix.replaceAll(/[^a-zA-Z0-9_-]/gu, "");
  return safePrefix === "" ? id : `${safePrefix}-${id}`;
};

// effect-ui/chart-core/kit/guards.ts
var isNumber = (value) => typeof value === "number", isString = (value) => typeof value === "string", isFunction = (value) => typeof value === "function", hasText = (text) => text !== void 0 && text !== null && text !== "", isFiniteNumber = (value) => isNumber(value) && Number.isFinite(value), leadingFloat = (text) => Number.parseFloat(text), isRecord = (value) => typeof value === "object" && value !== null;

// effect-ui/chart-core/kit/gradients.ts
var userGradients = function(children) {
  let roles = /* @__PURE__ */ new Map;
  for (let child of children) {
    let role = child.carrierRole ?? "customGradient", existing = roles.get(role);
    if (existing === void 0)
      roles.set(role, [child.props]);
    else
      existing.push(child.props);
  }
  return [...roles.values()].flat();
};

// effect-ui/chart-core/candlestick/definition.ts
import { DateTime as DateTime5, Option as Option2 } from "effect";
import { defineChart } from "@tanstack/charts";
import { scaleLinear as scaleLinear3, scaleTime, scaleUtc } from "d3-scale";

// effect-ui/chart-core/candlestick/marks.ts
import { createMark as createMark2 } from "@tanstack/charts";

// effect-ui/chart-core/candlestick/body.ts
var candleBody = function(geometry, staticBody, point, key = geometry.key) {
  let {
    center,
    bodyTop,
    bodyHeight,
    candleWidth,
    wickTop,
    wickHeight,
    fill,
    pattern,
    insideStrokeWidth
  } = geometry, left = center - candleWidth / 2, body = {
    kind: "rect",
    key: `body:${key}`,
    className: `${geometry.className}-body`,
    x: left,
    y: bodyTop,
    width: candleWidth,
    height: bodyHeight,
    radius: 1,
    style: { fill, stroke: fill, strokeWidth: 1 }
  }, rectangles = [
    {
      kind: "rect",
      key: `wick:${key}`,
      className: `${geometry.className}-wick`,
      x: center - 0.75,
      y: wickTop,
      width: 1.5,
      height: wickHeight,
      style: { fill }
    },
    point === void 0 ? body : { ...body, interaction: { point } }
  ];
  if (pattern !== void 0)
    rectangles.push({
      kind: "rect",
      key: `pattern:${key}`,
      className: `${geometry.className}-pattern`,
      x: left,
      y: bodyTop,
      width: candleWidth,
      height: bodyHeight,
      radius: 1,
      style: { fill: pattern }
    });
  if (staticBody && insideStrokeWidth > 0)
    rectangles.push({
      kind: "rect",
      key: `inset:${key}`,
      className: `${geometry.className}-inset`,
      x: left + insideStrokeWidth / 2,
      y: bodyTop + insideStrokeWidth / 2,
      width: candleWidth - insideStrokeWidth,
      height: bodyHeight - insideStrokeWidth,
      radius: 1,
      style: { fill: "none", stroke: fill, strokeWidth: insideStrokeWidth }
    });
  return rectangles;
}, candleGeometryClass = (id, index) => `bkm-candle-geometry-${Array.from(id, (unit) => unit.codePointAt(0)?.toString(16)).join("-")}-${index}`, candleGeometryCss = (rectangles) => rectangles.map((rect) => `.${rect.className}{--bkm-candle-x:${rect.x}px;--bkm-candle-y:${rect.y}px;--bkm-candle-width:${rect.width}px;--bkm-candle-height:${rect.height}px}`).join("");

// effect-ui/chart-core/candlestick/marks.ts
var candleMarks = function({
  id,
  onProjected,
  rows,
  xKey,
  positiveFill,
  negativeFill,
  candleWidth,
  entrance,
  generation,
  bodyPatternPositive,
  bodyPatternNegative,
  insideStrokeWidth,
  solidPositiveFill,
  solidNegativeFill
}) {
  return [
    createMark2(() => ({
      id: CANDLE_MARK_ID,
      channels: {},
      render: ({ scales, chart, surface }) => {
        let { x, y } = scales;
        if (x === void 0 || y === void 0)
          throw Error("Candle requires x/y scales");
        let points = [], geometries = /* @__PURE__ */ new Map, presentationCss = [], nodes = rows.map((row, index) => {
          let date = toDate(row[xKey]), positive = row.close >= row.open, key = `candle:${date.getTime()}`, pattern = positive ? bodyPatternPositive : bodyPatternNegative, hasPattern = pattern !== void 0 && pattern !== "", fill = hasPattern ? positive ? solidPositiveFill : solidNegativeFill : positive ? positiveFill : negativeFill, center = x.map(date), open = y.map(row.open), closeValue = row.close, close = y.map(closeValue), high = y.map(row.high), low = y.map(row.low), bodyTop = Math.min(open, close), bodyHeight = Math.abs(open - close) || 1, point = {
            key,
            markId: CANDLE_MARK_ID,
            group: "close",
            groupLabel: "close",
            datum: row,
            datumIndex: index,
            xValue: date,
            yValue: row.close,
            y1Value: row.open,
            y2Value: closeValue,
            yInterval: "difference",
            x: center,
            y: y.map(row.close),
            color: fill
          };
          points.push(point);
          let geometry = {
            key,
            className: candleGeometryClass(id, index),
            center,
            bodyTop,
            bodyHeight,
            candleWidth,
            wickTop: Math.min(high, low),
            wickHeight: Math.abs(high - low) || 1,
            fill,
            pattern: hasPattern ? pattern : void 0,
            insideStrokeWidth
          };
          geometries.set(key, geometry);
          let children = candleBody(geometry, !entrance, point);
          return presentationCss.push(candleGeometryCss(children)), {
            kind: "group",
            key: entrance ? `enter:${generation}:${key}` : `static:${key}`,
            style: { opacity: entrance ? 0 : 1 },
            className: `bkm-candle bkm-candle-${entrance ? "enter" : "static"} bkm-candle-${index} bkm-candle-${positive ? "positive" : "negative"}`,
            children
          };
        });
        onProjected({ centers: points.map((point) => point.x), css: presentationCss.join("") });
        let highlightKey = `${CANDLE_MARK_ID}:highlight`, focusGuides = entrance ? [] : [
          {
            key: `${CANDLE_MARK_ID}:highlight-guide`,
            markId: CANDLE_MARK_ID,
            chart,
            surface,
            placement: "over",
            motion: !1,
            resolve: ({ focus }) => {
              let geometry = focus === null ? void 0 : geometries.get(focus.primary.key);
              return geometry === void 0 ? void 0 : {
                kind: "group",
                key: highlightKey,
                children: candleBody(geometry, !0, void 0, highlightKey)
              };
            }
          }
        ];
        return {
          nodes: [
            {
              kind: "group",
              key: CANDLE_MARK_ID,
              className: "chart-candlesticks",
              children: nodes
            }
          ],
          points,
          focusGuides
        };
      }
    }), !1)
  ];
}, CANDLE_MARK_ID = "candles";

// effect-ui/chart-core/candlestick/domains.ts
import { DateTime as DateTime3 } from "effect";

// effect-ui/chart-core/cartesian/domains.ts
import { scaleLinear as scaleLinear2 } from "d3-scale";
import { flow, Option, Schema } from "effect";
var visibleRows = function(data, x, domain) {
  if (domain === void 0)
    return data;
  let lo = Math.min(domain[0].getTime(), domain[1].getTime()), hi = Math.max(domain[0].getTime(), domain[1].getTime());
  return data.filter((row) => x(row).getTime() >= lo && x(row).getTime() <= hi);
}, bklitYDomain = function(values) {
  let low = 1 / 0, high = -1 / 0;
  for (let value of values)
    if (Number.isFinite(value))
      low = Math.min(low, value), high = Math.max(high, value);
  if (!Number.isFinite(low))
    return [0, 100];
  let padding = (high - low) * 0.05 || 1, domain = low >= 0 ? [0, high <= 0 ? 100 : high * 1.1] : [low - padding, high + padding], bounds = scaleLinear2().domain(domain).nice().domain();
  return [bounds[0] ?? 0, bounds[1] ?? 100];
}, niced = function(domain) {
  let nice = scaleLinear2().domain(domain).nice().domain();
  return [nice[0] ?? 0, nice[1] ?? 100];
}, fixedYDomains = function(axes, primary) {
  let fixed = /* @__PURE__ */ new Map, requireBounds = (domain) => {
    if (!Number.isFinite(domain[0]) || !Number.isFinite(domain[1]) || domain[0] >= domain[1])
      throw RangeError("yDomain requires two finite, strictly increasing bounds");
    return domain;
  };
  if (primary !== void 0)
    fixed.set(DEFAULT_Y_AXIS_ID, requireBounds(primary));
  let seen = /* @__PURE__ */ new Set;
  for (let axis of axes) {
    if (axis.domain !== void 0)
      requireBounds(axis.domain);
    let id = axisId(axis.yAxisId);
    if (axis.domain === void 0 || seen.has(id))
      continue;
    seen.add(id), fixed.set(id, axis.domain);
  }
  return Object.fromEntries(fixed);
}, finiteNumber = flow(Schema.decodeUnknownOption(Schema.Finite), Option.getOrElse(() => Number.NaN)), toNumber = flow(Number, finiteNumber), seriesValueOf = (kind) => kind === "line" ? toNumber : finiteNumber;

// effect-ui/chart-core/candlestick/domains.ts
var yExtent = function(rows) {
  let { POSITIVE_INFINITY: lo, NEGATIVE_INFINITY: hi } = Number;
  for (let r of rows) {
    let low = num(r.low), high = num(r.high);
    if (Number.isFinite(low))
      lo = Math.min(lo, low);
    if (Number.isFinite(high))
      hi = Math.max(hi, high);
  }
  if (lo === Number.POSITIVE_INFINITY)
    lo = 0;
  if (hi === Number.NEGATIVE_INFINITY)
    hi = 100;
  let pad = (hi - lo) * 0.05 || 1;
  return [lo - pad, hi + pad];
}, xExtent = function(rows, xKey, xDomain, slots) {
  let { POSITIVE_INFINITY: lo, NEGATIVE_INFINITY: hi } = Number;
  if (xDomain)
    lo = xDomain[0].getTime(), hi = xDomain[1].getTime();
  else
    for (let r of rows) {
      let t = toDate(r[xKey]).getTime();
      lo = Math.min(lo, t), hi = Math.max(hi, t);
    }
  if (!Number.isFinite(lo))
    return [date(0), date(1)];
  let count = slots ?? rows.length, pad = count > 1 && hi > lo ? (hi - lo) / (count - 1) / 2 : 43200000;
  return [date(lo - pad), date(hi + pad)];
}, candlestickDomains = function(rows, xKey, xDomain, slots) {
  return {
    x: xExtent(rows, xKey, xDomain, slots),
    y: niced(yExtent(rows))
  };
}, num = (v) => v === null || v === void 0 ? Number.NaN : Number(v), date = (value) => DateTime3.toDateUtc(DateTime3.makeUnsafe(value));

// effect-ui/chart-core/cartesian/grid-mask-runtime.ts
var sourceGridMasks = function(id, width, height, margin, grid) {
  let bounds = {
    x: margin.left,
    y: margin.top,
    width: Math.max(1, width - margin.left - margin.right),
    height: Math.max(1, height - margin.top - margin.bottom)
  }, directions = [];
  if (grid !== void 0 && grid.horizontal !== !1 && grid.fadeHorizontal !== !1)
    directions.push("rows");
  if (grid?.vertical === !0 && grid.fadeVertical === !0)
    directions.push("columns");
  return directions.map((direction) => {
    let className = sourceGridClass(id, direction);
    return { id: `${className}-mask`, className, direction, bounds };
  });
}, sourceGridClass = (id, direction) => `bkm-grid-${Array.from(id, (unit) => unit.codePointAt(0)?.toString(16)).join("-")}-${direction}`, sourceGridCss = (masks) => masks.map((mask) => `.${mask.className}{--bkm-grid-mask:url(#${mask.id})}`).join(""), stops = [
  { offset: "0%", opacity: "0" },
  { offset: "10%", opacity: "1" },
  { offset: "90%", opacity: "1" },
  { offset: "100%", opacity: "0" }
];
function maskAttributes(mask) {
  return {
    id: mask.id,
    maskUnits: "objectBoundingBox",
    maskContentUnits: "userSpaceOnUse"
  };
}
function gradientAttributes(mask) {
  return {
    id: `${mask.id}-gradient`,
    x1: "0%",
    y1: "0%",
    x2: mask.direction === "rows" ? "100%" : "0%",
    y2: mask.direction === "rows" ? "0%" : "100%"
  };
}
function rectAttributes(mask) {
  return {
    x: String(mask.bounds.x),
    y: String(mask.bounds.y),
    width: String(mask.bounds.width),
    height: String(mask.bounds.height),
    fill: `url(#${mask.id}-gradient)`
  };
}
var setSvgAttributes = (element, values) => {
  for (let [name, value] of Object.entries(values))
    element.setAttribute(name, value);
};
function gridMaskResource(svg) {
  let document = svg.ownerDocument, namespace = "http://www.w3.org/2000/svg", nodes = /* @__PURE__ */ new Map;
  return {
    draw: (masks) => {
      let active = new Set(masks?.map((mask) => mask.id));
      for (let [id, node] of nodes)
        if (!active.has(id))
          node.defs.remove(), nodes.delete(id);
      for (let value of masks ?? []) {
        let node = nodes.get(value.id);
        if (node === void 0) {
          let defs = document.createElementNS("http://www.w3.org/2000/svg", "defs"), gradient = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
          setSvgAttributes(gradient, gradientAttributes(value));
          for (let stop of stops) {
            let element = document.createElementNS("http://www.w3.org/2000/svg", "stop");
            setSvgAttributes(element, {
              offset: stop.offset,
              "stop-color": "white",
              "stop-opacity": stop.opacity
            }), gradient.append(element);
          }
          let mask = document.createElementNS("http://www.w3.org/2000/svg", "mask"), rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
          mask.append(rect), defs.append(gradient, mask), svg.append(defs), node = { defs, mask, rect }, nodes.set(value.id, node);
        }
        setSvgAttributes(node.mask, maskAttributes(value)), setSvgAttributes(node.rect, rectAttributes(value));
      }
    }
  };
}

// effect-ui/chart-core/cartesian/grid-guides.ts
import { ruleX, ruleY } from "@tanstack/charts/rule";
import { decorative as decorative3 } from "@tanstack/charts/mark/decorative";
import { createMark as createMark3 } from "@tanstack/charts";
var withoutEdges = function(ticks, hide) {
  return hide && ticks.length > 2 ? ticks.slice(1, -1) : ticks;
}, sourceGridMark = function(mark, presentation, direction) {
  if (presentation === void 0)
    return mark;
  return createMark3((context) => {
    let initialized = mark.initialize(context);
    return {
      ...initialized,
      render: (renderContext) => {
        let scene = initialized.render(renderContext);
        return {
          ...scene,
          nodes: scene.nodes.map((node) => node.kind === "group" && node.key === initialized.id ? {
            ...node,
            className: `${node.className ?? ""} bkm-source-grid ${sourceGridClass(presentation.id, direction)}`
          } : node)
        };
      }
    };
  }, !1);
}, loadingGridProps = function(grid) {
  if (!grid)
    return grid;
  if (grid.shimmer === !0)
    return {
      ...grid,
      stroke: grid.shimmerStroke ?? DEFAULT_SHIMMER_STROKE,
      strokeOpacity: SHIMMER_BASE_OPACITY
    };
  return grid.loadingStroke === void 0 ? grid : { ...grid, stroke: grid.loadingStroke };
}, gridLineStyle = function(grid) {
  return {
    stroke: grid.stroke ?? DEFAULT_GRID_STROKE,
    strokeOpacity: grid.strokeOpacity ?? 1,
    strokeWidth: grid.strokeWidth ?? 1,
    strokeDasharray: (grid.strokeDasharray ?? "4,4").replace(",", " ")
  };
}, gridHostAttrs = function(grid) {
  return {
    "data-bkm-grid-nofade-h": grid?.fadeHorizontal === !1 ? "" : void 0,
    "data-bkm-grid-fade-v": grid?.fadeVertical === !0 ? "" : void 0
  };
}, gridRowGuides = function(grid, scale, axisLabels, axisTicks, presentation) {
  let rows = grid?.numTicksRows ?? DEFAULT_ROW_TICKS, count = axisLabels ? axisTicks ?? DEFAULT_ROW_TICKS : rows;
  if (!grid || grid.horizontal === !1)
    return { native: !1, count, marks: [] };
  let marks = [], native = presentation === void 0 && !grid.rowTickValues && !grid.hideHorizontalEdgeLines && rows === count;
  if (!native) {
    let rowValues = withoutEdges(grid.rowTickValues ?? scale.ticks(rows), grid.hideHorizontalEdgeLines === !0), rowStyle = gridLineStyle(grid);
    marks.push(decorative3(sourceGridMark(ruleY(rowValues, {
      id: presentation === void 0 ? "grid-rows" : "source-grid-rows",
      motion: !1,
      ...rowStyle,
      y: (value) => value
    }), presentation, "rows")));
  }
  return marks.push(...gridHighlightRows(grid)), { native, count, marks };
}, gridHighlightRows = function(grid) {
  let values = grid?.highlightRowValues;
  if (!grid || grid.horizontal === !1 || !values || values.length === 0)
    return [];
  return [
    decorative3(ruleY(values, {
      id: "grid-highlight-rows",
      motion: !1,
      stroke: grid.highlightRowStroke ?? "var(--chart-foreground-muted)",
      strokeDasharray: (grid.highlightRowStrokeDasharray ?? "0").replace(",", " "),
      strokeOpacity: grid.highlightRowStrokeOpacity ?? 1,
      strokeWidth: grid.highlightRowStrokeWidth ?? 1,
      y: (value) => value
    }))
  ];
}, gridColumnGuides = function(grid, scale, presentation) {
  if (grid?.vertical !== !0)
    return [];
  return [
    decorative3(sourceGridMark(ruleX(withoutEdges(scale.ticks(grid.numTicksColumns ?? DEFAULT_COLUMN_TICKS), grid.hideVerticalEdgeLines === !0), {
      id: presentation === void 0 ? "grid-columns" : "source-grid-columns",
      motion: !1,
      ...gridLineStyle(grid),
      x: (value) => value
    }), presentation, "columns"))
  ];
}, DEFAULT_GRID_STROKE = "var(--chart-grid)", DEFAULT_SHIMMER_STROKE = "color-mix(in oklch, var(--bkm-foreground) 68%, transparent)", SHIMMER_BASE_OPACITY = 0.22, DEFAULT_ROW_TICKS = 5, DEFAULT_COLUMN_TICKS = 10;

// effect-ui/chart-core/cartesian/data-ticks.ts
import { DateTime as DateTime4 } from "effect";

// effect-ui/chart-core/cartesian/tick-layout.ts
var selectEvenlySpacedIndices = function(length, targetCount, labels, xPx) {
  if (length <= 0)
    return [];
  if (length === 1)
    return [0];
  if (length <= targetCount)
    return Array.from({ length }, (_unused, index) => index);
  let dedupe = (indices) => {
    let seen = /* @__PURE__ */ new Set, out = [];
    for (let index of indices) {
      let label = labels[index] ?? String(index);
      if (!seen.has(label))
        seen.add(label), out.push(index);
    }
    return out;
  }, minCount = Math.max(2, targetCount - 1), maxCount = Math.min(length, targetCount + 1), bestIndices = indicesForTickCount(length, targetCount), bestScore = scoreLayout(bestIndices, xPx, targetCount), bestCount = bestScore.countDistance;
  for (let tickCount = minCount;tickCount <= maxCount; tickCount += 1)
    for (let raw of allIndexLayouts(length, tickCount)) {
      let indices = dedupe(raw);
      if (indices.length < 2)
        continue;
      let layoutScore = scoreLayout(indices, xPx, targetCount), countDistance = Math.abs(indices.length - targetCount);
      if (isBetter(layoutScore, bestScore, countDistance, bestCount))
        bestIndices = indices, bestScore = layoutScore, bestCount = countDistance;
    }
  return bestIndices;
};
var binomial = (n, k) => {
  if (k < 0 || k > n)
    return 0;
  let result = 1;
  for (let i = 0;i < k; i += 1)
    result = result * (n - i) / (i + 1);
  return result;
}, composePositiveSum = (sum, parts) => {
  if (parts === 1)
    return sum >= 1 ? [[sum]] : [];
  let layouts = [];
  for (let gap = 1;gap <= sum - (parts - 1); gap += 1)
    for (let tail of composePositiveSum(sum - gap, parts - 1))
      layouts.push([gap, ...tail]);
  return layouts;
}, gapsToIndices = (gaps) => {
  let indices = [0], position = 0;
  for (let gap of gaps)
    position += gap, indices.push(position);
  return indices;
}, indicesForTickCount = (length, tickCount) => {
  let span = length - 1;
  if (span <= 0)
    return [0];
  let raw = Array.from({ length: tickCount }, (_unused, index) => Math.round(index / (tickCount - 1) * span)), indices = [...new Set(raw)].sort((a, b) => a - b);
  if (indices[0] !== 0)
    indices.unshift(0);
  if (indices.at(-1) !== span)
    indices.push(span);
  return [...new Set(indices)].sort((a, b) => a - b);
}, allIndexLayouts = (length, tickCount) => {
  let span = length - 1;
  if (span <= 0)
    return [[0]];
  let gapCount = tickCount - 1;
  if (gapCount <= 0)
    return [[0]];
  if (binomial(span - 1, gapCount - 1) > 400)
    return [indicesForTickCount(length, tickCount)];
  return composePositiveSum(span, gapCount).map(gapsToIndices);
}, indexGaps = (indices) => {
  let gaps = [];
  for (let i = 1;i < indices.length; i += 1)
    gaps.push((indices[i] ?? 0) - (indices[i - 1] ?? 0));
  return gaps;
}, smallestGapEdgePreference = (indices) => {
  let gaps = indexGaps(indices), at = gaps.indexOf(Math.min(...gaps));
  if (at === gaps.length - 1)
    return 0;
  return at === 0 ? 1 : 2;
}, scoreLayout = (indices, xPx, targetCount) => {
  if (indices.length < 2) {
    let inf = Number.POSITIVE_INFINITY;
    return { score: inf, symmetryPenalty: inf, countDistance: inf, edgePreference: inf };
  }
  let pixelGaps = [];
  for (let i = 1;i < indices.length; i += 1)
    pixelGaps.push(xPx(indices[i] ?? 0) - xPx(indices[i - 1] ?? 0));
  let minGap = Math.min(...pixelGaps), maxGap = Math.max(...pixelGaps), meanGap = pixelGaps.reduce((sum, gap) => sum + gap, 0) / pixelGaps.length, spreadRatio = meanGap > 0 ? (maxGap - minGap) / meanGap : maxGap - minGap, countDistance = Math.abs(indices.length - targetCount), gaps = indexGaps(indices), smallestIndex = gaps.indexOf(Math.min(...gaps)), interiorPenalty = smallestIndex > 0 && smallestIndex < gaps.length - 1 ? 0.08 : 0, symmetryPenalty = gaps.reduce((penalty, gap, index) => penalty + Math.abs(gap - (gaps.at(-1 - index) ?? gap)), 0) / gaps.length;
  return {
    score: spreadRatio + 0.1 * countDistance + interiorPenalty + symmetryPenalty * 0.02,
    symmetryPenalty,
    countDistance,
    edgePreference: smallestGapEdgePreference(indices)
  };
}, isBetter = (next, best, nextCount, bestCount) => {
  if (next.score < best.score - 0.000001)
    return !0;
  if (Math.abs(next.score - best.score) > 0.000001)
    return !1;
  if (nextCount !== bestCount)
    return nextCount < bestCount;
  if (Math.abs(next.symmetryPenalty - best.symmetryPenalty) > 0.000001)
    return next.symmetryPenalty < best.symmetryPenalty;
  return next.edgePreference < best.edgePreference;
};

// effect-ui/chart-core/cartesian/data-ticks.ts
var dataTickValues = function(rows, x, count, brushed) {
  if (rows.length === 0)
    return [];
  let times = rows.map((row) => x(row).getTime()), labels = times.map((t) => shortDateFmt.format(fromMillis(t))), picked = selectEvenlySpacedIndices(rows.length, count, labels, (i) => times[i] ?? 0), seen = /* @__PURE__ */ new Set, out = [];
  for (let index of picked) {
    let label = labels[index] ?? String(index);
    if (!seen.has(label))
      seen.add(label), out.push(fromMillis(times[index] ?? 0));
  }
  if (brushed) {
    let lastTime = times.at(-1), endTime = Math.max(brushed[0].getTime(), brushed[1].getTime());
    if (lastTime !== void 0 && endTime > lastTime) {
      let extraCount = Math.min(Math.max(1, count - out.length + 1), 3);
      for (let i = 1;i <= extraCount; i += 1) {
        let date = fromMillis(lastTime + i / (extraCount + 1) * (endTime - lastTime)), label = shortDateFmt.format(date);
        if (!seen.has(label))
          seen.add(label), out.push(date);
      }
      let endLabel = shortDateFmt.format(fromMillis(endTime));
      if (!seen.has(endLabel))
        out.push(fromMillis(endTime));
    }
  }
  return out;
}, fromMillis = (value) => DateTime4.toDateUtc(DateTime4.makeUnsafe(value)), shortDateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

// effect-ui/chart-core/cartesian/focus.ts
import { focusGroupX } from "@tanstack/charts/focus";
var navigationPrimary = function(resolved, universe) {
  let first = resolved[0];
  if (first === void 0 || resolved.length < 2)
    return resolved;
  let representative = first;
  for (let point of resolved)
    if (point.y < representative.y || point.y === representative.y && universe.indexOf(point) < universe.indexOf(representative))
      representative = point;
  return representative === first ? resolved : [representative, ...resolved.filter((point) => point !== representative)];
};
function cartesianFocus(margin, size) {
  return {
    group: (points, context) => focusGroupX.group(points, context),
    navigation: (points) => focusGroupX.navigation(points),
    resolve: (points, context) => {
      let { innerWidth: width, innerHeight } = size(), height = Math.max(0, innerHeight);
      if (width > 0 && height > 0 && !(context.x >= margin.left && context.x <= margin.left + width && context.y >= margin.top && context.y <= margin.top + height))
        return [];
      let best = Math.min(...points.map((point) => Math.abs(point.x - context.x))), tied = points.filter((point) => Math.abs(Math.abs(point.x - context.x) - best) <= 0.000001), first = tied[0];
      if (first !== void 0 && tied.length > 1 && tied.some((point) => Math.abs(point.x - first.x) > 0.000001)) {
        let lowerX = Math.min(...tied.map((point) => point.x));
        return navigationPrimary(focusGroupX.resolve(tied.filter((point) => Math.abs(point.x - lowerX) <= 0.000001), context), points);
      }
      return navigationPrimary(focusGroupX.resolve(points, context), points);
    }
  };
}

// effect-ui/chart-core/cartesian/layers.ts
var layer = function(kind, props) {
  return { kind, props };
}, Line = (props) => layer("line", props);

// effect-ui/chart-core/cartesian/tooltip-carriers.ts
var mergeTooltipCarriers = function(children) {
  let tooltip = children.find((child) => child.kind === "tooltip")?.props;
  if (tooltip === void 0)
    return;
  let dot = children.find((child) => child.kind === "tooltipDot")?.props, indicator = children.find((child) => child.kind === "tooltipIndicator")?.props;
  return {
    ...dot === void 0 ? {} : {
      showDots: dot.visible !== !1,
      ...dot.size === void 0 ? {} : { dotSize: dot.size },
      ...dot.strokeWidth === void 0 ? {} : { dotStrokeWidth: dot.strokeWidth },
      ...dot.color === void 0 ? {} : { dotColor: dot.color },
      ...dot.variant === void 0 ? {} : { dotVariant: dot.variant }
    },
    ...indicator === void 0 ? {} : {
      showCrosshair: indicator.visible !== !1,
      ...indicator.colorEdge === void 0 ? {} : { indicatorColor: indicator.colorEdge },
      ...indicator.strokeDasharray === void 0 ? {} : { indicatorDasharray: indicator.strokeDasharray },
      ...indicator.width === void 0 ? {} : { indicatorWidth: indicator.width },
      ...typeof indicator.fadeEdges === "string" ? { indicatorFadeEdges: indicator.fadeEdges } : indicator.fadeEdges === !1 ? { indicatorFadeEdges: "none" } : {},
      ...indicator.fadeLength === void 0 ? {} : { indicatorFadeLength: indicator.fadeLength }
    },
    ...tooltip
  };
};

// effect-ui/chart-core/kit/motion/spring-curve.ts
import { createChartSpring } from "@tanstack/charts/spring";
var GRANULAR_TRAVEL = 5, REST_PX = { delta: 0.5, speed: 2 }, REST_GRANULAR = { delta: 0.005, speed: 0.01 }, restOf = (travel) => Math.abs(travel) < GRANULAR_TRAVEL ? REST_GRANULAR : REST_PX, springs = /* @__PURE__ */ new Map, springOf = (spring, rest) => {
  let key = `${spring.stiffness}/${spring.damping}/${spring.mass}/${rest.delta}/${rest.speed}`, made = springs.get(key);
  if (made === void 0)
    made = createChartSpring({
      damping: spring.damping,
      mass: spring.mass,
      restDelta: rest.delta,
      restSpeed: rest.speed,
      stiffness: spring.stiffness
    }), springs.set(key, made);
  return made;
}, settleMs = (spring, state, stepMs, limitMs) => {
  for (let ms = stepMs;ms < limitMs; ms += stepMs)
    if (spring.sample(ms, state).done)
      return ms;
  return limitMs;
}, springCurve = (spring, options) => {
  let native = springOf(spring, options.rest), state = { from: 0, to: 1, velocity: 0 }, durationMs = "durationMs" in options ? options.durationMs : settleMs(native, state, options.stepMs, options.limitMs), scale = 10 ** options.decimals, stops = [];
  for (let step = 0;step <= options.samples; step += 1) {
    let { value } = native.sample(step / options.samples * durationMs, state);
    stops.push(step === options.samples ? "1" : String(Math.round(value * scale) / scale));
  }
  return { durationMs, ease: `linear(${stops.join(",")})` };
};

// effect-ui/chart-core/kit/motion/springs.ts
var CROSSHAIR_SPRING = { damping: 30, mass: 1, stiffness: 300 }, TOOLTIP_BOX_SPRING = { damping: 20, mass: 1, stiffness: 100 }, HIGHLIGHT_SPRING = { damping: 28, mass: 1, stiffness: 180 }, DATE_PILL_SPRING = { damping: 35, mass: 1, stiffness: 400 }, HOVER_SPRING = { damping: 25, mass: 1, stiffness: 400 }, LIVE_Y_TICK_SPRING = { damping: 24, mass: 1, stiffness: 180 }, GAUGE_NOTCH_ENTER_SPRING = { damping: 20, mass: 1, stiffness: 300 }, MARKER_BODY_SPRING = { damping: 25, mass: 1, stiffness: 300 }, MARKER_BADGE_SPRING = { damping: 20, mass: 1, stiffness: 400 }, MARKER_ITEM_SPRING = { damping: 22, mass: 1, stiffness: 400 }, MARKER_ACT_SPRING = { damping: 17, mass: 1, stiffness: 400 };

// effect-ui/chart-core/cartesian/tooltip-motion.ts
var tooltipBoxMotion = function(props, inheritedCrosshairSpring = CROSSHAIR_SPRING) {
  let base = {
    type: "spring",
    ...TOOLTIP_BOX_SPRING,
    restSpeed: REST_PX.speed,
    restDelta: REST_PX.delta
  };
  if (props?.boxSpringConfig !== void 0)
    return { ...base, ...props.boxSpringConfig };
  if (props?.matchCrosshair === !0)
    return { ...base, ...props.springConfig ?? inheritedCrosshairSpring };
  let damping = props?.damping ?? TOOLTIP_BOX_SPRING.damping;
  if (damping === 0)
    return { type: "tween", duration: 0 };
  if (damping === TOOLTIP_BOX_SPRING.damping)
    return base;
  let stiffness = damping < 20 ? 100 + (20 - damping) / 20 * 400 : 100 - (damping - 20) / 80 * 85;
  return { ...base, stiffness: Math.max(12, Math.round(stiffness)), damping };
};

// effect-ui/chart-core/candlestick/definition.ts
var assertCandlestickLayers = function(children) {
  for (let child of children)
    if (![
      "candlestick",
      "referenceArea",
      "gradient",
      "pattern",
      "grid",
      "xAxis",
      "yAxis",
      "tooltip",
      "tooltipDot",
      "tooltipIndicator"
    ].includes(child.kind))
      throw TypeError(`Candlestick ${child.kind} compilation is not ported yet`);
}, buildCandlestickDefinition = function(data, options) {
  let { props, state } = options;
  assertCandlestickLayers(props.children);
  let candle = props.children.find((child) => child.kind === "candlestick")?.props ?? {}, defaultGradients = [
    { id: scopedGradientId(options.id, "candlestick-positive"), color: POSITIVE },
    { id: scopedGradientId(options.id, "candlestick-negative"), color: NEGATIVE }
  ].map(({ id, color }) => ({
    id,
    x1: 0,
    x2: 0,
    y1: 1,
    y2: 0,
    stops: [
      { offset: 0, color },
      { offset: 1, color }
    ]
  })), defaultPaints = new Map(defaultGradients.map((gradient, index) => [
    index === 0 ? "url(#candlestick-positive)" : "url(#candlestick-negative)",
    `url(#${gradient.id})`
  ])), paint = (value, fallback) => {
    let source = value ?? fallback;
    return defaultPaints.get(source) ?? source;
  }, grid = props.children.find((child) => child.kind === "grid")?.props, xAxis = props.children.find((child) => child.kind === "xAxis")?.props, yAxis = props.children.find((child) => child.kind === "yAxis")?.props, tooltip = mergeTooltipCarriers(props.children), margin = { top: 40, right: 40, bottom: 40, left: 40, ...props.margin }, xKey = props.xDataKey ?? "date", x = (row) => toDate(row[xKey]), xDomain = Option2.isSome(state.brush) ? [date2(state.brush.value.start), date2(state.brush.value.end)] : props.xDomain, domains = candlestickDomains(data, xKey, xDomain, props.xDomainSlotCount), yDomain = yExtent(data), yScale = scaleLinear3().domain(yDomain).nice(), rowGuides = gridRowGuides(grid, yScale, yAxis !== void 0, yAxis?.numTicks, {
    id: options.id
  }), columns = gridColumnGuides(grid, scaleTime().domain(domains.x), { id: options.id }), count = xAxis?.numTicks ?? 5, ticks = xAxis?.tickMode === "domain" ? { count } : { values: dataTickValues(data, x, count) }, formatX = xAxis?.formatValue ?? ((value) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(value)), formatY = (value) => yAxis?.formatValue?.(value) ?? (yAxis?.formatLargeNumbers !== !1 && Math.abs(value) >= 1000 ? `${(value / 1000).toFixed(0)}k` : String(value)), focusPlot = { innerWidth: 0, innerHeight: 0 }, chart = ({
    width,
    height
  }) => {
    let sourceGrid = sourceGridMasks(options.id, width, height, margin, grid), plot = {
      innerWidth: width - margin.left - margin.right,
      innerHeight: height - margin.top - margin.bottom
    };
    focusPlot = plot;
    let slotWidth = Math.max(0, plot.innerWidth) / Math.max(props.xDomainSlotCount ?? data.length, 1), gap = props.candleGap ?? 0.2, bodyWidth = Math.min(props.candleWidth ?? slotWidth * (1 - gap), slotWidth), publish = (candleGeometry) => {
      options.onBuilt({
        candleGeometry,
        sourceGrid,
        width,
        height,
        ...plot,
        margin,
        domains: { x: domains.x, y: { left: domains.y } },
        targetY: { left: domains.y },
        rows: data,
        series: resolveSeries([
          Line({ dataKey: "close", stroke: "var(--chart-line-primary)", showHighlight: !1 })
        ]),
        tickTimes: ("values" in ticks ? ticks.values : scaleUtc().domain(domains.x).ticks(count)).map((value) => value.getTime()),
        gridAttrs: gridHostAttrs(grid),
        resourceCss: sourceGridCss(sourceGrid) + candleGeometry.css,
        resourceAttrs: { "data-bkm-chart": "candlestick" },
        resourceStyle: { "--bkm-faded": String(candle.fadedOpacity ?? 0.3) },
        hoverEnabled: candle.showHoverFade !== !1,
        hover: {
          dim: [],
          highlights: [],
          pl: [],
          times: data.map((row) => x(row).getTime()),
          plSigns: [],
          segmentLeft: null,
          bandClip: `${options.id}-hlband`
        }
      });
    };
    return {
      marks: [
        ...rowGuides.marks,
        ...columns,
        ...candleMarks({
          id: options.id,
          onProjected: publish,
          rows: data,
          xKey,
          positiveFill: paint(candle.positiveFill, "url(#candlestick-positive)"),
          negativeFill: paint(candle.negativeFill, "url(#candlestick-negative)"),
          candleWidth: bodyWidth,
          entrance: !state.revealReady && candle.animate !== !1,
          generation: state.generation,
          bodyPatternPositive: candle.bodyPatternPositive === void 0 ? void 0 : paint(candle.bodyPatternPositive, candle.bodyPatternPositive),
          bodyPatternNegative: candle.bodyPatternNegative === void 0 ? void 0 : paint(candle.bodyPatternNegative, candle.bodyPatternNegative),
          insideStrokeWidth: candle.insideStrokeWidth ?? 0,
          solidPositiveFill: POSITIVE,
          solidNegativeFill: NEGATIVE
        }),
        ...props.children.filter((child) => child.kind === "referenceArea").flatMap(({ props: reference }, index) => referenceAreaMarks(reference, { index, uid: options.id, xDomain: domains.x, yDomain }))
      ],
      gradients: [
        ...defaultGradients,
        ...userGradients(props.children.filter((child) => child.kind === "gradient"))
      ],
      margin,
      theme: {
        foreground: "var(--chart-foreground)",
        muted: "var(--chart-label)",
        grid: "var(--chart-grid)",
        background: "transparent",
        palette: [
          "var(--chart-1)",
          "var(--chart-2)",
          "var(--chart-3)",
          "var(--chart-4)",
          "var(--chart-5)"
        ]
      },
      scales: {
        x: {
          scale: scaleUtc().domain(domains.x),
          grid: !1,
          axis: xAxis === void 0 ? !1 : {
            line: !1,
            ticks: { ...ticks, size: 0, padding: 14.4, format: formatX },
            tickLabels: { fontSize: 12, opacity: 1, thin: !1 }
          }
        },
        y: {
          scale: yScale,
          grid: rowGuides.native && grid ? gridLineStyle(grid) : !1,
          axis: yAxis === void 0 ? !1 : {
            line: !1,
            ticks: { count: rowGuides.count, size: 0, format: formatY },
            tickLabels: !1
          }
        }
      }
    };
  }, chartOptions = {
    controls: [
      sourceYAxisControl({
        id: options.id,
        axes: props.children.filter((child) => child.kind === "yAxis").map((child) => child.props),
        referenceAreas: referenceAreaConfigs(props.children)
      })
    ],
    focus: cartesianFocus(margin, () => focusPlot),
    focusRing: !1,
    maxFocusDistance: Number.POSITIVE_INFINITY,
    tooltip: tooltip === void 0 || options.tooltipExtension === void 0 ? !1 : {
      use: options.tooltipExtension,
      anchor: { x: "value", y: "plot-top" },
      offset: 16,
      sticky: !1,
      motion: tooltipBoxMotion(tooltip)
    }
  };
  return defineChart({ chart }, chartOptions);
}, POSITIVE = "var(--color-emerald-500, oklch(69.6% 0.17 162.48))", NEGATIVE = "var(--color-red-500, oklch(63.7% 0.237 25.331))", date2 = (value) => DateTime5.toDateUtc(DateTime5.makeUnsafe(value));

// effect-ui/chart-core/candlestick/entrance-resource.ts
import { animateVisualElement, SVGVisualElement } from "motion-dom-effect-ui-charts";

// effect-ui/chart-core/kit/motion/transition-options.ts
import { Predicate as Predicate2 } from "effect";

// effect-ui/chart-core/kit/motion/easing.ts
var cubicBezier = function(x1, y1, x2, y2) {
  let ax = 3 * x1 - 3 * x2 + 1, bx = 3 * x2 - 6 * x1, cx = 3 * x1, ay = 3 * y1 - 3 * y2 + 1, by = 3 * y2 - 6 * y1, cy = 3 * y1, sampleX = (t) => ((ax * t + bx) * t + cx) * t, sampleY = (t) => ((ay * t + by) * t + cy) * t, slopeX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0)
      return 0;
    if (x >= 1)
      return 1;
    let t = x;
    for (let i = 0;i < 8; i += 1) {
      let err = sampleX(t) - x;
      if (Math.abs(err) < 0.00001)
        return sampleY(t);
      let d = slopeX(t);
      if (Math.abs(d) < 0.000001)
        break;
      t -= err / d;
    }
    let lo = 0, hi = 1;
    t = x;
    for (let i = 0;i < 20; i += 1) {
      let v = sampleX(t);
      if (Math.abs(v - x) < 0.00001)
        break;
      if (v < x)
        lo = t;
      else
        hi = t;
      t = (lo + hi) / 2;
    }
    return sampleY(t);
  };
};
var REVEAL_BEZIER = [0.85, 0, 0.15, 1], REVEAL_EASING = cubicBezier(...REVEAL_BEZIER), REVEAL_CSS_EASE = `cubic-bezier(${REVEAL_BEZIER.join(",")})`;

// effect-ui/chart-core/kit/motion/phase.ts
var DEFAULT_ANIMATION_DURATION_MS = 1100, DEFAULT_ANIMATION_EASING = `cubic-bezier(${REVEAL_BEZIER.join(", ")})`, DEFAULT_CHART_ENTER_TRANSITION = {
  duration: DEFAULT_ANIMATION_DURATION_MS / 1000,
  ease: REVEAL_BEZIER,
  type: "tween"
};

// effect-ui/chart-core/kit/motion/transition-options.ts
var isGenerator = (value) => Predicate2.isFunction(value), singleEase = (value) => {
  if (Predicate2.isFunction(value))
    return value;
  if (Predicate2.isString(value))
    switch (value) {
      case "linear":
      case "easeIn":
      case "easeOut":
      case "easeInOut":
      case "circIn":
      case "circOut":
      case "circInOut":
      case "backIn":
      case "backOut":
      case "backInOut":
      case "anticipate":
        return value;
      default:
        throw Error(`Unknown Motion easing: ${value}`);
    }
  let [a, b, c, d] = value;
  if (value.length === 4 && Predicate2.isNumber(a) && Predicate2.isNumber(b) && Predicate2.isNumber(c) && Predicate2.isNumber(d))
    return [a, b, c, d];
  throw Error("Expected a Motion easing function, name or cubic bezier");
}, mountProgressOptions = (transition, fallback = DEFAULT_CHART_ENTER_TRANSITION) => {
  let { type, ease, ...fields } = transition ?? fallback;
  if (type !== void 0 && type !== !1 && type !== "tween" && type !== "spring" && type !== "keyframes" && type !== "inertia" && type !== "decay" && !isGenerator(type))
    throw Error("Unsupported Motion animation generator");
  let options = { ...fields };
  if (type !== void 0)
    options.type = type;
  if (ease !== void 0)
    options.ease = !Predicate2.isString(ease) && !Predicate2.isFunction(ease) && ease.some((value) => !Predicate2.isNumber(value)) ? ease.map((value) => {
      if (Predicate2.isNumber(value))
        throw TypeError("Mixed Motion easing list");
      return singleEase(value);
    }) : singleEase(ease);
  return options;
};

// effect-ui/chart-core/candlestick/entrance-resource.ts
function animateNode(node, property, target) {
  let originalStyles = (property === "opacity" ? ["opacity"] : ["transform", "transform-origin", "transform-box"]).map((name) => ({
    name,
    value: node.style.getPropertyValue(name),
    priority: node.style.getPropertyPriority(name)
  })), originalOpacity = node.getAttribute("opacity"), visual = new SVGVisualElement({
    visualState: {
      latestValues: { [property]: 0 },
      renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {}, attrs: {} }
    },
    props: {},
    presenceContext: null,
    reducedMotionConfig: "never"
  });
  visual.mount(node);
  let value = visual.getValue(property, 0);
  return visual.render(), animateVisualElement(visual, target), () => {
    value?.stop(), visual.unmount(), value?.destroy();
    for (let { name, value: oldValue, priority } of originalStyles)
      if (oldValue === "")
        node.style.removeProperty(name);
      else
        node.style.setProperty(name, oldValue, priority);
    if (property === "opacity")
      if (originalOpacity === null)
        node.removeAttribute("opacity");
      else
        node.setAttribute("opacity", originalOpacity);
  };
}
function candleEntranceResource(element, props) {
  let entries = /* @__PURE__ */ new Map, snapshot, state, disposed = !1, refresh = () => {
    if (disposed || snapshot === void 0 || state === void 0)
      return;
    let carrier = props().children.find((child) => child.kind === "candlestick"), entering = !state.revealReady && carrier?.props.animate !== !1, active = /* @__PURE__ */ new Set, groups = element.querySelectorAll("g.bkm-candle");
    for (let [index, group] of [...groups].entries()) {
      let center = snapshot.candleGeometry?.centers[index];
      if (center === void 0)
        delete group.dataset.bkmCx;
      else
        group.dataset.bkmCx = String(center);
      if (!entering || !group.classList.contains("bkm-candle-enter"))
        continue;
      active.add(group);
      let old = entries.get(group);
      if (old?.epoch === state.generation)
        continue;
      old?.release();
      let delay = index * state.configuration.animationDuration * 0.6 / Math.max(snapshot.rows.length, 1) / 1000, transition = { ...mountProgressOptions(props().enterTransition), delay }, releases = [
        animateNode(group, "opacity", {
          opacity: 1,
          transition: { ...transition, opacity: { duration: 0.15 } }
        })
      ];
      for (let rect of group.querySelectorAll("rect"))
        releases.push(animateNode(rect, "scaleY", { scaleY: 1, transition }));
      entries.set(group, {
        epoch: state.generation,
        release: () => {
          for (let release of releases)
            release();
        }
      });
    }
    for (let [node, entry] of entries)
      if (!active.has(node))
        entry.release(), node.style.opacity = "1", entries.delete(node);
  };
  return {
    draw: (next) => {
      snapshot = next;
    },
    update: (next) => {
      state = next, refresh();
    },
    refresh,
    destroy: () => {
      disposed = !0;
      for (let entry of entries.values())
        entry.release();
      entries.clear();
      for (let node of element.querySelectorAll("g.bkm-candle"))
        delete node.dataset.bkmCx;
    }
  };
}

// effect-ui/charts/candlestick-engine-entry.ts
var interaction = (props, revealReady) => ({
  sweepCycles: {},
  dragAnchor: Option3.none(),
  focusCandidates: Option3.none(),
  domains: {},
  viewport: Option3.none(),
  yDomainFrom: {},
  updateStep: "none",
  configuration: {
    status: "ready",
    animationDuration: props.animationDuration ?? 1100,
    yDomainTween: !1,
    yDomainTweenDuration: 500,
    revealSignature: ""
  },
  phase: "ready",
  generation: 0,
  elapsedPulseMs: Option3.none(),
  phaseClockReady: !1,
  phaseClockAt: Option3.none(),
  yTweens: !1,
  revealReady,
  selection: Option3.none(),
  brush: Option3.none(),
  hoveredLegend: Option3.none(),
  hoveredProfitLossLegend: Option3.none()
}), presentation = (props) => ({
  ...props.margin === void 0 ? {} : { margin: props.margin },
  ...props.candleWidth === void 0 ? {} : { candleWidth: props.candleWidth },
  ...props.candleGap === void 0 ? {} : { candleGap: props.candleGap },
  ...props.xDomainSlotCount === void 0 ? {} : { xDomainSlotCount: props.xDomainSlotCount },
  ...props.xDomain === void 0 ? {} : { xDomain: [new Date(props.xDomain[0]), new Date(props.xDomain[1])] },
  children: [
    {
      kind: "candlestick",
      props: {
        ...props.fadedOpacity === void 0 ? {} : { fadedOpacity: props.fadedOpacity },
        ...props.animate === void 0 ? {} : { animate: props.animate },
        ...props.positiveFill === void 0 ? {} : { positiveFill: props.positiveFill },
        ...props.negativeFill === void 0 ? {} : { negativeFill: props.negativeFill },
        ...props.insideStrokeWidth === void 0 ? {} : { insideStrokeWidth: props.insideStrokeWidth }
      }
    },
    { kind: "xAxis", props: {} },
    ...props.tooltip === !0 ? [{ kind: "tooltip", props: {} }] : [],
    ...props.yAxis === !1 ? [] : [{ kind: "yAxis", props: {} }],
    ...props.grid === !1 ? [] : [{ kind: "grid", props: {} }]
  ]
}), definition = (props, state, onBuilt, tooltipExtension) => buildCandlestickDefinition(props.data, {
  id: props.id,
  ...tooltipExtension === void 0 ? {} : { tooltipExtension },
  props: presentation(props),
  state,
  onBuilt,
  clock: () => 0
}), candlestickScene = (props) => {
  let runtime = createChartRuntime();
  try {
    return runtime.render(definition(props, interaction(props, !0), () => {}), plotServerSize(props, 300));
  } finally {
    runtime.destroy();
  }
}, mountCandlestick = (surface, initial, panel, observe) => {
  let attachment = panel === void 0 ? void 0 : acquireTooltipAttachment(surface, panel);
  attachment?.park();
  let tooltip = panel === void 0 ? void 0 : nativeTooltip(panel, void 0, attachment?.park), props = initial, reduced = surface.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)"), state = interaction(props, props.animate === !1 || reduced?.matches === !0), renderer = new CartesianMotionRenderer, entrance = candleEntranceResource(surface, () => presentation(props)), style = surface.ownerDocument.createElement("style"), options = () => ({
    renderer: renderer.get(void 0, 500),
    definition: definition(props, state, (snapshot) => {
      style.textContent = snapshot.resourceCss ?? "";
      for (let [name, value] of Object.entries(snapshot.resourceAttrs ?? {}))
        surface.setAttribute(name, value);
      for (let [name, value] of Object.entries(snapshot.resourceStyle ?? {}))
        surface.style.setProperty(name, String(value));
      entrance.draw(snapshot), surface.toggleAttribute("data-bkm-ready", state.revealReady);
    }, tooltip),
    idPrefix: `${props.id}-live`,
    ariaLabel: props.ariaLabel,
    ...plotHostSize(props, 300),
    onFocusChange: (focus) => {
      let index = focus === null ? -1 : props.data.indexOf(focus.datum);
      observe?.(index < 0 ? null : index);
    }
  }), host;
  try {
    host = mountSceneViewport(surface, options()), surface.append(style), entrance.update(state);
  } catch (error) {
    throw entrance.destroy(), style.remove(), attachment?.release(), error;
  }
  let settle = () => {
    state = { ...state, revealReady: !0 }, host.update(options()), entrance.update(state);
  }, timer = setTimeout(settle, (props.animationDuration ?? 1100) * 1.6 + 200), reduce = () => {
    if (reduced?.matches)
      clearTimeout(timer), settle();
  };
  return reduced?.addEventListener("change", reduce), {
    update(next) {
      props = next, host.update(options()), entrance.update(state);
    },
    destroy() {
      clearTimeout(timer), reduced?.removeEventListener("change", reduce), entrance.destroy();
      try {
        host.destroy();
      } finally {
        attachment?.release();
      }
      style.remove();
    }
  };
};
export {
  candlestickScene,
  mountCandlestick
};
