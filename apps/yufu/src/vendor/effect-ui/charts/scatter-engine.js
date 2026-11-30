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

// effect-ui/charts/scatter-engine-entry.ts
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

// effect-ui/charts/scatter-engine-entry.ts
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

// effect-ui/chart-core/scatter/pointer.ts
function scatterPointer(times, margin, size) {
  let invertX;
  return {
    project: (context) => {
      invertX = context.scales.x?.invert;
    },
    resolve: (point) => {
      if (point.x < margin.left || point.x > margin.left + size.innerWidth || point.y < margin.top || point.y > margin.top + size.innerHeight)
        return null;
      let value = invertX?.(point.x);
      if (!(value instanceof Date) || times.length === 0)
        return null;
      let time = value.getTime(), upper = 1;
      while (upper < times.length && (times[upper] ?? 1 / 0) < time)
        upper += 1;
      let left = times[upper - 1], right = times[upper];
      if (left === void 0)
        return null;
      return right !== void 0 && time - left > right - time ? upper : upper - 1;
    }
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

// effect-ui/chart-core/cartesian/grid-guides.ts
import { ruleX, ruleY } from "@tanstack/charts/rule";
import { decorative as decorative3 } from "@tanstack/charts/mark/decorative";
import { createMark as createMark2 } from "@tanstack/charts";
var withoutEdges = function(ticks, hide) {
  return hide && ticks.length > 2 ? ticks.slice(1, -1) : ticks;
}, sourceGridMark = function(mark, presentation, direction) {
  if (presentation === void 0)
    return mark;
  return createMark2((context) => {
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

// effect-ui/chart-core/scatter/context-domains.ts
import { DateTime as DateTime3, Schema as Schema2 } from "effect";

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

// effect-ui/chart-core/scatter/series.ts
var resolveScatterSeries = function(table) {
  return propsFor(table, "scatter").map((p, index) => {
    let gradientTo = gradientEnd(p.yGradient), palette = CHART_PALETTE[index % CHART_PALETTE.length] ?? "var(--chart-1)", tooltipColor = firstNonEmpty(p.fill, p.stroke) ?? palette, fill = gradientTo ?? p.fill ?? p.stroke ?? palette, stroke = p.stroke ?? fill, ringWidth = p.strokeWidth ?? 2;
    return {
      yPaint: seriesPaint(p),
      dataKey: p.dataKey,
      yAxisId: axisId2(p.yAxisId),
      fill,
      stroke,
      radius: p.radius ?? 5,
      ringWidth,
      ringGap: p.ringGap ?? 2,
      outlineWidth: p.outlineWidth ?? 0,
      outlineColor: p.outlineColor ?? stroke,
      animate: p.animate ?? !0,
      dim: p.fadeOnHover ?? !0,
      inactiveOpacity: p.inactiveOpacity ?? 0.5,
      inactiveBlur: p.inactiveBlur ?? 2,
      enterBlur: p.enterBlur ?? 2,
      activeScale: p.showActiveHighlight ?? !0 ? 1.35 : 1,
      tooltipColor
    };
  });
}, scatterYDomain = function(values) {
  let max = 0;
  for (let v of values)
    if (Number.isFinite(v) && v > max)
      max = v;
  return niced([0, max <= 0 ? 100 : max * 1.1]);
}, CHART_PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)"
], GRADIENT_TO = "var(--color-emerald-500, oklch(69.6% 0.17 162.48))", GRADIENT_FROM = "var(--color-red-500, oklch(63.7% 0.237 25.331))", DEFAULT_Y_AXIS = "left", axisId2 = (value) => value === void 0 ? DEFAULT_Y_AXIS : String(value), gradientEnd = (gradient) => {
  if (gradient === void 0 || gradient === !1)
    return null;
  return gradient === !0 ? GRADIENT_TO : gradient.to ?? GRADIENT_TO;
}, firstNonEmpty = (...values) => values.find((v) => v !== void 0 && v !== ""), seriesPaint = (props) => {
  let gradient = props.yGradient;
  if (gradient === void 0 || gradient === !1)
    return { kind: "solid" };
  return {
    kind: "gradient",
    from: gradient === !0 ? GRADIENT_FROM : gradient.from ?? GRADIENT_FROM,
    to: gradient === !0 ? GRADIENT_TO : gradient.to ?? GRADIENT_TO,
    stroke: props.stroke === void 0,
    outline: props.outlineColor === void 0 && props.stroke === void 0
  };
};

// effect-ui/chart-core/scatter/context-domains.ts
var isCoordinate = Schema2.is(Schema2.Finite);
function scatterYScales(sourceScales, yAxes, guides, grid) {
  let scales = {};
  for (let [id, sourceScale] of sourceScales) {
    let axis = yAxes.find((candidate) => axisId(candidate.yAxisId) === id), primary = id === "left", ticks = { count: primary ? guides.count : axis?.numTicks ?? 5 }, side = primary ? axis?.orientation : axis?.orientation ?? "right", scaleId = primary ? "y" : `y:${id}`, scaleOption = {
      scale: sourceScale,
      grid: primary && guides.native && grid !== void 0 ? gridLineStyle(grid) : !1,
      axis: axis === void 0 ? { line: !1, ticks: { ...ticks, size: 0 }, tickLabels: !1 } : {
        line: !1,
        ticks: {
          ...ticks,
          size: 0,
          format: (value) => axis.formatValue?.(value) ?? (axis.formatLargeNumbers !== !1 && Math.abs(value) >= 1000 ? `${(value / 1000).toFixed(0)}k` : String(value))
        },
        tickLabels: !1
      }
    };
    if (!primary)
      scaleOption = { ...scaleOption, channel: "y" };
    if (side !== void 0)
      scaleOption = { ...scaleOption, side };
    scales[scaleId] = scaleOption;
  }
  return scales;
}

// effect-ui/chart-core/scatter/definition.ts
import { DateTime as DateTime5, Schema as Schema5 } from "effect";
import { defineChart } from "@tanstack/charts";
import { focusGroupX } from "@tanstack/charts/focus";
import { scaleLinear as scaleLinear3, scaleTime, scaleUtc } from "d3-scale";

// effect-ui/chart-core/scatter/marks.ts
import { Schema as Schema3 } from "effect";
import { dot } from "@tanstack/charts";
var seriesMarks = function(s, deps) {
  let { input, data, xOf, colorDomain, colorRange } = deps, { revealed } = input, marks = [], yOf = (d) => {
    let value = d[s.dataKey];
    return isFiniteNumber(value) ? value : Number.NaN;
  }, indices = revealed ? data.flatMap((d, index) => Number.isFinite(yOf(d)) ? [index] : []) : [], rows = indices.flatMap((index) => data[index] === void 0 ? [] : [data[index]]), keyOf = (_d, { index }) => `${s.dataKey}:${indices[index]}`, pre = s.dim ? "" : "nodim:", common = {
    ...yScaleForAxis(s.yAxisId),
    x: xOf,
    z: () => s.dataKey
  };
  if (s.outlineWidth > 0) {
    let ringOuter = s.ringWidth > 0 ? s.radius + s.ringGap + s.ringWidth : s.radius;
    marks.push(deps.present(dot(rows, {
      ...common,
      motion: !1,
      id: `${pre}${s.dataKey}:outline`,
      y: yOf,
      key: keyOf,
      r: ringOuter + s.outlineWidth / 2,
      fill: "none",
      stroke: s.outlineColor,
      strokeWidth: s.outlineWidth
    }), "outline", indices));
  }
  if (s.ringWidth > 0 && s.stroke === s.fill) {
    let discKey = `${s.dataKey}:disc`, ringKey = `${s.dataKey}:ring`;
    colorDomain.push(discKey, ringKey), colorRange.push(s.fill, "none"), marks.push(deps.present(dot(rows.flatMap((d) => [d, d]), {
      ...common,
      motion: !1,
      id: `${pre}${s.dataKey}`,
      y: yOf,
      color: (_d, { index }) => index % 2 === 0 ? discKey : ringKey,
      key: (d, { index }) => `${keyOf(d, { index: Math.floor(index / 2) })}:${index % 2}`,
      r: (_d, { index }) => index % 2 === 0 ? s.radius : s.radius + s.ringGap + s.ringWidth / 2,
      stroke: s.stroke,
      strokeWidth: s.ringWidth
    }), "paired", indices));
  } else if (marks.push(deps.present(dot(rows, {
    ...common,
    motion: !1,
    id: `${pre}${s.dataKey}`,
    y: yOf,
    key: keyOf,
    r: s.radius,
    fill: s.fill
  }), "disc", indices)), s.ringWidth > 0)
    marks.push(deps.present(dot(rows, {
      ...common,
      motion: !1,
      id: `${pre}${s.dataKey}:ring`,
      y: yOf,
      key: keyOf,
      r: s.radius + s.ringGap + s.ringWidth / 2,
      fill: "none",
      stroke: s.stroke,
      strokeWidth: s.ringWidth
    }), "ring", indices));
  return marks;
}, isFiniteNumber = Schema3.is(Schema3.Finite);

// effect-ui/chart-core/scatter/motion-scene.ts
import { Predicate as Predicate2 } from "effect";
import { createMark as createMark3 } from "@tanstack/charts";

// effect-ui/chart-core/scatter/paint-runtime.ts
import { Match as Match2, Struct } from "effect";
var scatterPaintMark = function(mark, series, id, index, role, projected, indices, margin, revealDuration, occurrences, project) {
  return {
    ...mark,
    initialize: (context) => {
      let initialized = mark.initialize(context);
      return {
        ...initialized,
        render: (renderContext) => {
          project(renderContext);
          let scene = initialized.render(renderContext), rowIndices = /* @__PURE__ */ new Set, css = [], entrance = [], seriesClass = scatterSeriesClass(id, index);
          css.push(`.${seriesClass}{--bkm-scatter-inactive:${series.inactiveOpacity};--bkm-scatter-blur:${series.inactiveBlur}px}`);
          let visit = (node) => {
            if (node.kind === "group")
              return { ...node, children: node.children.map(visit) };
            if (node.kind !== "dot")
              return node;
            let pointIndex = node.interaction?.point?.datumIndex;
            if (role === "paired" && pointIndex === void 0)
              throw TypeError("A paired scatter dot requires its public point slot");
            let shapeRole;
            if (role === "paired")
              shapeRole = pointIndex !== void 0 && pointIndex % 2 === 0 ? "disc" : "ring";
            else
              shapeRole = role;
            let className = `bkm-scatter-point-${safe(id)}-${index}-${safe(node.key)}`, point = node.interaction?.point;
            if (point === void 0)
              throw Error("Scatter paint requires its actual public point");
            let slot = role === "paired" ? Math.floor(point.datumIndex / 2) : point.datumIndex, occurrence = indices[slot];
            if (occurrence === void 0)
              throw Error("Scatter requires its resolved row occurrence");
            occurrences.set(point, occurrence), rowIndices.add(occurrence);
            let frame = scatterPointClass(id, index, occurrence), localX = node.x - margin.left, localY = node.y - margin.top, extent = series.radius + (series.ringWidth > 0 ? series.ringGap + series.ringWidth : 0) + Math.max(0, series.outlineWidth) + (series.activeScale > 1 ? series.radius * 0.35 : 0) + 2, delay = renderContext.chart.width > 0 ? Math.max(0, localX - extent) / renderContext.chart.width * revealDuration / 1000 : 0;
            entrance.push({ className: frame, delay, blur: series.enterBlur }), css.push(`.${frame}{--bkm-scatter-transform:translate(${localX}px,${localY}px);--bkm-scatter-enter-blur:${series.enterBlur}px}`, `.${className}{--bkm-scatter-radius:${node.radius}px}`);
            let paint = scatterRolePaint(series, id, index, shapeRole);
            return {
              ...node,
              key: JSON.stringify([node.key, point.datumIndex]),
              x: 0,
              y: 0,
              className: `${node.className ?? ""} ${className}`,
              style: shapeRole === "disc" ? { ...Struct.omit(node.style ?? {}, ["stroke", "strokeWidth"]), fill: paint } : { ...node.style, stroke: paint }
            };
          }, nodes = scene.nodes.map(visit);
          return projected({
            rowIndices: [...rowIndices],
            css: css.join(""),
            entrance,
            gradients: roleGradients(series, id, index, renderContext.chart.height, role)
          }), { ...scene, nodes };
        }
      };
    }
  };
}, scatterRolePaint = function(series, id, index, role) {
  let fallback = Match2.value(role).pipe(Match2.when("disc", () => series.fill), Match2.when("ring", () => series.stroke), Match2.when("outline", () => series.outlineColor), Match2.exhaustive);
  return series.yPaint.kind === "gradient" && (role === "disc" || (role === "ring" ? series.yPaint.stroke : series.yPaint.outline)) && roleRadius(series, role) > 0 && Number.isFinite(roleRadius(series, role)) ? `url(#${gradientId(id, index, role)})` : fallback;
}, roleGradients = function(series, id, index, height, role) {
  let paint = series.yPaint;
  if (paint.kind === "solid")
    return [];
  return (role === "paired" ? ["disc", "ring"] : [role]).flatMap((value) => {
    let radius = roleRadius(series, value);
    if (!(radius > 0) || !Number.isFinite(radius) || value === "ring" && !paint.stroke || value === "outline" && !paint.outline)
      return [];
    return [
      {
        id: gradientId(id, index, value),
        from: paint.from,
        to: paint.to,
        y1: 0.5 + height / (2 * radius)
      }
    ];
  });
}, safe = (value) => Array.from(value, (unit) => unit.codePointAt(0)?.toString(16)).join("-"), scatterSeriesClass = (scope, index) => `bkm-scatter-series-${safe(scope)}-${index}`, scatterPointClass = (scope, series, row) => `bkm-scatter-frame-${safe(scope)}-${series}-${row}`, gradientId = (id, series, role) => `bkm-scatter-${safe(id)}-${series}-${role}-gradient`, roleRadius = (series, role) => Match2.value(role).pipe(Match2.when("disc", () => series.radius), Match2.when("ring", () => series.radius + series.ringGap + series.ringWidth / 2), Match2.when("outline", () => (series.ringWidth > 0 ? series.radius + series.ringGap + series.ringWidth : series.radius) + series.outlineWidth / 2), Match2.exhaustive), attributes = (gradient) => ({
  id: gradient.id,
  gradientUnits: "objectBoundingBox",
  x1: "0",
  x2: "0",
  y1: String(gradient.y1),
  y2: "0.5"
});
function scatterPaintResource(svg) {
  let document = svg.ownerDocument, nodes = /* @__PURE__ */ new Map;
  return (projection) => {
    let active = new Set(projection?.gradients.map((gradient) => gradient.id));
    for (let [id, node] of nodes)
      if (!active.has(id))
        node.remove(), nodes.delete(id);
    for (let gradient of projection?.gradients ?? []) {
      let node = nodes.get(gradient.id);
      if (node === void 0)
        node = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient"), node.append(document.createElementNS("http://www.w3.org/2000/svg", "stop"), document.createElementNS("http://www.w3.org/2000/svg", "stop")), svg.append(node), nodes.set(gradient.id, node);
      for (let [name, value] of Object.entries(attributes(gradient)))
        node.setAttribute(name, value);
      let [from, to] = [...node.children];
      from?.setAttribute("offset", "0%"), from?.setAttribute("stop-color", gradient.from), to?.setAttribute("offset", "100%"), to?.setAttribute("stop-color", gradient.to);
    }
  };
}

// effect-ui/chart-core/scatter/motion-scene.ts
var scatterSeriesScene = function(marks, rows, series, scope, seriesIndex, margin, entering, generation, renderer, occurrences) {
  return createMark3((context) => {
    let children = marks.map((mark) => mark.initialize(context)), primary = children[0];
    if (primary === void 0)
      throw Error("A scatter series requires its ordinary disc projection");
    let id = `scatter-series:${series.dataKey}`, channels = Object.fromEntries(children.flatMap((child, index) => Object.entries(child.channels).map(([key, channel]) => [
      `${index}:${key}`,
      { ...channel, scale: channel.scale ?? key }
    ])));
    return {
      ...primary,
      id,
      channels,
      motion: !1,
      render: (renderContext) => {
        let scenes = children.map((child) => child.render(renderContext)), points = scenes.flatMap((scene) => scene.points ?? scene.nodes.flatMap(leaves).map((node) => {
          let point = node.interaction?.point;
          if (point === void 0 || !originalPoint(point, rows))
            throw Error("Scatter requires its original typed leaf point");
          return point;
        })), groups = /* @__PURE__ */ new Map;
        for (let node of scenes.flatMap((scene) => scene.nodes).flatMap(leaves)) {
          let point = node.interaction?.point;
          if (point === void 0)
            throw Error("Scatter paint requires its original public point");
          let index = occurrences.get(point);
          if (index === void 0)
            throw Error("Scatter requires its original point occurrence");
          let current = groups.get(index);
          if (current === void 0)
            groups.set(index, { point, dots: [node] });
          else
            current.dots.push(node);
        }
        let markers = [...groups].map(([index, { point, dots }]) => {
          let className = scatterPointClass(scope, seriesIndex, index), phase = entering ? `enter:${generation}` : "static";
          return {
            kind: "group",
            key: `${id}:${index}:${phase}`,
            className,
            translateX: point.x - margin.left,
            translateY: point.y - margin.top,
            children: [
              {
                kind: "group",
                key: `${id}:${index}:paint`,
                className: entering ? "bkm-scatter-enter" : "bkm-scatter-static",
                ...entering ? { style: { opacity: 0 } } : {},
                children: dots
              }
            ]
          };
        }), base = {
          kind: "group",
          key: `${id}:base`,
          className: `bkm-scatter-base${series.dim ? " bkm-scatter-dim" : ""}`,
          children: markers
        };
        return {
          nodes: [
            {
              kind: "group",
              key: id,
              className: `bkm-scatter-series ${scatterSeriesClass(scope, seriesIndex)}`,
              translateX: margin.left,
              translateY: margin.top,
              children: [base]
            }
          ],
          ...points.length === 0 ? {} : { points },
          focusAnchors: scenes.flatMap((scene) => scene.focusAnchors ?? []),
          focusGuides: scenes.flatMap((scene) => scene.focusGuides ?? [])
        };
      }
    };
  }, !1, renderer);
}, leaves = (node) => {
  if (node.kind === "group")
    return node.children.flatMap(leaves);
  return node.kind === "dot" ? [node] : [];
}, originalPoint = (point, rows) => rows.some((row) => row === point.datum) && point.xValue instanceof Date && Predicate2.isNumber(point.yValue);

// effect-ui/chart-core/scatter/overlay.ts
import { Option as Option2, Predicate as Predicate3, Schema as Schema4 } from "effect";
var tooltipOverlay = function({ paintScope, tooltipProps, series, data, xOf, pill }) {
  let head = series.at(0), labelIndex = /* @__PURE__ */ new Map, labels = data.map((row, i) => (labelIndex.set(xOf(row).getTime(), i), shortDateFmt.format(xOf(row)))), valueOf = (dataKey) => (row) => {
    let value = Option2.getOrElse(finiteNumber2(row[dataKey]), () => Number.NaN);
    return Number.isFinite(value) ? value : void 0;
  }, dots = [];
  for (let [index, s] of series.entries()) {
    if (!s.dim)
      continue;
    let k = s.activeScale, ringOuter = s.ringWidth > 0 ? s.radius + s.ringGap + s.ringWidth : s.radius;
    dots.push({
      yAxis: s.yAxisId,
      valueOf: valueOf(s.dataKey),
      glide: !1,
      shapes: [
        ...s.outlineWidth > 0 ? [
          {
            r: (ringOuter + s.outlineWidth / 2) * k,
            fill: "none",
            stroke: scatterRolePaint(s, paintScope, index, "outline"),
            strokeWidth: s.outlineWidth * k
          }
        ] : [],
        {
          r: s.radius * k,
          fill: scatterRolePaint(s, paintScope, index, "disc"),
          stroke: "none",
          strokeWidth: 0
        },
        ...s.ringWidth > 0 ? [
          {
            r: (s.radius + s.ringGap + s.ringWidth / 2) * k,
            fill: "none",
            stroke: scatterRolePaint(s, paintScope, index, "ring"),
            strokeWidth: s.ringWidth * k
          }
        ] : []
      ]
    });
  }
  if (tooltipProps.showDots !== !1)
    for (let s of series)
      dots.push({
        yAxis: s.yAxisId,
        valueOf: valueOf(s.dataKey),
        glide: !0,
        shapes: [
          {
            r: tooltipProps.dotSize ?? 5,
            fill: colorOr(tooltipProps.dotColor, s.tooltipColor),
            stroke: "var(--chart-background)",
            strokeWidth: 2
          }
        ]
      });
  return {
    crosshair: head && tooltipProps.showCrosshair !== !1 ? {
      color: colorOr(tooltipProps.indicatorColor, "var(--chart-crosshair)"),
      dash: tooltipProps.indicatorDasharray,
      fadeEdges: tooltipProps.indicatorFadeEdges ?? "both",
      fadeLength: tooltipProps.indicatorFadeLength ?? 10,
      width: 1
    } : null,
    dots,
    indexOf: (time) => labelIndex.get(time) ?? 0,
    pill: head && pill !== void 0 && tooltipProps.showDatePill !== !1 ? { labels, layout: pill } : null
  };
}, shortDateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }), finiteNumber2 = Schema4.decodeUnknownOption(Schema4.Finite), colorOr = (value, fallback) => Predicate3.isString(value) ? value : fallback;

// effect-ui/chart-core/cartesian/layers.ts
var layer = function(kind, props) {
  return { kind, props };
}, Line = (props) => layer("line", props);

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
  let times = rows.map((row) => x(row).getTime()), labels = times.map((t) => shortDateFmt2.format(fromMillis(t))), picked = selectEvenlySpacedIndices(rows.length, count, labels, (i) => times[i] ?? 0), seen = /* @__PURE__ */ new Set, out = [];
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
        let date = fromMillis(lastTime + i / (extraCount + 1) * (endTime - lastTime)), label = shortDateFmt2.format(date);
        if (!seen.has(label))
          seen.add(label), out.push(date);
      }
      let endLabel = shortDateFmt2.format(fromMillis(endTime));
      if (!seen.has(endLabel))
        out.push(fromMillis(endTime));
    }
  }
  return out;
}, fromMillis = (value) => DateTime4.toDateUtc(DateTime4.makeUnsafe(value)), shortDateFmt2 = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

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

// effect-ui/chart-core/kit/guards.ts
var isNumber = (value) => typeof value === "number", isString = (value) => typeof value === "string", isFunction = (value) => typeof value === "function", hasText = (text) => text !== void 0 && text !== null && text !== "", isFiniteNumber2 = (value) => isNumber(value) && Number.isFinite(value), leadingFloat = (text) => Number.parseFloat(text), isRecord = (value) => typeof value === "object" && value !== null;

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

// effect-ui/chart-core/scatter/definition.ts
var buildScatterDefinition = function(data, options) {
  let { props, state } = options, { occurrences } = options, series = resolveScatterSeries(props.children), gradients = userGradients(props.children.filter((child) => child.kind === "gradient")), tooltip = mergeTooltipCarriers(props.children), grid = props.children.find((child) => child.kind === "grid")?.props, xAxis = props.children.find((child) => child.kind === "xAxis")?.props, yAxes = props.children.filter((child) => child.kind === "yAxis").map((child) => child.props), margin = { top: 40, right: 40, bottom: 40, left: 40, ...props.margin }, x = (row) => toDate(row[props.xDataKey ?? "date"]), times = data.map((row) => x(row).getTime()), minT = times.length > 0 ? Math.min(...times) : 0, maxT = times.length > 0 ? Math.max(...times) : 1, span = Math.max(1, maxT - minT), xPad = (series.length > 0 ? Math.max(...series.map((s) => s.radius)) : 5) + 10, live = { innerWidth: 0, innerHeight: 0 }, pointer = scatterPointer(times, margin, live);
  options.onPointerResolver(pointer.resolve);
  let valuesByAxis = /* @__PURE__ */ new Map;
  for (let s of series) {
    let values = valuesByAxis.get(s.yAxisId) ?? [];
    values.push(...data.map((row) => {
      let coordinate = row[s.dataKey];
      return isScatterCoordinate(coordinate) ? coordinate : Number.NaN;
    })), valuesByAxis.set(s.yAxisId, values);
  }
  if (!valuesByAxis.has("left"))
    valuesByAxis.set("left", []);
  let domains = new Map([...valuesByAxis].map(([id, values]) => [id, scatterYDomain(values)])), primaryAxis = yAxes.find((axis) => axisId(axis.yAxisId) === "left"), guides = gridRowGuides(grid, scaleLinear3().domain(domains.get("left") ?? [0, 100]), primaryAxis !== void 0, primaryAxis?.numTicks, { id: options.id }), liveInput = {
    revealed: state.phaseClockReady
  }, yAxisScales = new Map([...domains].map(([id, domain]) => [id, scaleLinear3().domain(domain)])), scales = scatterYScales(yAxisScales, yAxes, guides, grid), count = xAxis?.numTicks ?? 5, ticks = xAxis?.tickMode === "domain" ? { count } : { values: dataTickValues(data, x, count) }, formatX = xAxis?.formatValue ?? ((value) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(value)), xDomainAt = (width) => {
    let plot = Math.max(1, width - margin.left - margin.right - xPad * 2);
    if (maxT === minT)
      return [date(minT - 1), date(maxT + 1)];
    let padMs = xPad * span / plot;
    return [date(minT - padMs), date(maxT + padMs)];
  }, chart = ({
    width,
    height
  }) => {
    let sourceGrid = sourceGridMasks(options.id, width, height, margin, grid);
    live.innerWidth = Math.max(1, width - margin.left - margin.right), live.innerHeight = height - margin.top - margin.bottom;
    let xDomain = xDomainAt(width), dim = series.find((s) => s.dim), publish = (scatterPaint) => {
      options.onBuilt({
        scatterPaint,
        sourceGrid,
        width,
        height,
        innerWidth: live.innerWidth,
        innerHeight: live.innerHeight,
        margin,
        domains: { x: xDomain, y: Object.fromEntries(domains) },
        targetY: Object.fromEntries(domains),
        rows: data,
        rowIndices: scatterPaint.rowIndices,
        series: resolveSeries(series.map((s) => Line({
          dataKey: s.dataKey,
          stroke: s.tooltipColor,
          yAxisId: s.yAxisId,
          showHighlight: !1
        }))),
        overlayModel: tooltip === void 0 ? null : tooltipOverlay({
          tooltipProps: tooltip,
          paintScope: options.id,
          series,
          data,
          xOf: x,
          pill: null
        }),
        tickTimes: ("values" in ticks ? ticks.values : scaleUtc().domain(xDomain).ticks(count)).map((value) => value.getTime()),
        gridAttrs: gridHostAttrs(grid),
        resourceAttrs: { "data-bkm-chart": "scatter" },
        resourceCss: sourceGridCss(sourceGrid) + scatterPaint.css,
        resourceStyle: {
          "--bkm-inactive": String(dim?.inactiveOpacity ?? 1),
          "--bkm-blur": String(dim?.inactiveBlur ?? 0),
          "--bkm-enter-blur": String(series[0]?.enterBlur ?? 2)
        },
        hoverEnabled: dim !== void 0,
        hover: {
          dim: [],
          highlights: [],
          pl: [],
          times,
          plSigns: [],
          segmentLeft: null,
          bandClip: `${options.id}-hlband`
        }
      });
    }, colors = { domain: [], range: [] }, projections = [], marks = [], projectionCount = 0, collectProjection = (projection) => {
      if (projections.push(projection), projections.length === projectionCount)
        publish({
          rowIndices: [...new Set(projections.flatMap((value) => value.rowIndices))].toSorted((left, right) => left - right),
          css: projections.map((value) => value.css).join(""),
          gradients: projections.flatMap((value) => value.gradients),
          entrance: projections.flatMap((value) => value.entrance)
        }), projections.length = 0;
    };
    for (let [index, s] of series.entries()) {
      let children = seriesMarks(s, {
        input: liveInput,
        data,
        xOf: x,
        present: (mark, role, indices) => scatterPaintMark(mark, s, options.id, index, role, collectProjection, indices, margin, (props.enterTransition?.duration ?? 1.1) * 1000, occurrences, pointer.project),
        colorDomain: colors.domain,
        colorRange: colors.range
      });
      projectionCount += children.length, marks.push(scatterSeriesScene(children, data, s, options.id, index, margin, s.animate && !state.revealReady, state.generation, options.renderer, occurrences));
    }
    if (marks.length === 0)
      publish({ rowIndices: [], css: "", gradients: [], entrance: [] });
    let specification = {
      marks: [
        ...guides.marks,
        ...gridColumnGuides(grid, scaleTime().domain(xDomain), { id: options.id }),
        ...marks
      ],
      gradients,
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
          scale: scaleUtc().domain(xDomain),
          grid: !1,
          axis: xAxis === void 0 ? !1 : {
            line: !1,
            ticks: { ...ticks, size: 0, padding: 14.4, format: formatX },
            tickLabels: { fontSize: 12, opacity: 1, thin: !1 }
          }
        },
        ...scales,
        y: scales.y ?? { scale: scaleLinear3().domain([0, 100]), axis: !1 }
      }
    };
    return colors.domain.length === 0 ? specification : { ...specification, color: colors };
  }, focus = {
    ...focusGroupX,
    resolve(points, context) {
      let occurrence = pointer.resolve(context);
      return occurrence === null ? [] : focusGroupX.resolve(points.filter((point) => occurrences.get(point) === occurrence), context);
    }
  }, chartOptionsBase = {
    controls: [
      sourceYAxisControl({
        id: options.id,
        axes: yAxes,
        referenceAreas: referenceAreaConfigs(props.children)
      })
    ],
    motion: !1,
    focusRing: !1,
    maxFocusDistance: Number.POSITIVE_INFINITY,
    tooltip: tooltip === void 0 || options.tooltipExtension === void 0 ? !1 : {
      use: options.tooltipExtension,
      anchor: { x: "value", y: "plot-top" },
      offset: 16,
      sticky: !1,
      motion: tooltipBoxMotion(tooltip)
    }
  }, chartOptions = tooltip === void 0 ? chartOptionsBase : { focus, ...chartOptionsBase };
  return defineChart({ chart }, chartOptions);
}, date = (value) => DateTime5.toDateUtc(DateTime5.makeUnsafe(Math.trunc(value))), isScatterCoordinate = Schema5.is(Schema5.Finite);

// effect-ui/chart-core/scatter/paint-layer.ts
import { createCanvasChartRenderer } from "@tanstack/charts/canvas";
import { renderChartSvg } from "@tanstack/charts/svg";

// effect-ui/chart-core/scatter/layer-painter.ts
var staticAttributes = function(element, target, preserveMotion) {
  for (let name of STATIC_ATTRIBUTES) {
    if (preserveMotion && (name === "opacity" || name === "filter" || name === "style"))
      continue;
    set(element, name, target.getAttribute(name) ?? void 0);
  }
}, groupClip = function(element, clips, clip, path, prefix) {
  if (clip === void 0) {
    element.removeAttribute("clip-path");
    return;
  }
  let document = element.ownerDocument, id = `bkm-scatter-clip-${opaqueId(JSON.stringify([prefix, path]))}`, definition = document.createElementNS(SVG_NS, "clipPath"), rectangle = document.createElementNS(SVG_NS, "rect");
  definition.setAttribute("id", id), definition.setAttribute("clipPathUnits", "userSpaceOnUse");
  for (let name of ["x", "y", "width", "height"])
    rectangle.setAttribute(name, String(clip[name]));
  definition.append(rectangle), clips.append(definition), element.setAttribute("clip-path", `url(#${id})`);
}, SVG_NS = "http://www.w3.org/2000/svg", STATIC_ATTRIBUTES = [
  "class",
  "aria-hidden",
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-opacity",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "opacity",
  "filter",
  "style"
], opaqueId = (value) => Array.from(value, (unit) => unit.codePointAt(0)?.toString(16)).join("-"), set = (element, name, value) => {
  if (value === void 0)
    element.removeAttribute(name);
  else
    element.setAttribute(name, value);
};
function scatterLayerPainter(svg) {
  let document = svg.ownerDocument, view = document.defaultView;
  if (view === null)
    throw Error("A mounted Scatter surface requires its browser document");
  let adopt = (parent) => {
    let entries = /* @__PURE__ */ new Map;
    for (let element of parent.children) {
      let key = element.getAttribute("data-ts-key");
      if (!(element instanceof view.SVGElement) || key === null)
        continue;
      if (element.localName === "g" || element.localName === "circle")
        entries.set(key, {
          element,
          kind: element.localName === "g" ? "group" : "dot",
          children: adopt(element)
        });
    }
    return entries;
  }, root = svg.querySelector(":scope > g.bkm-scatter-content") ?? document.createElementNS("http://www.w3.org/2000/svg", "g");
  if (root.setAttribute("class", "bkm-scatter-content"), root.setAttribute("data-ts-key", "bkm-scatter-content"), root.parentNode !== svg)
    svg.append(root);
  let resources = svg.querySelector(":scope > defs.bkm-scatter-resources") ?? document.createElementNS("http://www.w3.org/2000/svg", "defs");
  resources.setAttribute("class", "bkm-scatter-resources");
  let clips = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  clips.setAttribute("class", "bkm-scatter-clips"), svg.prepend(resources, clips);
  for (let definition of svg.querySelectorAll("defs"))
    if (definition !== resources && definition !== clips)
      definition.remove();
  let entries = adopt(root), update = (nodes, parent, previous, serialized, path, prefix) => {
    let active = /* @__PURE__ */ new Set, serializedChildren = new Map([...serialized.children].flatMap((element) => {
      let key = element.getAttribute("data-ts-key");
      return key === null ? [] : [[key, element]];
    })), cursor = parent.firstChild;
    for (let node of nodes) {
      if (node.kind !== "group" && node.kind !== "dot")
        throw Error("The Scatter paint surface accepts only its resolved groups and dots");
      let target = serializedChildren.get(node.key);
      if (target === void 0)
        throw Error("Public SVG serialization must retain the opaque Scatter Scene key");
      active.add(node.key);
      let entry = previous.get(node.key), retained = entry !== void 0 && entry.kind === node.kind;
      if (!retained || entry === void 0)
        entry?.element.remove(), entry = {
          element: document.createElementNS("http://www.w3.org/2000/svg", node.kind === "group" ? "g" : "circle"),
          kind: node.kind,
          children: /* @__PURE__ */ new Map
        }, previous.set(node.key, entry);
      let element = entry.element;
      element.setAttribute("data-ts-key", node.key);
      let motionOwned = node.kind === "group" && node.className === "bkm-scatter-enter";
      staticAttributes(element, target, retained && motionOwned);
      for (let [property, attribute] of [
        ["strokeWidth", "stroke-width"],
        ["strokeOpacity", "stroke-opacity"],
        ["fillOpacity", "fill-opacity"],
        ["opacity", "opacity"]
      ]) {
        if (retained && motionOwned && property === "opacity")
          continue;
        let value = node.style?.[property];
        if (value !== void 0)
          element.setAttribute(attribute, String(value));
      }
      if (element !== cursor)
        parent.insertBefore(element, cursor);
      cursor = element.nextSibling;
      let nextPath = [...path, node.key];
      if (node.kind === "group") {
        let { translateX = 0, translateY = 0, clip } = node;
        set(element, "transform", translateX === 0 && translateY === 0 ? void 0 : `translate(${translateX} ${translateY})`), groupClip(element, clips, clip, nextPath, prefix), update(node.children, element, entry.children, target, nextPath, prefix);
      } else
        element.setAttribute("cx", String(node.x)), element.setAttribute("cy", String(node.y)), element.setAttribute("r", String(node.radius));
    }
    for (let [key, entry] of previous)
      if (!active.has(key))
        entry.element.remove(), previous.delete(key);
  };
  return {
    render: (nodes, markup, options) => {
      let template = document.createElement("template");
      template.innerHTML = markup;
      let serialized = template.content.querySelector("svg > g.bkm-scatter-content");
      if (serialized === null)
        throw Error("Scatter requires its public serialized SVG content");
      resources.replaceChildren(...[...template.content.querySelectorAll("defs")].flatMap((defs) => [...defs.children].filter((node) => node.localName !== "clipPath").map((node) => document.importNode(node, !0)))), clips.replaceChildren(), update(nodes, root, entries, serialized, [], options.idPrefix ?? "scatter");
    },
    destroy: () => {
      entries.clear(), svg.remove();
    }
  };
}

// effect-ui/chart-core/scatter/paint-layer.ts
var markup = function(scene, options) {
  return renderChartSvg({
    ...scene,
    nodes: [
      {
        kind: "group",
        key: "bkm-scatter-content",
        className: "bkm-scatter-content",
        children: scene.nodes
      }
    ]
  }, { ...options, className: `${options.className ?? ""} bkm-scatter-island` });
}, createScatterPaintLayer = function() {
  let compositor = createCanvasChartRenderer(), composed = /* @__PURE__ */ new WeakMap, layer = {
    id: "bklit-scatter-paint",
    kind: "chart-layer-renderer",
    compose: (defaultRenderer) => {
      let previous = composed.get(defaultRenderer);
      if (previous !== void 0)
        return previous;
      let base = compositor.compose(defaultRenderer), renderer = {
        ...base,
        mount: (container, requestRender) => {
          let surface = base.mount(container, requestRender);
          return {
            renderer,
            element: surface.element,
            get defaultElement() {
              return surface.defaultElement ?? surface.element;
            },
            get layers() {
              return surface.layers ?? [];
            },
            supportsStateFocus: !0,
            clientToScene: (...args) => surface.clientToScene?.(...args) ?? null,
            getPresentationPoints: () => surface.getPresentationPoints?.(),
            subscribePresentationPoints: (listener) => surface.subscribePresentationPoints?.(listener) ?? (() => {}),
            paintFocus: (...args) => surface.paintFocus(...args),
            destroy: surface.destroy,
            render: (scene, options) => {
              surface.render(scene, options);
              let view = container.ownerDocument.defaultView;
              if (view !== null && surface.element instanceof view.HTMLElement)
                surface.element.classList.add("h-[var(--bkm-scatter-height)]"), surface.element.style.setProperty("--bkm-scatter-height", `${scene.height}px`);
            }
          };
        }
      };
      return composed.set(defaultRenderer, renderer), renderer;
    },
    prerender: markup,
    mount: (container) => {
      let document = container.ownerDocument, svg = container.querySelector(":scope > svg.bkm-scatter-island") ?? document.createElementNS(SVG_NS2, "svg");
      if (svg.classList.add("bkm-scatter-island"), svg.setAttribute("aria-hidden", "true"), svg.setAttribute("width", "100%"), svg.setAttribute("height", "100%"), svg.classList.add("block", "overflow-visible", "absolute", "inset-0", "w-full", "h-full"), svg.parentNode !== container)
        container.replaceChildren(svg);
      let painter = scatterLayerPainter(svg);
      return {
        renderer: layer,
        element: svg,
        supportsStateFocus: !0,
        render: (scene, options) => {
          svg.setAttribute("viewBox", `0 0 ${scene.width} ${scene.height}`), painter.render(scene.nodes, markup(scene, options), options);
        },
        paintFocus: () => {
          return;
        },
        destroy: painter.destroy
      };
    }
  };
  return layer;
}, SVG_NS2 = "http://www.w3.org/2000/svg";

// effect-ui/chart-core/scatter/entrance-resource.ts
import { animateVisualElement, SVGVisualElement } from "motion-dom-effect-ui-charts";
function enterPoint(node, blur, delay) {
  let styles = ["opacity", "filter"].map((name) => ({
    name,
    value: node.style.getPropertyValue(name),
    priority: node.style.getPropertyPriority(name)
  })), attributes = ["opacity", "filter"].map((name) => ({
    name,
    value: node.getAttribute(name)
  })), visual = new SVGVisualElement({
    visualState: {
      latestValues: { opacity: 0, filter: `blur(${blur}px)` },
      renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {}, attrs: {} }
    },
    props: {},
    presenceContext: null,
    reducedMotionConfig: "never"
  });
  visual.mount(node);
  let alpha = visual.getValue("opacity", 0), filter = visual.getValue("filter", `blur(${blur}px)`);
  return visual.render(), animateVisualElement(visual, {
    opacity: 1,
    filter: "blur(0px)",
    transition: { delay, duration: 0.5, ease: [0.85, 0, 0.15, 1] }
  }), () => {
    alpha?.stop(), filter?.stop(), visual.unmount(), alpha?.destroy(), filter?.destroy();
    for (let { name, value, priority } of styles)
      if (value === "")
        node.style.removeProperty(name);
      else
        node.style.setProperty(name, value, priority);
    for (let { name, value } of attributes)
      if (value === null)
        node.removeAttribute(name);
      else
        node.setAttribute(name, value);
  };
}
function scatterEntranceResource(element) {
  let entries = /* @__PURE__ */ new Map, snapshot, state, disposed = !1, refresh = () => {
    if (disposed || snapshot === void 0 || state === void 0)
      return;
    let active = /* @__PURE__ */ new Set, islands = [...element.querySelectorAll("svg.bkm-scatter-island")].filter((svg) => svg.closest('[data-bkm-chart="scatter"]') === element);
    if (!state.revealReady)
      for (let point of snapshot.scatterPaint?.entrance ?? []) {
        let node = islands.map((svg) => svg.querySelector(`.${point.className} > g.bkm-scatter-enter`)).find((node) => node !== null) ?? null;
        if (node === null || active.has(node))
          continue;
        active.add(node);
        let previous = entries.get(node);
        if (previous?.generation === state.generation)
          continue;
        previous?.release(), entries.set(node, {
          generation: state.generation,
          release: enterPoint(node, point.blur, point.delay)
        });
      }
    for (let [node, entry] of entries)
      if (!active.has(node))
        entry.release(), entries.delete(node);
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
    }
  };
}

// effect-ui/charts/scatter-engine-entry.ts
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
  phaseClockReady: !0,
  phaseClockAt: Option3.none(),
  yTweens: !1,
  revealReady,
  selection: Option3.none(),
  brush: Option3.none(),
  hoveredLegend: Option3.none(),
  hoveredProfitLossLegend: Option3.none()
}), presentation = (props) => ({
  ...props.margin === void 0 ? {} : { margin: props.margin },
  children: [
    ...props.series.map(({ label: _label, ...series }) => ({
      kind: "scatter",
      props: { ...series, fadeOnHover: !1 }
    })),
    { kind: "xAxis", props: {} },
    ...props.tooltip === !0 ? [{ kind: "tooltip", props: {} }] : [],
    ...(props.yAxis === !1 ? [] : [.../* @__PURE__ */ new Set(["left", ...props.series.map((s) => s.yAxisId ?? "left")])]).map((yAxisId) => ({
      kind: "yAxis",
      props: { yAxisId }
    })),
    ...props.grid === !1 ? [] : [{ kind: "grid", props: {} }]
  ],
  ...props.animationDuration === void 0 ? {} : { enterTransition: { duration: props.animationDuration / 1000 } }
}), compile = (props, state, onBuilt, renderer, occurrences, tooltipExtension) => buildScatterDefinition(props.data, {
  id: props.id,
  ...tooltipExtension === void 0 ? {} : { tooltipExtension },
  props: presentation(props),
  state,
  onBuilt,
  renderer,
  occurrences,
  clock: () => 0,
  onPointerResolver: () => {}
}), scatterScene = (props) => {
  let runtime = createChartRuntime(), paint, css = "";
  try {
    return { scene: runtime.render(compile({ ...props, id: `${props.id}-ssr` }, interaction(props, !0), (snapshot) => {
      paint = snapshot.scatterPaint, css = snapshot.resourceCss ?? "";
    }, createScatterPaintLayer(), /* @__PURE__ */ new WeakMap), plotServerSize(props, 300)), paint, css };
  } finally {
    runtime.destroy();
  }
}, mountScatter = (surface, initial, panel, observe) => {
  let attachment = panel === void 0 ? void 0 : acquireTooltipAttachment(surface, panel);
  attachment?.park();
  let tooltip = panel === void 0 ? void 0 : nativeTooltip(panel, void 0, attachment?.park), props = initial, reduced = surface.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)"), state = interaction(props, reduced?.matches === !0 || props.series.every((s) => s.animate === !1)), renderer = new CartesianMotionRenderer, layer = createScatterPaintLayer(), occurrences = /* @__PURE__ */ new WeakMap, entrance = scatterEntranceResource(surface), style = surface.ownerDocument.createElement("style"), gradients = surface.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "svg");
  gradients.setAttribute("width", "0"), gradients.setAttribute("height", "0"), gradients.setAttribute("aria-hidden", "true"), gradients.style.position = "absolute", surface.append(style, gradients);
  let paint = scatterPaintResource(gradients), gridMasks = gridMaskResource(gradients), options = () => (Object.assign(surface.style, plotStyle(props, 300)), {
    renderer: renderer.get(void 0, 500),
    definition: compile(props, state, (snapshot) => {
      style.textContent = snapshot.resourceCss ?? "";
      for (let [name, value] of Object.entries(snapshot.resourceAttrs ?? {}))
        surface.setAttribute(name, value);
      for (let [name, value] of Object.entries(snapshot.resourceStyle ?? {}))
        surface.style.setProperty(name, String(value));
      gridMasks.draw(snapshot.sourceGrid), paint(snapshot.scatterPaint), entrance.draw(snapshot);
    }, layer, occurrences, tooltip),
    idPrefix: `${props.id}-live`,
    ariaLabel: props.ariaLabel,
    ...plotHostSize(props, 300),
    onFocusChange: (focus) => {
      let index = focus === null ? -1 : props.data.indexOf(focus.datum);
      observe?.(index < 0 ? null : index);
    }
  }), host;
  try {
    host = mountSceneViewport(surface, options()), surface.append(style, gradients), entrance.update(state);
  } catch (error) {
    throw entrance.destroy(), style.remove(), gradients.remove(), attachment?.release(), error;
  }
  let settle = () => {
    state = { ...state, revealReady: !0 }, host.update(options()), entrance.update(state), surface.dataset.bkmReady = "";
  };
  if (state.revealReady)
    surface.dataset.bkmReady = "";
  let timer = setTimeout(settle, (props.animationDuration ?? 1100) + 600), reduce = () => {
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
      style.remove(), gradients.remove();
    }
  };
};
export {
  mountScatter,
  scatterScene
};
