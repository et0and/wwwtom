// Built from shared Bklit TypeScript geometry, drawing and scoped lifecycles. MIT; see NOTICE.
// effect-ui/charts/bar-composed-engine-entry.ts
import { curveCatmullRom } from "d3-shape";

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

// effect-ui/charts/bar-composed-engine-entry.ts
import { createChartRuntime as createChartRuntime2 } from "@tanstack/charts";

// effect-ui/chart-core/cartesian/motion-renderer.ts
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

// effect-ui/chart-core/cartesian/font-renderer.ts
import { createChartRuntime } from "@tanstack/charts";

// effect-ui/chart-core/cartesian/font-measurement.ts
var stretch = function(value) {
  switch (value) {
    case "ultra-condensed":
    case "extra-condensed":
    case "condensed":
    case "semi-condensed":
    case "normal":
    case "semi-expanded":
    case "expanded":
    case "extra-expanded":
    case "ultra-expanded":
      return value;
    default: {
      let percent = value === "" ? Number.NaN : Number(value.replace("%", ""));
      if (!Number.isFinite(percent))
        return "normal";
      if (percent <= 50)
        return "ultra-condensed";
      if (percent <= 62.5)
        return "extra-condensed";
      if (percent <= 75)
        return "condensed";
      if (percent <= 87.5)
        return "semi-condensed";
      if (percent < 112.5)
        return "normal";
      if (percent < 125)
        return "semi-expanded";
      if (percent < 150)
        return "expanded";
      if (percent < 200)
        return "extra-expanded";
      return "ultra-expanded";
    }
  }
}, textDirection = function(value) {
  if (value === "rtl" || value === "ltr")
    return value;
  return "inherit";
}, measureBounds = function(context, text, options, weight) {
  let scale = Number.isFinite(options.fontScale) && options.fontScale > 0 ? options.fontScale : 1, size = options.fontSize * scale;
  context.font = `${options.fontStyle} ${options.fontWeight ?? weight} ${size}px ${options.fontFamily}`, context.fontStretch = stretch(options.fontStretch), context.textAlign = options.anchor === "middle" ? "center" : options.anchor, context.textBaseline = options.baseline === "auto" ? "alphabetic" : options.baseline, context.direction = options.direction, context.letterSpacing = `${options.letterSpacing * scale}px`;
  let measured = context.measureText(text), { actualBoundingBoxLeft: left, actualBoundingBoxRight: right, actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } = measured;
  if ([left, right, ascent, descent].every(Number.isFinite) && (left + right > 0 || measured.width === 0) && (ascent + descent > 0 || measured.width === 0))
    return { x: -left, y: -ascent, width: left + right, height: ascent + descent };
  let width = Number.isFinite(measured.width) ? Math.max(0, measured.width) : 0, end = options.direction === "rtl" ? "start" : "end", x = options.anchor === end ? -width : 0, y = options.baseline === "hanging" ? 0 : -size * 0.8;
  return {
    x: options.anchor === "middle" ? -width / 2 : x,
    y: options.baseline === "middle" ? -size / 2 : y,
    width,
    height: size
  };
};
function typographyOf(element) {
  let css = element.ownerDocument.defaultView?.getComputedStyle(element), spacing = Number((css?.letterSpacing ?? "").replace("px", ""));
  return {
    typography: {
      fontFamily: css?.fontFamily === void 0 || css.fontFamily === "" ? "sans-serif" : css.fontFamily,
      fontStyle: css?.fontStyle === void 0 || css.fontStyle === "" ? "normal" : css.fontStyle,
      fontStretch: stretch(css?.fontStretch ?? ""),
      letterSpacing: Number.isFinite(spacing) ? spacing : 0,
      direction: textDirection(css?.direction)
    },
    weight: css?.fontWeight === void 0 || css.fontWeight === "" ? "400" : css.fontWeight
  };
}
function cartesianFontMeasurement(element, limit = 2048) {
  let context = element.ownerDocument.createElement("canvas").getContext("2d");
  if (context === null)
    return null;
  let style = typographyOf(element), memo = /* @__PURE__ */ new Map, dependencies = /* @__PURE__ */ new Map, collecting = /* @__PURE__ */ new Map, unknown = !0, overflow = !1, refresh = () => {
    let next = typographyOf(element);
    if (JSON.stringify(next) === JSON.stringify(style))
      return !1;
    return style = next, memo.clear(), !0;
  };
  return {
    refresh,
    typography: () => style.typography,
    invalidate: () => {
      memo.clear();
    },
    begin: () => {
      collecting = /* @__PURE__ */ new Map, unknown = !0, overflow = !1;
    },
    commit: () => {
      dependencies = collecting, unknown = overflow;
    },
    measure: (text, options) => {
      let key = JSON.stringify([text, options, style.weight]), metrics = memo.get(key) ?? measureBounds(context, text, options, style.weight);
      if (memo.size < limit)
        memo.set(key, metrics);
      if (collecting.size < limit || collecting.has(key))
        collecting.set(key, { text, options: { ...options }, metrics });
      else
        overflow = !0, unknown = !0;
      return metrics;
    },
    changed: () => {
      if (refresh() || unknown)
        return !0;
      for (let { text, options, metrics } of dependencies.values()) {
        let next = measureBounds(context, text, options, style.weight);
        if (next.x !== metrics.x || next.y !== metrics.y || next.width !== metrics.width || next.height !== metrics.height)
          return !0;
      }
      return !1;
    }
  };
}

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

// effect-ui/chart-core/cartesian/font-renderer.ts
var mountCartesianRenderer = function(container, initialOptions, resource) {
  let view = container.ownerDocument.defaultView, measurement = initialOptions.measureText === void 0 && resource()?.fontMetricsChanged !== void 0 ? cartesianFontMeasurement(container) : void 0;
  if (measurement === void 0 || measurement === null || view === null)
    return mountSceneViewport(container, initialOptions);
  let runtime = createChartRuntime(), options = initialOptions, mayRetainTooltip = Boolean(initialOptions.definition.tooltip), measureText = measurement.measure, epoch = 0, renderedEpoch = -1, checkedEpoch = -1, admission, frame = 0, destroyed = !1, renderedResource, capture, invalidateCapture = () => {
    if (capture !== void 0)
      capture.available = !1;
  }, withCapturedTypography = (available, run) => {
    let previous = capture;
    invalidateCapture();
    let current = { available };
    capture = current;
    try {
      run();
    } finally {
      current.available = !1, capture = previous;
    }
  }, canReuseCapture = (next) => !mayRetainTooltip && next.definition.cursor === void 0, cancelFontWork = () => {
    if (admission?.disconnect(), admission = void 0, frame !== 0)
      view.cancelAnimationFrame(frame), frame = 0;
  }, pending = () => !destroyed && options.measureText === void 0 && renderedEpoch !== epoch && checkedEpoch !== epoch, wrapped = {
    render: (definition, size, layout) => {
      let captured = capture?.available === !0;
      if (invalidateCapture(), options.measureText !== void 0)
        return runtime.render(definition, size, layout);
      let currentResource = resource();
      if (!captured)
        measurement.refresh();
      measurement.begin(), currentResource?.beginFontMetrics?.();
      let scene = runtime.render(definition, size, {
        ...layout,
        measureText,
        typography: measurement.typography()
      });
      return currentResource?.commitFontMetrics?.(), measurement.commit(), renderedEpoch = epoch, renderedResource = currentResource, cancelFontWork(), scene;
    },
    destroy: () => {
      runtime.destroy();
    }
  }, host = mountSceneViewport(container, { ...options, measureText }, wrapped), update = (next) => {
    if (destroyed)
      return;
    invalidateCapture(), mayRetainTooltip ||= Boolean(next.definition.tooltip);
    let clearsPointer = options.definition.pointer !== !1 && next.definition.pointer === !1, reusable = canReuseCapture(options) && canReuseCapture(next) && !clearsPointer, previousMeasurer = options.measureText;
    if (options = next, next.measureText !== void 0) {
      cancelFontWork(), host.update(next);
      return;
    }
    if (previousMeasurer !== void 0)
      measurement.invalidate();
    if (measurement.refresh() || previousMeasurer !== void 0)
      measureText = (text, style) => measurement.measure(text, style);
    withCapturedTypography(reusable, () => host.update({ ...next, measureText }));
  }, checkPending = () => {
    if (cancelFontWork(), !pending())
      return;
    invalidateCapture();
    let checkingEpoch = epoch, current = resource(), resourceChanged = current !== renderedResource || current?.fontMetricsChanged?.() !== !1, reusable = canReuseCapture(options);
    if (resourceChanged && reusable)
      measurement.refresh();
    if (resourceChanged || measurement.changed())
      measureText = (text, style) => measurement.measure(text, style), withCapturedTypography(reusable, () => host.update({ ...options, measureText }));
    else
      checkedEpoch = checkingEpoch;
  }, deferUntilObserved = () => {
    let Observer = view.ResizeObserver;
    if (Observer === void 0)
      return !1;
    let observer = new Observer(() => {
      if (admission === observer)
        checkPending();
    });
    return admission = observer, observer.observe(container), !0;
  }, { fonts } = container.ownerDocument, loaded = () => {
    if (destroyed || options.measureText !== void 0)
      return;
    if (measurement.invalidate(), epoch += 1, frame !== 0 || admission !== void 0)
      return;
    frame = view.requestAnimationFrame(() => {
      if (frame = 0, pending() && !deferUntilObserved())
        checkPending();
    });
  };
  return fonts?.addEventListener("loadingdone", loaded), container.addEventListener("focusin", checkPending, !0), {
    ...host,
    update,
    destroy: () => {
      if (destroyed)
        return;
      destroyed = !0, invalidateCapture(), fonts?.removeEventListener("loadingdone", loaded), container.removeEventListener("focusin", checkPending, !0), cancelFontWork(), host.destroy();
    }
  };
};

// effect-ui/chart-core/cartesian/viewport.ts
import { Schema } from "effect";
var chartViewport = function(snapshot) {
  return {
    width: snapshot.width,
    height: snapshot.height,
    margin: snapshot.margin,
    xDomain: [snapshot.domains.x[0].getTime(), snapshot.domains.x[1].getTime()]
  };
}, ChartViewport = Schema.Struct({
  width: Schema.Finite,
  height: Schema.Finite,
  margin: Schema.Struct({
    top: Schema.Finite,
    right: Schema.Finite,
    bottom: Schema.Finite,
    left: Schema.Finite
  }),
  xDomain: Schema.Tuple([Schema.Finite, Schema.Finite])
});

// effect-ui/chart-core/cartesian/domains.ts
import { scaleLinear } from "d3-scale";
import { flow, Option, Schema as Schema2 } from "effect";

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

// effect-ui/chart-core/cartesian/domains.ts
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
  let padding = (high - low) * 0.05 || 1, domain = low >= 0 ? [0, high <= 0 ? 100 : high * 1.1] : [low - padding, high + padding], bounds = scaleLinear().domain(domain).nice().domain();
  return [bounds[0] ?? 0, bounds[1] ?? 100];
}, niced = function(domain) {
  let nice = scaleLinear().domain(domain).nice().domain();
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
}, finiteNumber = flow(Schema2.decodeUnknownOption(Schema2.Finite), Option.getOrElse(() => Number.NaN)), toNumber = flow(Number, finiteNumber), seriesValueOf = (kind) => kind === "line" ? toNumber : finiteNumber;

// effect-ui/chart-core/cartesian/y-domain-utils.ts
var shouldTweenYDomain = function(from, to) {
  let span = Math.max(Math.abs(to[1] - to[0]), Math.abs(from[1] - from[0]), 1);
  return Math.abs(to[0] - from[0]) / span >= 0.02 || Math.abs(to[1] - from[1]) / span >= 0.02;
};

// effect-ui/chart-core/cartesian/state.ts
import { absurd, Effect, Option as Option2, Record, Schema as Schema3 } from "effect";

// effect-ui/chart-core/kit/guards.ts
var isNumber = (value) => typeof value === "number", isString = (value) => typeof value === "string", isFunction = (value) => typeof value === "function", hasText = (text) => text !== void 0 && text !== null && text !== "", isFiniteNumber = (value) => isNumber(value) && Number.isFinite(value), leadingFloat = (text) => Number.parseFloat(text), isRecord = (value) => typeof value === "object" && value !== null;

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

// effect-ui/chart-core/cartesian/state.ts
var observeSweep = function(state, event) {
  if (event.generation !== state.generation)
    return state;
  if (event.kind === "mounted" && state.sweepCycles[event.seriesId] !== void 0)
    return state;
  let sweepCycles = event.kind === "removed" ? Record.remove(state.sweepCycles, event.seriesId) : Record.set(state.sweepCycles, event.seriesId, event.kind === "mounted" ? 0 : (state.sweepCycles[event.seriesId] ?? 0) + 1);
  return { ...state, sweepCycles };
}, observePhaseTiming = function(state, event) {
  return event.generation !== state.generation || state.phaseClockReady ? state : {
    ...state,
    phaseClockReady: !0,
    phaseClockAt: Option2.some(event.at),
    elapsedPulseMs: Option2.fromNullishOr(event.elapsed)
  };
}, initialInteraction = function(configuration = defaultConfiguration) {
  return {
    sweepCycles: {},
    dragAnchor: Option2.none(),
    focusCandidates: Option2.none(),
    domains: {},
    viewport: Option2.none(),
    yDomainFrom: {},
    updateStep: "none",
    configuration,
    phase: configuration.status === "loading" ? "loading" : "ready",
    generation: 0,
    elapsedPulseMs: Option2.none(),
    phaseClockReady: !1,
    phaseClockAt: Option2.none(),
    yTweens: !1,
    revealReady: configuration.status === "ready" && configuration.animationDuration <= 0,
    selection: Option2.none(),
    brush: Option2.none(),
    hoveredLegend: Option2.none(),
    hoveredProfitLossLegend: Option2.none()
  };
}, phaseAfterStatus = function(status, phase) {
  if (status === "loading")
    return phase === "loading" ? phase : "concealing";
  if (phase === "loading" || phase === "concealing" || phase === "tweenLoading")
    return "exiting";
  return phase;
}, phasePlan = function(state, sweep) {
  let yMs = state.configuration.yDomainTween && state.yTweens ? Math.max(0, state.configuration.yDomainTweenDuration) : 0;
  switch (state.phase) {
    case "swap":
      return { next: "tween", delay: 0, onFrame: !0 };
    case "exiting": {
      if (sweep)
        return { next: "swap", delay: 450, onFrame: !1 };
      let exit = pulseExitFrom(Option2.getOrUndefined(state.elapsedPulseMs));
      return { next: "swap", delay: exit.growMs + exit.shrinkMs, onFrame: !1, exit };
    }
    case "tween":
      return { next: "ready", delay: yMs, onFrame: !1 };
    case "concealing":
      return {
        next: "tweenLoading",
        delay: Math.max(0, state.configuration.animationDuration),
        onFrame: !1
      };
    case "tweenLoading":
      return { next: "loading", delay: yMs, onFrame: !1 };
    case "loading":
    case "ready":
      return null;
    default:
      return absurd(state.phase);
  }
}, configureInteraction = function(state, configuration) {
  if (state.configuration.revealSignature !== configuration.revealSignature)
    return { ...initialInteraction(configuration), generation: state.generation + 1 };
  let phase = phaseAfterStatus(configuration.status, state.phase), next = { ...state, configuration, phase };
  if (phase === state.phase)
    return next;
  return {
    ...next,
    generation: next.generation + 1,
    phaseClockReady: !1,
    phaseClockAt: Option2.none(),
    elapsedPulseMs: Option2.none(),
    revealReady: phase === "ready" && configuration.animationDuration <= 0,
    selection: Option2.none()
  };
}, timeSeriesChartPhase = function(state) {
  if (state.phase === "ready")
    return state.revealReady ? "ready" : "revealing";
  return publicPhases[state.phase];
}, yDomainsTween = function(from, to) {
  return Object.entries(to).some(([id, next]) => {
    let previous = from[id] ?? next;
    return shouldTweenYDomain(previous, next);
  });
};
var observeDrag = function(state, event, selectionHover = "anchor") {
  if (event.kind === "start")
    return {
      dragAnchor: Option2.some({ x: event.x, index: event.index }),
      selection: Option2.none(),
      focusedIndex: Option2.none(),
      focusSource: "pointer"
    };
  let anchor = Option2.getOrUndefined(state.dragAnchor);
  if (anchor === void 0)
    return {};
  if (event.kind === "end") {
    let released = { dragAnchor: Option2.none(), selection: Option2.none() };
    return selectionHover === "clear" ? { ...released, focusedIndex: Option2.none(), focusSource: "pointer" } : released;
  }
  return {
    selection: Option2.some({
      startX: Math.min(anchor.x, event.x),
      endX: Math.max(anchor.x, event.x),
      startIndex: Math.min(anchor.index, event.index),
      endIndex: Math.max(anchor.index, event.index),
      active: !0
    }),
    focusedIndex: selectionHover === "clear" ? Option2.none() : Option2.some(anchor.index),
    focusSource: "pointer"
  };
}, advanceInteraction = function(state, next) {
  let before = loadingFlags(state.phase), after = loadingFlags(next), changed = before.skeletonRows !== after.skeletonRows, reset = before.chartLoading !== after.chartLoading || before.gridLoading !== after.gridLoading, advanced = {
    ...state,
    phase: next,
    generation: state.generation + 1,
    phaseClockReady: !1,
    phaseClockAt: Option2.none(),
    elapsedPulseMs: Option2.none()
  };
  if (changed)
    return { ...advanced, updateStep: "snap", yDomainFrom: state.domains };
  if (reset)
    return { ...advanced, updateStep: "none", yDomainFrom: {} };
  return advanced;
}, Status = Schema3.Literals(["loading", "ready"]), LoadingPhase = Schema3.Literals([
  "loading",
  "exiting",
  "swap",
  "tween",
  "ready",
  "concealing",
  "tweenLoading"
]), Configuration = Schema3.Struct({
  status: Status,
  animationDuration: Schema3.Finite,
  yDomainTween: Schema3.Boolean,
  yDomainTweenDuration: Schema3.Finite.pipe(Schema3.withDecodingDefaultTypeKey(Effect.succeed(500))),
  revealSignature: Schema3.String
}), Selection = Schema3.Struct({
  startX: Schema3.Finite,
  endX: Schema3.Finite,
  startIndex: Schema3.Int,
  endIndex: Schema3.Int,
  active: Schema3.Boolean
}), BrushRange = Schema3.Struct({ start: Schema3.Finite, end: Schema3.Finite }), Domains = Schema3.Record(Schema3.String, Schema3.Tuple([Schema3.Finite, Schema3.Finite])), DragAnchor = Schema3.Struct({ x: Schema3.Finite, index: Schema3.Int }), InteractionFields = {
  sweepCycles: Schema3.Record(Schema3.String, Schema3.Int),
  dragAnchor: Schema3.Option(DragAnchor),
  focusCandidates: Schema3.Option(Schema3.Array(Schema3.Int)),
  domains: Domains,
  viewport: Schema3.Option(ChartViewport).pipe(Schema3.withDecodingDefaultTypeKey(Effect.succeed(Option2.none()))),
  yDomainFrom: Domains,
  updateStep: Schema3.Literals(["none", "snap", "glide", "window"]),
  configuration: Configuration,
  phase: LoadingPhase,
  generation: Schema3.Int,
  elapsedPulseMs: Schema3.Option(Schema3.Finite),
  phaseClockReady: Schema3.Boolean,
  phaseClockAt: Schema3.Option(Schema3.Finite),
  yTweens: Schema3.Boolean,
  revealReady: Schema3.Boolean,
  selection: Schema3.Option(Selection),
  brush: Schema3.Option(BrushRange),
  hoveredLegend: Schema3.Option(Schema3.Int),
  hoveredProfitLossLegend: Schema3.Option(Schema3.Int).pipe(Schema3.withDecodingDefaultTypeKey(Effect.succeed(Option2.none())))
}, Interaction = Schema3.Struct(InteractionFields), defaultConfiguration = {
  status: "ready",
  animationDuration: 1100,
  yDomainTween: !0,
  yDomainTweenDuration: 500,
  revealSignature: ""
};
function pulseExitFrom(elapsedMs) {
  let progress = elapsedMs === void 0 ? 0 : REVEAL_EASING(Math.min(1, elapsedMs / 2200));
  return progress < 0.5 ? {
    from: progress,
    mid: 0.5,
    growMs: Math.max(10, 1100 * (0.5 - progress) / 0.5),
    shrinkMs: 1100
  } : {
    from: progress,
    mid: progress,
    growMs: 0,
    shrinkMs: Math.max(10, 1100 * (1 - progress) / 0.5)
  };
}
var publicPhases = {
  loading: "loading",
  exiting: "exiting",
  swap: "gridTweenReady",
  tween: "gridTweenReady",
  concealing: "exitingReady",
  tweenLoading: "gridTweenLoading"
};
function loadingFlags(phase) {
  let chartLoading = phase === "loading" || phase === "exiting";
  return {
    chartLoading,
    skeletonRows: chartLoading || phase === "swap" || phase === "tweenLoading",
    gridLoading: chartLoading || phase === "tweenLoading"
  };
}
function loadingWipe(phase, animationDuration) {
  if (phase === "loading" || phase === "exiting")
    return { progress: 1, duration: 0, conceal: !1 };
  if (phase === "swap")
    return { progress: 0, duration: 0, conceal: !1 };
  if (phase === "tween")
    return { progress: 0, duration: animationDuration, conceal: !1 };
  if (phase === "concealing" || phase === "tweenLoading")
    return { progress: 0, duration: phase === "concealing" ? animationDuration : 0, conceal: !0 };
  return { progress: 1, duration: animationDuration, conceal: !1 };
}

// effect-ui/chart-core/cartesian/guide-resources.ts
var guideResourceId = (key) => `bklit-${Array.from(key, (character) => (character.codePointAt(0) ?? 0).toString(16)).join("-")}`;
function guidePaintResource(svg) {
  let signature = "", document2 = svg.ownerDocument, root = document2.createElementNS("http://www.w3.org/2000/svg", "defs"), style = document2.createElementNS("http://www.w3.org/2000/svg", "style");
  svg.append(root, style);
  let create = (node) => {
    let element = document2.createElementNS("http://www.w3.org/2000/svg", node.tag);
    for (let [key, value] of Object.entries(node.attributes))
      element.setAttribute(key, String(value));
    for (let child of node.children ?? [])
      element.append(create(child));
    return element;
  };
  return (resources = { nodes: [], css: [] }) => {
    let next = JSON.stringify(resources);
    if (next === signature)
      return;
    signature = next, root.replaceChildren(...resources.nodes.map(create)), style.textContent = resources.css.join("");
  };
}

// effect-ui/chart-core/cartesian/guide-geometry.ts
import { curveLinear as curveLinear2, curveMonotoneX as curveMonotoneX2, curveNatural as curveNatural2, line } from "d3-shape";
function guideCurve(kind) {
  return kind === "linear" ? curveLinear2 : kind === "monotone" ? curveMonotoneX2 : curveNatural2;
}
function curvePath(points, curve) {
  return line().x((p) => p[0]).y((p) => p[1]).curve(curve)(points) ?? "";
}

// effect-ui/chart-core/cartesian/guide-patterns.ts
var guidePatternPresets = {
  vertical: {
    label: "Vertical",
    family: "lines",
    size: 6,
    stroke: "M5.5 0V6M-0.5 0V6"
  },
  "vertical-dense": {
    label: "Vertical dense",
    family: "lines",
    size: 3,
    stroke: "M2.5 0V3M-0.5 0V3"
  },
  horizontal: {
    label: "Horizontal",
    family: "lines",
    size: 6,
    stroke: "M0 5.5H6M0 -0.5H6"
  },
  "horizontal-dense": {
    label: "Horizontal dense",
    family: "lines",
    size: 3,
    stroke: "M0 2.5H3M0 -0.5H3"
  },
  "diagonal-up": {
    label: "Diagonal up",
    family: "lines",
    size: 6,
    stroke: "M-2 1L1 -2M-1 6L6 -1M4 7L7 4"
  },
  "diagonal-up-sparse": {
    label: "Diagonal up sparse",
    family: "lines",
    size: 12,
    stroke: "M-2 1L1 -2M-1 12L12 -1M10 13L13 10"
  },
  "diagonal-down": {
    label: "Diagonal down",
    family: "lines",
    size: 6,
    stroke: "M-1 -1L7 7M-2 4L2 8M4 -2L8 2"
  },
  "diagonal-down-sparse": {
    label: "Diagonal down sparse",
    family: "lines",
    size: 12,
    stroke: "M-1 -1L13 13M-2 10L2 14M10 -2L14 2"
  },
  grid: {
    label: "Grid",
    family: "grids",
    size: 6,
    stroke: "M5.5 0V6M-0.5 0V6M0 5.5H6M0 -0.5H6"
  },
  "vertical-dashed": {
    label: "Vertical dashed",
    family: "dashed",
    size: 6,
    fill: "M6 1V4H5V1H6Z"
  },
  "horizontal-dashed": {
    label: "Horizontal dashed",
    family: "dashed",
    size: 6,
    fill: "M4 6L1 6L1 5L4 5L4 6Z"
  },
  "horizontal-dashed-dense": {
    label: "Horizontal dashed dense",
    family: "dashed",
    size: 6,
    fill: "M4 6L1 6L1 5L4 5L4 6ZM4 3L1 3L1 2L4 2L4 3Z"
  },
  "grid-dashed": {
    label: "Grid dashed",
    family: "dashed",
    size: 6,
    fill: "M6 1V4H5V1H6ZM4 6L1 6L1 5L4 5L4 6Z"
  },
  "grid-dotted": {
    label: "Grid dotted",
    family: "dashed",
    size: 6,
    fill: "M1 6V5H2V6H1ZM3 6V5H4V6H3ZM5 6V5H6V6H5ZM6 4H5V3H6V4ZM6 2H5V1H6V2Z"
  },
  dots: { label: "Dots", family: "dots", size: 6, fill: "M6 5H5V6H6V5Z" },
  "dots-sparse": {
    label: "Dots sparse",
    family: "dots",
    size: 12,
    fill: "M12 11H11V12H12V11ZM6 5H5V6H6V5Z"
  },
  "diagonal-dots-up": {
    label: "Diagonal dots up",
    family: "dots",
    size: 6,
    fill: "M5 5h1v1h-1zM3 1h1v1h-1zM1 3h1v1h-1z"
  },
  "diagonal-dots-up-sparse": {
    label: "Diagonal dots up sparse",
    family: "dots",
    size: 12,
    fill: "M5 5h1v1h-1zM11 11h1v1h-1zM3 7h1v1h-1zM1 9h1v1h-1zM7 3h1v1h-1zM9 1h1v1h-1z"
  },
  "diagonal-dots-down": {
    label: "Diagonal dots down",
    family: "dots",
    size: 6,
    fill: "M5 5h1v1h-1zM3 3h1v1h-1zM1 1h1v1h-1z"
  },
  "diagonal-dots-down-sparse": {
    label: "Diagonal dots down sparse",
    family: "dots",
    size: 12,
    fill: "M11 11h1v1h-1zM9 9h1v1h-1zM7 7h1v1h-1zM5 5h1v1h-1zM3 3h1v1h-1zM1 1h1v1h-1z"
  },
  "circles-dense": {
    label: "Circles dense",
    family: "circles",
    size: 6,
    fill: "M1 2.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0z"
  },
  circles: {
    label: "Circles",
    family: "circles",
    size: 12,
    fill: "M4 5.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0z"
  },
  "circles-sparse": {
    label: "Circles sparse",
    family: "circles",
    size: 24,
    fill: "M4 5.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0zM16 17.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0z"
  },
  blocks: { label: "Blocks", family: "tiles", size: 6, fill: "M1 1h3v3h-3z" },
  "checkerboard-xs": {
    label: "Checkerboard XS",
    family: "tiles",
    size: 6,
    fill: "M0 0h3v3h-3zM3 3h3v3h-3z"
  },
  "checkerboard-sm": {
    label: "Checkerboard SM",
    family: "tiles",
    size: 8,
    fill: "M0 0h4v4h-4zM4 4h4v4h-4z"
  },
  checkerboard: {
    label: "Checkerboard",
    family: "tiles",
    size: 12,
    fill: "M0 0h6v6h-6zM6 6h6v6h-6z"
  },
  "checkerboard-lg": {
    label: "Checkerboard LG",
    family: "tiles",
    size: 24,
    fill: "M12 0H0V12H12V0ZM24 12H12V24H24V12Z"
  },
  "checkerboard-inset": {
    label: "Checkerboard inset",
    family: "tiles",
    size: 12,
    fill: "M0 0h5v5h-5zM6 6h5v5h-5z"
  }
};

// effect-ui/chart-core/cartesian/guide-paint.ts
var stop = (offset, opacity, color = "white") => ({
  tag: "stop",
  attributes: { offset, "stop-color": color, "stop-opacity": opacity }
}), fadeStops = (start, end, size) => [
  stop(0, start ? 0 : 1),
  stop(size, 1),
  stop(1 - size, 1),
  stop(1, end ? 0 : 1)
], presetFor = (name) => {
  let current = name === "diagonal" || name === "accent" ? "diagonal-up" : name === "cross" ? "grid" : name;
  return Object.entries(guidePatternPresets).find(([key]) => key === current)?.[1] ?? guidePatternPresets["diagonal-up"];
};
function paintGuidePolygon(key, points, paint, resources) {
  if (points.length < 3)
    return [];
  let xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), bounds = paint.bounds ?? {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys)
  }, width = bounds.right - bounds.left, height = bounds.bottom - bounds.top;
  if (!(width > 0 && height > 0))
    return [];
  let uid = guideResourceId(paint.resourceKey ?? key), defs = [], { color: fill, opacity } = paint;
  if (paint.fillType === "pattern") {
    if (paint.pattern === "none")
      return [];
    let preset = presetFor(paint.pattern ?? "diagonal-up"), scale = paint.patternScale ?? 1.5, id = `${uid}-pattern`, color = paint.patternColor ?? paint.color, children = [];
    if ("fill" in preset)
      children.push({ tag: "path", attributes: { d: preset.fill, fill: color } });
    if ("stroke" in preset)
      children.push({
        tag: "path",
        attributes: {
          d: preset.stroke,
          fill: "none",
          stroke: color,
          "stroke-width": paint.patternStrokeWidth ?? 1
        }
      });
    defs.push({
      tag: "pattern",
      attributes: {
        id,
        patternUnits: "userSpaceOnUse",
        width: preset.size * scale,
        height: preset.size * scale,
        viewBox: `0 0 ${preset.size} ${preset.size}`
      },
      children
    }), fill = `url(#${id})`, opacity = paint.patternOpacity ?? paint.opacity;
  }
  if (paint.fillType === "gradient") {
    let id = `${uid}-gradient`;
    defs.push({
      tag: "linearGradient",
      attributes: {
        id,
        gradientUnits: "userSpaceOnUse",
        x1: bounds.left,
        y1: bounds.top,
        x2: bounds.left,
        y2: bounds.bottom
      },
      children: [
        stop(0, paint.opacity, paint.color),
        stop(1, paint.gradientToOpacity ?? 0, paint.color)
      ]
    }), fill = `url(#${id})`, opacity = 1;
  }
  let fade = paint.fade, size = Math.min(0.5, Math.max(0, fade?.size ?? 0.15)), className = "";
  if (fade && (fade.left || fade.right || fade.top || fade.bottom)) {
    let horizontal = `${uid}-fade-x`, vertical = `${uid}-fade-y`, mask = `${uid}-mask`;
    if (fade.left || fade.right)
      defs.push({
        tag: "linearGradient",
        attributes: {
          id: horizontal,
          gradientUnits: "userSpaceOnUse",
          x1: bounds.left,
          x2: bounds.right,
          y1: 0,
          y2: 0
        },
        children: paint.fadeLength === void 0 ? fadeStops(fade.left, fade.right, size) : [stop(0, 1), stop(1 - Math.min(1, Math.max(0, paint.fadeLength)), 1), stop(1, 0)]
      });
    if (fade.top || fade.bottom)
      defs.push({
        tag: "linearGradient",
        attributes: {
          id: vertical,
          gradientUnits: "userSpaceOnUse",
          x1: 0,
          x2: 0,
          y1: bounds.top,
          y2: bounds.bottom
        },
        children: fadeStops(fade.top, fade.bottom, size)
      });
    let rect = {
      tag: "rect",
      attributes: {
        x: bounds.left,
        y: bounds.top,
        width,
        height,
        fill: fade.top || fade.bottom ? `url(#${vertical})` : "white"
      }
    };
    if ((fade.left || fade.right) && (fade.top || fade.bottom)) {
      let inner = `${uid}-mask-x`;
      defs.push({
        tag: "mask",
        attributes: {
          id: inner,
          maskUnits: "userSpaceOnUse",
          x: bounds.left,
          y: bounds.top,
          width,
          height
        },
        children: [
          {
            tag: "rect",
            attributes: {
              x: bounds.left,
              y: bounds.top,
              width,
              height,
              fill: `url(#${horizontal})`
            }
          }
        ]
      }), defs.push({
        tag: "mask",
        attributes: {
          id: mask,
          maskUnits: "userSpaceOnUse",
          x: bounds.left,
          y: bounds.top,
          width,
          height
        },
        children: [{ tag: "g", attributes: { mask: `url(#${inner})` }, children: [rect] }]
      });
    } else
      defs.push({
        tag: "mask",
        attributes: {
          id: mask,
          maskUnits: "userSpaceOnUse",
          x: bounds.left,
          y: bounds.top,
          width,
          height
        },
        children: [
          {
            ...rect,
            attributes: {
              ...rect.attributes,
              fill: fade.left || fade.right ? `url(#${horizontal})` : `url(#${vertical})`
            }
          }
        ]
      });
    if (className = `${uid}-paint`, !resources.css.includes(`.${className}{mask:url(#${mask})}`))
      resources.css.push(`.${className}{mask:url(#${mask})}`);
  }
  for (let def of defs)
    if (!resources.nodes.some((node) => node.attributes.id === def.attributes.id))
      resources.nodes.push(def);
  return [
    {
      kind: "area",
      key,
      points,
      ...paint.path === void 0 ? {} : { path: paint.path },
      ...className === "" ? {} : { className },
      style: { fill, fillOpacity: opacity, stroke: "none" }
    }
  ];
}

// effect-ui/chart-core/cartesian/guide-band-marks.ts
var finite = (value) => typeof value === "number" && Number.isFinite(value), rectPoints = (x, y, width, height) => [
  [x, y],
  [x + width, y],
  [x + width, y + height],
  [x, y + height]
];
function bandNodes(key, props, data, x, y, context) {
  let segments = [], current = [];
  for (let row of data) {
    let upper = row[props.upperKey], lower = row[props.lowerKey];
    if (finite(upper) && finite(lower))
      current.push({ x: x(row), upper: y(upper), lower: y(lower) });
    else if (current.length)
      segments.push(current), current = [];
  }
  if (current.length)
    segments.push(current);
  let curve = guideCurve(props.curve), fill = props.fill ?? "var(--chart-line-primary)", result = [], all = segments.flat(), top = Math.min(...all.flatMap((p) => [p.upper, p.lower])), bottom = Math.max(...all.flatMap((p) => [p.upper, p.lower])), fade = props.fadeEdges, size = props.fadeSize ?? 0.15, sides = {
    left: fade === !0 || fade === "left" || typeof fade === "object" && fade.left === !0,
    right: fade === !0 || fade === "right" || typeof fade === "object" && fade.right === !0,
    top: fade === !0 || typeof fade === "object" && fade.top === !0,
    bottom: fade === !0 || typeof fade === "object" && fade.bottom === !0
  };
  for (let [i, segment] of segments.entries()) {
    if (segment.length < 2)
      continue;
    let upper = segment.map((p) => [p.x, p.upper]), lower = segment.map((p) => [p.x, p.lower]), polygon = [...upper, ...lower.toReversed()], path = `${curvePath(upper, curve)}${curvePath(lower.toReversed(), curve).replace(/^M/u, "L")}Z`, paint = {
      resourceKey: `${key}:positive`,
      color: fill,
      opacity: props.fillOpacity ?? 0.15,
      fillType: props.fillType,
      gradientToOpacity: props.gradientToOpacity,
      pattern: props.pattern,
      patternScale: props.patternScale ?? 1,
      patternStrokeWidth: props.patternStrokeWidth,
      patternColor: props.patternColor,
      patternOpacity: props.patternOpacity ?? 1,
      bounds: { left: 0, right: context.width, top, bottom }
    };
    if (props.negativeFill === void 0)
      result.push(...paintGuidePolygon(`${key}:fill:${i}`, polygon, {
        ...paint,
        path
      }, context.resources));
    else {
      let first = lower[0], last = lower.at(-1);
      if (first !== void 0 && last !== void 0)
        for (let [side, color, far] of [
          ["above", fill, -Math.max(context.height, 1) * 3],
          ["below", props.negativeFill, Math.max(context.height, 1) * 3]
        ]) {
          let id = guideResourceId(`${key}:clip:${i}:${side}`), className = `${id}-paint`;
          context.resources.nodes.push({
            tag: "clipPath",
            attributes: { id },
            children: [
              {
                tag: "path",
                attributes: {
                  d: `${curvePath(lower, curve)}L${last[0]},${far}L${first[0]},${far}Z`
                }
              }
            ]
          }), context.resources.css.push(`.${className}{clip-path:url(#${id})}`), result.push({
            kind: "group",
            key: `${key}:split:${i}:${side}`,
            className,
            children: paintGuidePolygon(`${key}:fill:${i}:${side}`, polygon, {
              ...paint,
              resourceKey: `${key}:${side}`,
              color,
              path,
              ...side === "below" ? { patternColor: void 0 } : {}
            }, context.resources)
          });
        }
    }
    for (let [edge, points, override] of [
      ["upper", upper, props.upperStroke],
      ["lower", lower, props.lowerStroke]
    ]) {
      if (override === !1)
        continue;
      let width = override?.strokeWidth ?? props.strokeWidth ?? 1;
      if (width <= 0)
        continue;
      result.push({
        kind: "polyline",
        key: `${key}:${i}:${edge}`,
        points,
        path: curvePath(points, curve),
        style: {
          fill: "none",
          stroke: override?.stroke ?? props.stroke ?? fill,
          strokeWidth: width,
          strokeOpacity: override?.strokeOpacity ?? props.strokeOpacity ?? 1,
          lineCap: "round",
          ...(override?.strokeDasharray ?? props.strokeDasharray) === void 0 ? {} : { strokeDasharray: override?.strokeDasharray ?? props.strokeDasharray }
        }
      });
    }
  }
  if (sides.left || sides.right || sides.top || sides.bottom) {
    let mask = paintGuidePolygon(`${key}:mask`, rectPoints(0, top, context.width, bottom - top), { color: "white", opacity: 1, fade: { ...sides, size } }, context.resources)[0];
    return [
      {
        kind: "group",
        key: `${key}:masked`,
        ...mask?.className === void 0 ? {} : { className: mask.className },
        children: result
      }
    ];
  }
  return result;
}

// effect-ui/chart-core/cartesian/guide-marks.ts
import { createMark } from "@tanstack/charts";
import { decorative } from "@tanstack/charts/mark/decorative";
import { scaleLinear as scaleLinear2 } from "d3-scale";

// effect-ui/chart-core/cartesian/guide-date-ranges.ts
import { DateTime as DateTime3, Option as Option3 } from "effect";

// effect-ui/chart-core/heatmap/calendar-date.ts
import { DateTime as DateTime2 } from "effect";
var copyCalendarDate = (date) => DateTime2.toDateUtc(DateTime2.makeUnsafe(date)), localCalendarDate = (year, zeroBasedMonth, day) => DateTime2.toDateUtc(DateTime2.makeZonedUnsafe({
  year: year >= 0 && year <= 99 ? 1900 + year : year,
  month: zeroBasedMonth + 1,
  day,
  hour: 0,
  minute: 0,
  second: 0,
  millisecond: 0
}, { timeZone: DateTime2.zoneMakeLocal(), adjustForTimeZone: !0 }));

// effect-ui/chart-core/cartesian/guide-date-ranges.ts
var DEFAULT_WEEKEND_DAYS = [6, 0], HALF_DAY_MS = 43200000, DAY_MS = 86400000, instant = (timestamp) => DateTime3.toDateUtc(DateTime3.makeUnsafe(timestamp));
function startOfDay(date, utc) {
  return addDays(date, 0, utc);
}
function addDays(date, days, utc) {
  return utc ? instant(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days)) : localCalendarDate(date.getFullYear(), date.getMonth(), date.getDate() + days);
}
function isWeekendDate(date, weekendDays = DEFAULT_WEEKEND_DAYS, utc = !1) {
  let day = utc ? date.getUTCDay() : date.getDay();
  return weekendDays.includes(day);
}
function computeWeekendRanges(domainStart, domainEnd, options = {}) {
  let {
    weekendDays = DEFAULT_WEEKEND_DAYS,
    utc = !1,
    align = "calendar",
    maxDays = 20000
  } = options, lo = domainStart.getTime(), hi = domainEnd.getTime();
  if (!(Number.isFinite(lo) && Number.isFinite(hi)))
    return [];
  if (lo > hi)
    [lo, hi] = [hi, lo];
  if (weekendDays.length === 0 || (hi - lo) / DAY_MS > maxDays)
    return [];
  let shift = align === "centered" ? HALF_DAY_MS : 0, ranges = [], runStart = null, day = addDays(startOfDay(instant(lo + shift), utc), -1, utc);
  while (day.getTime() - shift <= hi) {
    let next = addDays(day, 1, utc);
    if (isWeekendDate(day, weekendDays, utc)) {
      if (runStart === null)
        runStart = day.getTime() - shift;
    } else if (runStart !== null)
      pushClipped(ranges, runStart, day.getTime() - shift, lo, hi), runStart = null;
    day = next;
  }
  if (runStart !== null)
    pushClipped(ranges, runStart, day.getTime() - shift, lo, hi);
  return ranges;
}
function pushClipped(ranges, start, end, lo, hi) {
  let s = Math.max(start, lo), e = Math.min(end, hi);
  if (e > s)
    ranges.push({ start: instant(s), end: instant(e) });
}
function computeWeekendIndexRuns(dates, options = {}) {
  let { weekendDays = DEFAULT_WEEKEND_DAYS, utc = !1 } = options, runs = [], runStart = -1;
  if (dates.forEach((date, index) => {
    if (date != null && !Number.isNaN(date.getTime()) && isWeekendDate(date, weekendDays, utc)) {
      if (runStart < 0)
        runStart = index;
    } else if (runStart >= 0)
      runs.push([runStart, index - 1]), runStart = -1;
  }), runStart >= 0)
    runs.push([runStart, dates.length - 1]);
  return runs;
}
var ISO_DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
function toValidDate(value) {
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === "string") {
    let match = ISO_DATE_ONLY.exec(value.trim());
    if (match)
      return localCalendarDate(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  if (typeof value === "number" || typeof value === "string")
    return DateTime3.make(value).pipe(Option3.map(DateTime3.toDateUtc), Option3.getOrNull);
  return null;
}
function detectDateKey(row) {
  if (!row)
    return null;
  for (let [key, value] of Object.entries(row)) {
    if (value instanceof Date)
      return key;
    if (typeof value === "string" && ISO_DATE_ONLY.test(value.trim()))
      return key;
  }
  return null;
}
function firstIndexOnOrAfter(dates, target) {
  return dates.findIndex((date) => date != null && date.getTime() >= target);
}

// effect-ui/chart-core/cartesian/guide-regression.ts
function computeLinearRegression(points) {
  let n = 0, sumX = 0, sumY = 0;
  for (let { x, y } of points)
    if (Number.isFinite(x) && Number.isFinite(y))
      n += 1, sumX += x, sumY += y;
  if (n < 2)
    return null;
  let meanX = sumX / n, meanY = sumY / n, covXY = 0, varX = 0;
  for (let { x, y } of points)
    if (Number.isFinite(x) && Number.isFinite(y)) {
      let dx = x - meanX;
      covXY += dx * (y - meanY), varX += dx * dx;
    }
  if (varX === 0)
    return null;
  let slope = covXY / varX;
  return { slope, intercept: meanY - slope * meanX };
}
function computeTrendSegment(points) {
  let fit = computeLinearRegression(points);
  if (!fit)
    return null;
  let { POSITIVE_INFINITY: minX, NEGATIVE_INFINITY: maxX } = Number;
  for (let { x, y } of points)
    if (Number.isFinite(x) && Number.isFinite(y))
      minX = Math.min(minX, x), maxX = Math.max(maxX, x);
  return {
    x1: minX,
    y1: fit.slope * minX + fit.intercept,
    x2: maxX,
    y2: fit.slope * maxX + fit.intercept
  };
}

// effect-ui/chart-core/cartesian/guide-marks.ts
var finite2 = (value) => typeof value === "number" && Number.isFinite(value), group = (key, className, nodes, context) => ({
  kind: "group",
  key,
  className: `bklit-guide ${className}`,
  translateX: context.left,
  translateY: context.top,
  ariaHidden: !0,
  clip: { x: 0, y: 0, width: context.width, height: context.height },
  children: nodes
}), rectPoints2 = (x, y, width, height) => [
  [x, y],
  [x + width, y],
  [x + width, y + height],
  [x, y + height]
];
function guideBandValues(layers, data) {
  let result = /* @__PURE__ */ new Map;
  for (let layer of layers)
    if (layer.kind === "band") {
      let axis = axisId(layer.props.yAxisId), values = result.get(axis) ?? [];
      for (let row of data)
        for (let key of [layer.props.upperKey, layer.props.lowerKey]) {
          let value = row[key];
          if (finite2(value))
            values.push(value);
        }
      result.set(axis, values);
    }
  return result;
}
function guideMarks(layers, context, placement) {
  let x = scaleLinear2().domain(context.xDomain.map((d) => d.getTime())).range([0, context.width]), nodes = [], dates = (dateKey) => context.data.map((row) => toValidDate(row[dateKey ?? detectDateKey(context.data[0]) ?? "date"]));
  for (let [index, layer] of layers.entries()) {
    let key = `${context.id}:guide:${layer.kind}:${index}`;
    if (layer.kind === "band" && placement === "under" && context.categories === void 0) {
      let props = layer.props, y = scaleLinear2().domain(context.yDomains.get(axisId(props.yAxisId)) ?? [0, 100]).range([context.height, 0]);
      nodes.push(group(key, `${props.className ?? "chart-band"} bklit-guide-band`, bandNodes(key, props, context.data, (row) => x(context.x(row).getTime()), y, context), context));
    }
    if (layer.kind === "weekends" && placement === "under") {
      let props = layer.props, categories = context.categories, fill = props.fill ?? "var(--chart-foreground-muted)", fillType = props.fillType ?? "pattern", paints = {
        color: fill,
        opacity: props.fillOpacity ?? (fillType === "pattern" ? 0.45 : 0.08),
        fillType,
        pattern: props.pattern,
        patternScale: props.patternScale,
        patternStrokeWidth: props.patternStrokeWidth
      }, rectangles = [];
      if (categories !== void 0) {
        if (categories.step >= (props.minDayWidth ?? 2))
          rectangles = computeWeekendIndexRuns(dates(props.dateKey), props).map(([first, last]) => categories.horizontal ? rectPoints2(0, categories.start(first), context.width, categories.step * (last - first + 1)) : rectPoints2(categories.start(first), 0, categories.step * (last - first + 1), context.height));
      } else {
        let [from, to] = context.xDomain, first = context.data[0], date = first === void 0 ? void 0 : context.x(first), midnight = date !== void 0 && (props.utc ? date.getUTCHours() === 0 && date.getUTCMinutes() === 0 : date.getHours() === 0 && date.getMinutes() === 0), align = props.align === void 0 || props.align === "auto" ? context.hasColumns && midnight ? "centered" : "calendar" : props.align;
        if (context.width * 86400000 / Math.max(1, to.getTime() - from.getTime()) >= (props.minDayWidth ?? 2))
          rectangles = computeWeekendRanges(from, to, { ...props, align }).map(({ start, end }) => rectPoints2(x(start.getTime()), 0, x(end.getTime()) - x(start.getTime()), context.height));
      }
      nodes.push(group(key, `${props.className ?? "chart-weekends"} bklit-guide-weekends`, rectangles.flatMap((points, i) => paintGuidePolygon(`${key}:${i}`, points, paints, context.resources)), context));
    }
    if (layer.kind === "deadline" && placement === "under") {
      let props = layer.props, categories = context.categories;
      if (categories?.horizontal)
        continue;
      let rowDates = dates(props.dateKey), first = categories === void 0 ? 0 : firstIndexOnOrAfter(rowDates, props.date);
      if (first < 0)
        continue;
      let last = props.endDate === void 0 ? -1 : firstIndexOnOrAfter(rowDates, props.endDate), lo = categories === void 0 ? x(props.date) : categories.start(first), hi = props.endDate === void 0 ? context.width : categories === void 0 ? x(props.endDate) : last < 0 ? context.width : categories.start(last), color = props.color ?? "var(--chart-negative, var(--color-red-500))", fillType = props.fillType ?? "pattern", content = [];
      if (fillType !== "none" && hi > lo)
        content.push(...paintGuidePolygon(key, rectPoints2(lo, 0, hi - lo, context.height), {
          color,
          fillType,
          opacity: props.fillOpacity ?? (fillType === "pattern" ? 0.6 : fillType === "gradient" ? 0.25 : 0.12),
          gradientToOpacity: props.gradientToOpacity,
          pattern: props.pattern,
          patternScale: props.patternScale,
          patternStrokeWidth: props.patternStrokeWidth,
          ...props.fade === !1 ? {} : {
            fade: { left: !1, right: !0, top: !1, bottom: !1, size: 0.5 },
            fadeLength: props.fadeLength ?? 0.5
          }
        }, context.resources));
      if (props.showLine !== !1)
        content.push({
          kind: "rule",
          key: `${key}:line`,
          x1: lo,
          x2: lo,
          y1: 0,
          y2: context.height,
          style: {
            stroke: props.stroke ?? color,
            strokeWidth: props.strokeWidth ?? 1,
            strokeOpacity: props.strokeOpacity ?? 1,
            ...props.strokeDasharray === void 0 ? {} : { strokeDasharray: props.strokeDasharray }
          }
        });
      if (props.label !== void 0)
        content.push({
          kind: "label",
          key: `${key}:label`,
          x: lo + (lo > context.width - 96 ? -6 : 6),
          y: props.labelPosition === "bottom" ? context.height - 6 : 6,
          anchor: lo > context.width - 96 ? "end" : "start",
          baseline: props.labelPosition === "bottom" ? "auto" : "hanging",
          text: props.label,
          fontSize: 11,
          style: { fill: props.labelColor ?? color }
        });
      nodes.push(group(key, `${props.className ?? "chart-deadline"} bklit-guide-deadline`, content, context));
    }
    if (layer.kind === "trendLine" && placement === "over") {
      let props = layer.props, y = scaleLinear2().domain(context.yDomains.get(axisId(props.yAxisId)) ?? [0, 100]).range([
        context.categories?.horizontal ? 0 : context.height,
        context.categories?.horizontal ? context.width : 0
      ]), points = context.data.flatMap((row, i) => {
        let value = row[props.dataKey];
        return finite2(value) ? [{ x: context.categories === void 0 ? context.x(row).getTime() : i, y: value }] : [];
      }), segment = computeTrendSegment(points);
      if (segment === null)
        continue;
      let px = (value) => context.categories?.center(value) ?? x(value), from = context.categories?.horizontal ? [y(segment.y1), px(segment.x1)] : [px(segment.x1), y(segment.y1)], to = context.categories?.horizontal ? [y(segment.y2), px(segment.x2)] : [px(segment.x2), y(segment.y2)];
      nodes.push(group(key, `${props.className ?? "chart-trend-line"} bklit-guide-trendLine${props.animate === !1 ? " bklit-guide-static" : ""}`, trendNodes(key, props, from, to, context.resources), context));
    }
  }
  if (nodes.length === 0)
    return [];
  return nodes.map((node) => decorative(createMark(() => ({ id: node.key, channels: {}, render: () => ({ nodes: [node], points: [] }) }), (motion) => motion.phase === "update" && node.key.includes(":trendLine:") && !node.className?.includes("bklit-guide-static") ? { transition: { type: "tween", duration: 500, easing: "ease-in-out" } } : !1)));
}
function trendNodes(key, props, from, to, resources) {
  let stroke = props.stroke ?? "var(--chart-line-primary)", uid = guideResourceId(key), paint = stroke, className = "", vector = { gradientUnits: "userSpaceOnUse", x1: from[0], y1: from[1], x2: to[0], y2: to[1] };
  if (props.strokeStyle === "gradient") {
    let id = `${uid}-stroke`;
    resources.nodes.push({
      tag: "linearGradient",
      attributes: { id, ...vector },
      children: [
        { tag: "stop", attributes: { offset: 0, "stop-color": props.gradientStart ?? stroke } },
        {
          tag: "stop",
          attributes: { offset: 1, "stop-color": props.gradientEnd ?? "var(--chart-5)" }
        }
      ]
    }), paint = `url(#${id})`;
  }
  if (props.fadeEdges) {
    let gradient = `${uid}-fade`, mask = `${uid}-mask`, fade = props.fadeEdges, size = Math.min(0.5, Math.max(0, (props.fadeEdgesLength ?? 15) / 100)), pad = (props.strokeWidth ?? 2) + 2, bounds = {
      x: Math.min(from[0], to[0]) - pad,
      y: Math.min(from[1], to[1]) - pad,
      width: Math.abs(to[0] - from[0]) + pad * 2,
      height: Math.abs(to[1] - from[1]) + pad * 2
    };
    resources.nodes.push({
      tag: "linearGradient",
      attributes: { id: gradient, ...vector },
      children: [
        {
          tag: "stop",
          attributes: {
            offset: 0,
            "stop-color": "white",
            "stop-opacity": fade !== "right" ? 0 : 1
          }
        },
        { tag: "stop", attributes: { offset: size, "stop-color": "white" } },
        { tag: "stop", attributes: { offset: 1 - size, "stop-color": "white" } },
        {
          tag: "stop",
          attributes: {
            offset: 1,
            "stop-color": "white",
            "stop-opacity": fade !== "left" ? 0 : 1
          }
        }
      ]
    }, {
      tag: "mask",
      attributes: { id: mask, maskUnits: "userSpaceOnUse", ...bounds },
      children: [{ tag: "rect", attributes: { ...bounds, fill: `url(#${gradient})` } }]
    }), className = `${uid}-paint`, resources.css.push(`.${className}{mask:url(#${mask})}`);
  }
  return [
    {
      kind: "polyline",
      key: `${key}:path`,
      ...className === "" ? {} : { className },
      points: [from, to],
      style: {
        fill: "none",
        stroke: paint,
        strokeWidth: props.strokeWidth ?? 2,
        strokeOpacity: props.opacity ?? 1,
        ...(props.strokeStyle ?? "dashed") === "dashed" ? { strokeDasharray: props.strokeDasharray ?? "6,4" } : {}
      }
    }
  ];
}

// effect-ui/chart-core/bar/overlay-geometry.ts
import { scaleBand } from "d3-scale";

// effect-ui/chart-core/cartesian/build-state.ts
import { decorative as decorative2 } from "@tanstack/charts/mark/decorative";
var pushDecorative = (marks, mark) => {
  marks.push(decorative2(mark));
}, keyAttr = (value) => value.replaceAll(/["\\\n]/g, String.raw`\$&`), yScaleForAxis = (value) => {
  let id = axisId(value);
  return { yScale: id === DEFAULT_Y_AXIS_ID ? "y" : `y:${id}` };
}, yScaleOf = (series) => yScaleForAxis(series.yAxisId);

// effect-ui/chart-core/bar/geometry.ts
var computeSquareColumn = function({ barLengthPx, squareSize, gap, fit = !1 }) {
  if (barLengthPx <= 0 || squareSize <= 0)
    return { count: 0, columnHeight: 0, positions: [], squareSize, gap };
  let positions = [];
  if (fit) {
    let count = Math.max(1, Math.floor((barLengthPx + gap) / (squareSize + gap))), effective = count > 1 ? Math.max(0, (barLengthPx - count * squareSize) / (count - 1)) : 0, step = squareSize + effective;
    for (let i = 0;i < count; i += 1)
      positions.push(barLengthPx - squareSize - i * step);
    return { count, columnHeight: barLengthPx, positions, squareSize, gap: effective };
  }
  let step = squareSize + gap, count = Math.max(1, Math.round(barLengthPx / step)), columnHeight = count * squareSize + Math.max(0, count - 1) * gap;
  for (let i = 0;i < count; i += 1)
    positions.push(columnHeight - squareSize - i * step);
  return { count, columnHeight, positions, squareSize, gap };
}, topSquareCenterY = function({ baselineY, ...input }) {
  let { count, squareSize, columnHeight } = computeSquareColumn(input);
  return count === 0 ? baselineY : baselineY - columnHeight + squareSize / 2;
}, barDepthMaxDepth = function(step, bandWidth) {
  let gap = Math.max(0, step - bandWidth);
  return Math.min(bandWidth * 0.22, Math.max(0, gap - 1), 7);
}, barDepthAndRise = function(absOffset, naturalHeight, maxDepth) {
  let offset = Math.min(1, Math.max(0, absOffset)), capped = Math.min(maxDepth, Math.max(0, naturalHeight)), depth = offset * capped;
  return { depth, perspectiveRise: depth * 0.45 };
}, depthEntry = function(input) {
  let { value, bandX, bandWidth, step, innerWidth, plotLeft, baselineY, valueY, minBarHeight } = input, isNegative = value < 0, rawHeight = Math.abs(baselineY - valueY), naturalHeight = isNegative ? rawHeight : Math.max(rawHeight, minBarHeight);
  if (Number.isNaN(naturalHeight) || naturalHeight <= 0)
    return;
  let isFloored = !isNegative && rawHeight < naturalHeight, maxDepth = barDepthMaxDepth(step, bandWidth), centerX = plotLeft + innerWidth / 2, cx = bandX + bandWidth / 2, offset = innerWidth > 0 ? (cx - centerX) / (innerWidth / 2) : 0, { depth, perspectiveRise: rawRise } = barDepthAndRise(Math.min(1, Math.abs(offset)), naturalHeight, maxDepth), perspectiveRise = isNegative ? 0 : rawRise, clampRef = input.topSegmentFraction === void 0 ? naturalHeight : input.topSegmentFraction * naturalHeight, trim = naturalHeight > 0 && !isNegative && !isFloored ? Math.min(perspectiveRise, Math.max(0, clampRef - 1)) : 0, topY = isNegative ? baselineY : baselineY - naturalHeight + trim, bottomY = isNegative ? baselineY + naturalHeight : baselineY;
  return {
    index: input.index,
    label: input.label,
    bandX,
    bandWidth,
    baselineY,
    topY,
    bottomY,
    barHeight: bottomY - topY,
    naturalHeight,
    topYTrim: trim,
    depth,
    perspectiveRise,
    isNegative,
    isRightOfCenter: offset > 0
  };
}, sidePoints = function(e, y1, y2) {
  let { bandX, bandWidth, depth, perspectiveRise: r, isRightOfCenter } = e;
  if (isRightOfCenter)
    return [
      [bandX, y1],
      [bandX - depth, y1 - r],
      [bandX - depth, y2 - r],
      [bandX, y2]
    ];
  return [
    [bandX + bandWidth, y1],
    [bandX + bandWidth + depth, y1 - r],
    [bandX + bandWidth + depth, y2 - r],
    [bandX + bandWidth, y2]
  ];
}, lidPoints = function(e) {
  let { bandX, bandWidth, depth, perspectiveRise: r, topY, isRightOfCenter } = e;
  if (isRightOfCenter)
    return [
      [bandX, topY],
      [bandX + bandWidth, topY],
      [bandX + bandWidth - depth, topY - r],
      [bandX - depth, topY - r]
    ];
  return [
    [bandX, topY],
    [bandX + bandWidth, topY],
    [bandX + bandWidth + depth, topY - r],
    [bandX + depth, topY - r]
  ];
};
function squareColumnFrame(input) {
  if (!input.bandwidth || !Number.isFinite(input.centre) || !Number.isFinite(input.top) || input.value <= 0)
    return null;
  let gap = input.slots > 1 ? input.groupGap : 0, size = Math.max(0, (input.bandwidth - gap * (input.slots - 1)) / input.slots), column = computeSquareColumn({
    barLengthPx: input.baseline - input.top,
    squareSize: size,
    gap: input.squareGap,
    fit: input.fit
  });
  return {
    x: input.centre - input.bandwidth / 2 + input.slot * (size + gap),
    size,
    baseline: input.baseline,
    columnTop: input.baseline - column.columnHeight,
    column
  };
}
var DEFAULT_GROUND_SHADOW = 0.26, GLASS_TIP_OPACITY = 0.2;
function projectBarFrame(input) {
  let { value, offset, index, count, scale, horizontal, stacked, options } = input, groupGap = count > 1 ? options.groupGap ?? 4 : 0, thickness = !input.bandwidth ? 0 : stacked ? input.bandwidth : (input.bandwidth - groupGap * (count - 1)) / count, last = index === count - 1, stackGap = options.stackGap ?? 0, zero = scale(0), x, y, width, height;
  if (horizontal) {
    let start = scale(stacked ? offset : 0), end = scale((stacked ? offset : 0) + value);
    if (x = Math.min(start, end) + (stacked ? index * stackGap : 0), width = Math.abs(end - start), stacked && !last && stackGap > 0)
      width = Math.max(0, width - stackGap);
    y = input.bandStart + (stacked ? 0 : index * (thickness + groupGap)), height = thickness;
  } else {
    if (x = input.bandStart + (stacked ? 0 : index * (thickness + groupGap)), width = thickness, height = input.innerTop + input.innerHeight - scale(value), y = stacked ? scale(offset) - height - index * stackGap : scale(value), stacked && !last && stackGap > 0)
      height = Math.max(0, height - stackGap);
    let floored = !1, minimum = options.minBarHeight ?? 0;
    if (!stacked && minimum > 0 && value >= 0 && height < minimum)
      height = minimum, y = zero - minimum, floored = !0;
    if (options.perspective === !0 && value > 0 && !floored && (!stacked || last)) {
      let center = input.innerLeft + input.innerWidth / 2, categoryCenter = input.bandStart + input.bandwidth / 2, distance = input.innerWidth > 0 ? Math.min(1, Math.abs((categoryCenter - center) / (input.innerWidth / 2))) : 0, rise = barDepthAndRise(distance, Math.abs(zero - y), barDepthMaxDepth(input.step, input.bandwidth)).perspectiveRise, trim = Math.min(rise, Math.max(0, height - 1));
      y += trim, height -= trim;
    }
  }
  let radius = 0;
  if (options.perspective !== !0 && (!stacked || stackGap > 0 || last)) {
    if (typeof options.lineCap === "number")
      radius = options.lineCap;
    else if ((options.lineCap ?? "round") === "round")
      radius = Math.min(thickness / 2, 8);
  }
  return {
    x,
    y,
    width,
    height,
    radius,
    painted: Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
  };
}

// effect-ui/chart-core/bar/overlay-geometry.ts
var barEndValues = function(datums, stacked) {
  let byCategory = /* @__PURE__ */ new Map;
  for (let d of datums)
    if (Number.isFinite(d.value)) {
      let list = byCategory.get(d.category);
      if (list)
        list.push(d.value);
      else
        byCategory.set(d.category, [d.value]);
    }
  return new Map([...byCategory].map(([category, values]) => [
    category,
    stacked ? values.reduce((a, b) => a + b, 0) : Math.max(...values)
  ]));
}, dotCross = function({
  d,
  i,
  bandwidth,
  slot,
  gapPx,
  seriesCount,
  stacked,
  square
}) {
  if (square && d.value > 0) {
    let sqGap = seriesCount > 1 ? square.groupGap : 0, size = Math.max(0, (bandwidth - sqGap * (seriesCount - 1)) / seriesCount);
    return -bandwidth / 2 + i * (size + sqGap) + size / 2;
  }
  return stacked ? 0 : -bandwidth / 2 + i * (slot + gapPx) + slot / 2;
}, barOverlayDots = function(options) {
  let {
    datums,
    series,
    categories,
    barGap,
    barWidth,
    groupGap,
    radius = 5,
    squares,
    squareSnap,
    stacked = !1,
    stackGap = 0,
    ring
  } = options, slots = new Map(series.map((s, i) => [s.key, i])), byCategory = /* @__PURE__ */ new Map;
  for (let d of datums) {
    let list = byCategory.get(d.category);
    if (list)
      list.push(d);
    else
      byCategory.set(d.category, [d]);
  }
  let count = Math.max(1, series.length), gapPx = count > 1 ? groupGap : 0, bandFor = memoBand(categories, barGap, barWidth);
  return [...new Set(datums.map((d) => d.series))].map((key) => {
    let i = slots.get(key) ?? 0, item = series[i], fill = (item?.bar ?? item?.squares)?.stroke || item?.fill || "var(--chart-line-primary)";
    return {
      yAxis: yScaleForAxis(item?.yAxisId).yScale,
      valueOf: () => {
        return;
      },
      glide: !0,
      shapes: ring ? (plot) => {
        let half = ringHalfExtent(ring, bandFor(plot.innerWidth).bandwidth, count);
        return [
          {
            r: half,
            corner: half * 2 * Math.max(0, Math.min(0.5, ring.fraction)),
            fill: "transparent",
            stroke: ring.color ?? fill,
            strokeWidth: ring.strokeWidth
          }
        ];
      } : [{ r: radius, fill, stroke: "var(--chart-background)", strokeWidth: 2 }],
      at: (_row, plot, index) => {
        let list = byCategory.get(categories[index] ?? ""), sy = plot.yDomains[yScaleForAxis(item?.yAxisId).yScale];
        if (!list || !sy)
          return;
        let { bandwidth } = bandFor(plot.innerWidth), slot = Math.max(0, (bandwidth - gapPx * (count - 1)) / count), cumulative = 0, seen = 0;
        for (let d of list) {
          let { value } = d, along = 0;
          if (stacked)
            cumulative += Number.isFinite(d.value) ? d.value : 0, value = cumulative, along = seen * stackGap * -1, seen += 1;
          if (d.series === key) {
            let toY = (v) => plot.innerHeight - (v - sy[0]) / (sy[1] - sy[0] || 1) * plot.innerHeight, raw = toY(value) + along, y = squareSnap && !stacked && value > 0 ? topSquareCenterY({
              baselineY: toY(0),
              barLengthPx: toY(0) - raw,
              squareSize: slot,
              gap: squareSnap.squareGap,
              ...squareSnap.fit === void 0 ? {} : { fit: squareSnap.fit }
            }) : raw;
            return Number.isFinite(y) ? {
              dx: dotCross({
                d,
                i,
                bandwidth,
                slot,
                gapPx,
                seriesCount: series.length,
                stacked,
                square: squares?.get(d.series)
              }),
              y
            } : void 0;
          }
        }
        return;
      }
    };
  });
}, ringHalfExtent = function(ring, bandwidth, count) {
  if (bandwidth <= 0)
    return ring.size * ring.scale;
  return Math.max(0, (bandwidth - ring.slotGap * (count - 1)) / count) / 2 * ring.scale;
}, bandOf = function(categories, barGap, innerWidth, barWidth) {
  let band = scaleBand().domain(categories).range([0, innerWidth]).padding(barGap), bandwidth = barWidth ?? band.bandwidth();
  return { bandwidth, centre: (category) => (band(category) ?? Number.NaN) + bandwidth / 2 };
}, memoBand = function(categories, barGap, barWidth) {
  let width = Number.NaN, band = null;
  return (innerWidth) => {
    if (band === null || width !== innerWidth)
      width = innerWidth, band = bandOf(categories, barGap, innerWidth, barWidth);
    return band;
  };
};

// effect-ui/chart-core/kit/motion/springs.ts
var CROSSHAIR_SPRING = { damping: 30, mass: 1, stiffness: 300 }, TOOLTIP_BOX_SPRING = { damping: 20, mass: 1, stiffness: 100 }, HIGHLIGHT_SPRING = { damping: 28, mass: 1, stiffness: 180 }, DATE_PILL_SPRING = { damping: 35, mass: 1, stiffness: 400 }, HOVER_SPRING = { damping: 25, mass: 1, stiffness: 400 }, LIVE_Y_TICK_SPRING = { damping: 24, mass: 1, stiffness: 180 }, GAUGE_NOTCH_ENTER_SPRING = { damping: 20, mass: 1, stiffness: 300 }, MARKER_BODY_SPRING = { damping: 25, mass: 1, stiffness: 300 }, MARKER_BADGE_SPRING = { damping: 20, mass: 1, stiffness: 400 }, MARKER_ITEM_SPRING = { damping: 22, mass: 1, stiffness: 400 }, MARKER_ACT_SPRING = { damping: 17, mass: 1, stiffness: 400 };

// effect-ui/chart-core/cartesian/chart-config.ts
var DEFAULT_CHART_CONFIG = {
  tooltipSpring: CROSSHAIR_SPRING,
  tooltipBoxSpring: TOOLTIP_BOX_SPRING,
  highlightSpring: HIGHLIGHT_SPRING
};
var useChartConfig = (environment) => environment?.config ?? DEFAULT_CHART_CONFIG;

// effect-ui/chart-core/bar/marks.ts
import { createMark as createMark2 } from "@tanstack/charts";

// effect-ui/chart-core/bar/model.ts
import { Schema as Schema4 } from "effect";
import { scaleLinear as scaleLinear3 } from "d3-scale";
var flattenBarLayers = function(children) {
  return children.flatMap((child) => child.kind === "barDepthProvider" ? [
    { kind: "barDepthProvider", props: { ...child.props, children: [] } },
    ...flattenBarLayers(child.props.children ?? [])
  ] : [child]);
}, resolveBarSeries = function(children) {
  return flattenBarLayers(children).flatMap((child) => {
    if (child.kind === "bar") {
      let bar = child.props;
      return [
        {
          kind: "bar",
          key: bar.dataKey,
          fill: bar.fill ?? "var(--chart-line-primary)",
          yAxisId: barAxisId(bar.yAxisId),
          bar
        }
      ];
    }
    if (child.kind === "barSquares") {
      let squares = child.props;
      return [
        {
          kind: "squares",
          key: squares.dataKey,
          fill: squares.fill ?? "var(--chart-line-primary)",
          yAxisId: barAxisId(squares.yAxisId),
          squares
        }
      ];
    }
    return [];
  }).map((item, index) => ({ ...item, index }));
}, buildBarData = function(data, xKey, series, missingValues) {
  return data.flatMap((source, index) => series.flatMap((item) => {
    let value = source[item.key];
    if (missingValues === "gap" && (value === null || value === void 0))
      return [];
    return [
      {
        source,
        index,
        category: String(source[xKey]),
        series: item.key,
        seriesIndex: item.index,
        value: isBarValue(value) ? value : 0
      }
    ];
  }));
}, barValueDomain = function(datums, categories, stacked) {
  let values = stacked ? categories.map((category) => datums.filter((datum) => datum.category === category && Number.isFinite(datum.value)).reduce((total, datum) => total + datum.value, 0)) : datums.map((datum) => datum.value);
  return bklitYDomain(values);
}, barValueDomains = function(datums, categories, series, horizontal, stacked) {
  if (horizontal)
    return { left: barValueDomain(datums, categories, stacked) };
  let domains = /* @__PURE__ */ new Map;
  for (let id of new Set(series.map((item) => item.yAxisId))) {
    let keys = new Set(series.filter((item) => item.yAxisId === id).map((item) => item.key)), maximum = 0;
    for (let datum of datums)
      if (keys.has(datum.series) && Number.isFinite(datum.value) && datum.value > maximum)
        maximum = datum.value;
    let domain = scaleLinear3().domain([0, (maximum || 100) * 1.1]).nice().domain();
    domains.set(id, [domain[0] ?? 0, domain[1] ?? 110]);
  }
  if (!domains.has("left"))
    domains.set("left", [0, 100]);
  return Object.fromEntries(domains);
}, configuredBarDomains = function(datums, categories, series, props) {
  let horizontal = props.orientation === "horizontal", axes = flattenBarLayers(props.children).filter((child) => child.kind === "yAxis").map((child) => child.props), fixed = fixedYDomains(axes, props.yDomain), inferred = barValueDomains(datums, categories, series, horizontal, props.stacked === !0);
  return horizontal ? { left: fixed.left ?? inferred.left ?? [0, 100] } : { ...inferred, ...fixed };
}, isBarValue = Schema4.is(Schema4.Number), barAxisId = (id) => id === void 0 || id === "" ? "left" : String(id);

// effect-ui/chart-core/kit/pattern/resources-runtime.ts
var scopedPatternId = (prefix, id) => id.startsWith(`${prefix}-`) ? id : `${prefix}-${id}`;

// effect-ui/chart-core/bar/square-paints-runtime.ts
var hasSquarePaints = function(props) {
  return props.orientation !== "horizontal" && props.stacked !== !0 && resolveBarSeries(props.children).some((series) => series.squares?.useGradient === !0);
}, squareFill = function(uid, series, row) {
  let props = series.squares;
  if (props?.useGradient !== !0)
    return series.fill;
  let ids = squarePaintIds(uid, series.index, row);
  return `url(#${series.fill.startsWith("url(") && props.patternPreset !== void 0 && props.patternPreset !== "none" ? ids.pattern : ids.gradient})`;
}, paintId = (series, row, role) => `square-${series}-${row}-${role}`;
function squarePaintIds(uid, series, row) {
  return {
    gradient: scopedPatternId(`${uid}-square-paints`, paintId(series, row, "gradient")),
    pattern: scopedPatternId(`${uid}-square-paints`, paintId(series, row, "pattern"))
  };
}

// effect-ui/chart-core/kit/motion/resume-enter.ts
var resumeEnter = function(plan, enterAt, now) {
  if (enterAt === null)
    return !1;
  let local = now - enterAt - plan.delay;
  if (local >= plan.duration)
    return !1;
  if (local <= 0)
    return {
      delay: -local,
      transition: { type: "tween", duration: plan.duration, easing: plan.easing }
    };
  let done = local / plan.duration, from = plan.easing(done), rest = 1 - from;
  return {
    delay: 0,
    transition: {
      type: "tween",
      duration: plan.duration - local,
      easing: (t) => rest < 0.000001 ? t : (plan.easing(done + (1 - done) * t) - from) / rest
    }
  };
};

// effect-ui/chart-core/bar/enter-timing.ts
var enterOrResume = function(clock, phase, plan) {
  return clock.at === null || phase === "enter" ? {
    delay: plan.delay,
    transition: { type: "tween", duration: plan.duration, easing: plan.easing }
  } : resumeEnter(plan, clock.at, clock.now());
};

// effect-ui/chart-core/kit/renderer-dom.ts
var attr = (op, key) => `[data-ts-key${op}="${key}"]`, keyIs = (key) => attr("", key), keyStarts = (prefix) => attr("^", prefix), keyEnds = (suffix) => attr("$", suffix), keyHas = (part) => attr("*", part), CLS = {
  marks: ".ts-chart__marks",
  area: ".ts-chart__area",
  dot: ".ts-chart__dot",
  focusLayer: ".ts-chart__focus-layer",
  guideLayer: ".ts-chart__focus-guide-layer",
  crosshair: ".ts-chart__crosshair",
  crosshairPlot: ".ts-chart__crosshair-plot",
  crosshairMarker: ".ts-chart__crosshair-marker",
  crosshairLabelX: ".ts-chart__crosshair-label--x"
}, NOT_MOTION = ":not([data-ts-motion-role])", isMotionNode = (el) => el.hasAttribute("data-ts-motion-role"), FOCUS_LAYERS = `${CLS.focusLayer},${CLS.guideLayer}`;

// effect-ui/chart-core/bar/hover.ts
var indexDimRules = function(scope, count, select, keep, declarations) {
  let rules = [];
  for (let i = 0;i < count; i += 1)
    rules.push(`${scope}[data-hover="${i}"] ${select}:not(${keep(i)}){${declarations}}`);
  return rules;
}, tickRules = function(scope, tick, count) {
  let rules = [
    `${scope} text${keyStarts(tick.prefix)}${NOT_MOTION}{--bkm-bar-transition:opacity ${tick.ms}ms ease-in-out,fill ${tick.ms}ms ease-in-out}`
  ];
  if (tick.ramp !== void 0)
    return rules.push(typedAttr(`${scope}[data-hover] text${keyStarts(tick.prefix)}{--bkm-bar-opacity:clamp(0,calc((abs(attr(x type(<number>)) - var(${FOCUS_X_VAR},-9999)) - ${tick.ramp}) / 20),1)!important}`)), rules;
  for (let [index, pos] of tick.positions.slice(0, count).entries())
    if (pos >= 0)
      rules.push(`${scope}[data-hover="${index}"] text${keyStarts(tick.prefix)}:nth-child(${pos + 1}){--bkm-bar-opacity:1!important;--bkm-bar-fill:var(--bkm-foreground)!important}`);
  return rules;
}, barDimCss = function(scope, targets, tick, count) {
  let rules = [];
  for (let target of targets) {
    if (target.legendOnly !== !0) {
      let transition = target.snap === !0 ? "none" : `opacity ${HOVER_TRANSITION_MS}ms ${target.easing ?? "ease-in-out"}`;
      if (rules.push(`${scope} ${target.select}${NOT_MOTION}{--bkm-bar-transition:${transition}}`), target.keep === null)
        rules.push(`${scope}[data-hover] ${target.select}{--bkm-bar-opacity:${target.dim}!important}`);
      else
        rules.push(...indexDimRules(scope, count, target.select, target.keep, `--bkm-bar-opacity:${target.dim}!important`));
    }
    if (target.seriesIndex !== void 0 && target.snap !== !0)
      rules.push(`${scope}[data-legend]:not([data-hover]):not([data-legend="${target.seriesIndex}"]) ${target.select}{--bkm-bar-opacity:${target.dim}!important}`);
  }
  if (tick)
    rules.push(...tickRules(scope, tick, count));
  return rules.join("");
}, typedAttr = (css) => `@supports (opacity: attr(opacity type(<number>), 1)){${css}}`, cssAttr = (value) => value.replaceAll(/["\\\n]/gu, String.raw`\$&`), barIndexClass = (index) => `bkm-bi${index}`, HOVER_TRANSITION_MS = 150, FOCUS_X_VAR = "--bkm-bfx";

// effect-ui/chart-core/bar/marks.ts
var trackNode = function(input, f, seedTop) {
  let height = Math.max(0, f.columnTop - seedTop);
  return {
    kind: "rect",
    key: `${f.pointKey}:sq0`,
    className: f.className,
    x: f.x,
    y: input.seed ? seedTop : f.columnTop - height,
    width: f.size,
    height: input.seed ? f.baseline - seedTop : height,
    radius: f.radius,
    ariaHidden: !0,
    style: { fill: input.fill, opacity: input.opacity }
  };
}, squareNodes = function(input, f, col, rowIndex) {
  return col.positions.map((rel, i) => {
    let squareY = f.columnTop + rel, seed = input.seed && input.animate;
    return {
      kind: "rect",
      key: `${f.pointKey}:sq${i}`,
      className: f.className,
      x: f.x,
      y: seed ? squareY + f.size : squareY,
      width: f.size,
      height: seed ? 0 : f.size,
      radius: f.radius,
      style: { fill: input.fillOf?.(rowIndex) ?? input.fill, opacity: 1 }
    };
  });
}, columnTiming = function(input, counts, ctx) {
  let { id, kind } = input, total = input.animationDuration, cat = Math.max(0, ctx.datumIndex), sqIndex = Number(/:sq(?<square>\d+)$/u.exec(ctx.key)?.groups?.square ?? 0), count = counts.get(ctx.key.slice(id.length + 1).replace(/:sq\d+$/u, "")) ?? 1, cascade = kind === "squares" && count > 1 ? total * 0.4 / (count - 1) : 0, trackSpan = count > 1 ? total * 1.4 : total, plan = {
    delay: cat * input.staggerMs + sqIndex * cascade,
    duration: kind === "squares" ? total : trackSpan,
    easing: REVEAL_EASING
  };
  return enterOrResume(input.clock, ctx.phase, plan);
}, columnMark = function(input) {
  let { id, datums, slot, slots, groupGap, kind } = input, counts = /* @__PURE__ */ new Map;
  return createMark2(() => ({
    id,
    channels: {
      x: { scale: "x", values: datums.map((d) => d.category) },
      y: { scale: input.yScale, includeZero: !0, values: datums.map((d) => d.value) }
    },
    motion: input.animate ? (ctx) => columnTiming(input, counts, ctx) : !1,
    render: ({ scales, color }) => {
      let sx = scaleAt(scales, "x"), sy = scaleAt(scales, input.yScale), nodes = [], points = [];
      if (sx === void 0 || sy === void 0)
        return { nodes, points };
      if (input.live.innerHeight <= 0)
        return { nodes, points };
      for (let [index, d] of datums.entries()) {
        let projected = squareColumnFrame({
          centre: sx.map(d.category) - sx.bandwidth / 2 + input.bandWidth / 2,
          bandwidth: input.bandWidth,
          baseline: sy.map(0),
          top: sy.map(d.value),
          value: d.value,
          slot,
          slots,
          groupGap,
          squareGap: input.squareGap,
          fit: input.squareFit
        }), pointKey = `${id}:${d.index}`, className = `${columnClass(kind, slot)} ${barIndexClass(d.index)}`;
        if (points.push({
          key: pointKey,
          markId: id,
          group: d.series,
          groupLabel: d.series,
          datum: d,
          datumIndex: index,
          xValue: d.category,
          yValue: d.value,
          x: projected === null ? sx.map(d.category) - sx.bandwidth / 2 + input.bandWidth / 2 : projected.x + projected.size / 2,
          y: projected?.columnTop ?? sy.map(d.value),
          color: color(d.series)
        }), projected !== null && projected.size > 0) {
          let { x, size, baseline, columnTop, column: col } = projected, radius = size * input.squareRadius;
          counts.set(String(d.index), col.count);
          let frame = { pointKey, className, x, size, radius, columnTop, baseline };
          nodes.push(...kind === "track" ? [trackNode(input, frame, sy.map(sy.domain[1]))] : squareNodes(input, frame, col, d.index));
        }
      }
      return { nodes, points };
    }
  }));
}, buildExtraMarks = function(input) {
  let { series, datums, children, animationDuration } = input, squares = series.flatMap((s) => s.kind === "squares" && s.squares ? [{ series: s, props: s.squares }] : []), out = [];
  if (input.stacked === !0)
    return { marks: out, hover: [] };
  let staggerMs = animationDuration * 0.4 / Math.max(1, input.categories.length), track = children.find((child) => child.kind === "barColumnTrack")?.props, slots = series.length, hover = [], common = {
    bandWidth: input.bandWidth,
    uid: input.uid,
    seed: input.seed,
    clock: input.clock,
    live: input.live,
    animationDuration,
    staggerMs,
    animate: !0
  };
  if (track !== void 0)
    for (let s of series)
      hover.push({ select: `.${columnClass("track", s.index)}`, keep: null, dim: 0, snap: !0 }), out.push(columnMark({
        ...common,
        id: `track:${s.key}`,
        datums: datums.filter((d) => d.series === s.key),
        slot: s.index,
        yScale: yScaleForAxis(s.yAxisId).yScale,
        slots,
        groupGap: track.groupGap ?? 4,
        kind: "track",
        squareGap: track.squareGap ?? SQUARE_GAP,
        squareRadius: track.squareRadius ?? SQUARE_RADIUS,
        squareFit: track.squareFit ?? !1,
        fill: track.fill ?? "var(--chart-grid)",
        opacity: track.opacity ?? 0.3,
        staggerMs: columnStagger(track.staggerDelay, staggerMs)
      }));
  for (let { series: s, props } of squares)
    hover.push({
      select: `.${columnClass("squares", s.index)}`,
      keep: (index) => `.${barIndexClass(index)}`,
      dim: props.fadedOpacity ?? input.faded,
      easing: "ease-out",
      seriesIndex: s.index
    }), out.push(columnMark({
      ...common,
      id: `squares:${s.key}`,
      animate: props.animate ?? !0,
      datums: datums.filter((d) => d.series === s.key),
      slot: s.index,
      yScale: yScaleForAxis(s.yAxisId).yScale,
      slots,
      groupGap: props.groupGap ?? 4,
      kind: "squares",
      squareGap: props.squareGap ?? SQUARE_GAP,
      squareRadius: props.squareRadius ?? SQUARE_RADIUS,
      squareFit: props.squareFit ?? !1,
      fill: s.fill,
      fillOf: (rowIndex) => squareFill(input.uid, s, rowIndex),
      opacity: 1,
      staggerMs: columnStagger(props.staggerDelay, staggerMs)
    }));
  return { marks: out, hover };
}, columnStagger = function(delay, fallbackMs) {
  return delay === void 0 ? fallbackMs : delay * 1000;
}, columnClass = (kind, seriesIndex) => `bkm-b${kind}-s${seriesIndex}`, SQUARE_GAP = 3, SQUARE_RADIUS = 0.25, scaleAt = (scales, key) => scales[key];

// effect-ui/chart-core/bar/depth.ts
import { createMark as createMark3 } from "@tanstack/charts";

// effect-ui/chart-core/bar/depth-frame.ts
var projectDepthEntry = function(datum, provider, frame) {
  if (!frame.bandWidth)
    return;
  let bandX = frame.categoryStart(datum.category);
  if (!Number.isFinite(bandX))
    return;
  let segments = provider?.segmentsAccessor?.(datum.source)?.filter((segment) => segment.value > 0) ?? [], total = segments.reduce((sum, segment) => sum + segment.value, 0), top = segments.at(-1), value = segments.length > 0 ? total : datum.value, entry = depthEntry({
    index: datum.index,
    label: datum.category,
    value,
    bandX,
    bandWidth: frame.bandWidth,
    step: frame.bandStep,
    innerWidth: frame.innerWidth,
    plotLeft: frame.plotLeft,
    baselineY: frame.valueY(0, datum.series),
    valueY: frame.valueY(value, datum.series),
    minBarHeight: provider?.minBarHeight ?? 0,
    ...top === void 0 || total <= 0 ? {} : { topSegmentFraction: top.value / total }
  });
  return entry === void 0 ? void 0 : { ...entry, segments };
}, depthSilhouette = function(entry) {
  let {
    bandX: x,
    bandWidth: width,
    topY: top,
    bottomY: bottom,
    depth,
    perspectiveRise: rise
  } = entry;
  return (depth <= 0 ? [
    [x, top],
    [x + width, top],
    [x + width, bottom],
    [x, bottom]
  ] : entry.isRightOfCenter ? [
    [x - depth, top - rise],
    [x + width - depth, top - rise],
    [x + width, top],
    [x + width, bottom],
    [x, bottom],
    [x - depth, bottom - rise]
  ] : [
    [x, top],
    [x + depth, top - rise],
    [x + width + depth, top - rise],
    [x + width + depth, bottom - rise],
    [x + width, bottom],
    [x, bottom]
  ]).map(([px, py], index) => `${index === 0 ? "M" : "L"} ${px} ${py}`).join(" ") + " Z";
};
function depthSidePieces(entry, baseColor) {
  if (entry.segments.length === 0)
    return [{ points: sidePoints(entry, entry.topY, entry.bottomY), color: baseColor }];
  let total = entry.segments.reduce((sum, segment) => sum + segment.value, 0), cursor = entry.bottomY;
  return entry.segments.map((segment, index) => {
    let natural = segment.value / total * entry.naturalHeight, height = index === entry.segments.length - 1 ? Math.max(0, natural - entry.topYTrim) : natural, bottom = cursor;
    return cursor -= height, { points: sidePoints(entry, cursor, bottom), color: segment.color ?? baseColor };
  });
}

// effect-ui/chart-core/bar/depth.ts
var buildDepthMarks = function(input) {
  let { children, datums, series } = input, provider = children.filter((child) => child.kind === "barDepthProvider").map((child) => child.props).at(0), backs = children.filter((child) => child.kind === "barDepthBack").map((child) => child.props), fronts = children.filter((child) => child.kind === "barDepthFront").map((child) => child.props), pulses = children.filter((child) => child.kind === "barPulse").map((child) => child.props);
  if (backs.length + fronts.length + pulses.length === 0)
    return {
      marks: [],
      gradients: [],
      hover: [],
      clips: [],
      targets: []
    };
  let groundShadow = provider?.groundShadow ?? DEFAULT_GROUND_SHADOW, projected = /* @__PURE__ */ new Map, frameFor = (datum) => {
    if (!projected.has(datum))
      projected.set(datum, projectDepthEntry(datum, provider, input.depthFrame));
    return projected.get(datum);
  }, clips = [], targets = [], targetClass = (family, datum) => `bkm-depth-${family}-${datum.seriesIndex}-${datum.index}`, fillOf = (key) => series.find((s) => s.key === key)?.fill ?? "var(--chart-line-primary)", glassId = `${input.uid}-glass`, negativeGlassId = `${input.uid}-glass-negative`, sideRtl = `${input.uid}-side-rtl`, sideLtr = `${input.uid}-side-ltr`, topShade = `${input.uid}-top-shade`, pulseId = `${input.uid}-pulse`, gradients = [
    {
      id: sideRtl,
      x1: 1,
      y1: 0,
      x2: 0,
      y2: 1,
      stops: [
        { offset: 0, color: "black", opacity: 0.05 },
        { offset: 1, color: "black", opacity: 0.55 }
      ]
    },
    {
      id: sideLtr,
      x1: 0,
      y1: 0,
      x2: 1,
      y2: 1,
      stops: [
        { offset: 0, color: "black", opacity: 0.05 },
        { offset: 1, color: "black", opacity: 0.55 }
      ]
    },
    {
      id: topShade,
      x1: 0,
      y1: 1,
      x2: 0,
      y2: 0,
      stops: [
        { offset: 0, color: "black", opacity: 0 },
        { offset: 1, color: "black", opacity: 0.18 }
      ]
    },
    {
      id: glassId,
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 1,
      stops: [
        { offset: 0, color: "white", opacity: GLASS_TIP_OPACITY },
        { offset: 0.03, color: "white", opacity: 0.09 },
        { offset: 0.08, color: "white", opacity: 0.02 },
        { offset: 0.55, color: "white", opacity: 0 },
        { offset: 1, color: "black", opacity: groundShadow }
      ]
    },
    {
      id: negativeGlassId,
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 1,
      stops: [
        { offset: 0, color: "black", opacity: groundShadow },
        { offset: 0.45, color: "white", opacity: 0 },
        { offset: 0.92, color: "white", opacity: 0.02 },
        { offset: 0.97, color: "white", opacity: 0.09 },
        { offset: 1, color: "white", opacity: GLASS_TIP_OPACITY }
      ]
    },
    {
      id: pulseId,
      x1: 0,
      y1: 1,
      x2: 0,
      y2: 0,
      stops: PULSE_STOPS.map(([offset, weight]) => ({
        offset,
        color: "white",
        opacity: PULSE_WAVE_PEAK_OPACITY * weight
      }))
    }
  ], out = [], hover = [], make = (id, family, key, dimTo, draw) => {
    let rows = datums.filter((d) => d.series === key), seriesIndex = series.find((s) => s.key === key)?.index, familyClass = `bkm-bd-${family}-s${seriesIndex}`;
    if (family !== "pulse")
      for (let datum of rows) {
        let entry = frameFor(datum);
        if (entry === void 0 || (family === "back" ? entry.depth < 0.5 : entry.bandWidth <= 0))
          continue;
        targets.push({
          key: `${id}:${datum.index}`,
          className: targetClass(family, datum),
          clipId: `${input.uid}-depth-clip-${datum.seriesIndex}-${datum.index}`,
          kind: family,
          entry
        });
      }
    return hover.push({
      select: `.${familyClass}`,
      keep: (index) => `.${barIndexClass(index)}`,
      dim: dimTo,
      easing: "ease-out",
      ...seriesIndex === void 0 ? {} : { seriesIndex }
    }), createMark3(() => ({
      id,
      channels: {
        x: { scale: "x", values: rows.map((d) => d.category) },
        y: { scale: "y", includeZero: !0, values: rows.map((d) => d.value) }
      },
      motion: !1,
      render: ({ color }) => {
        let nodes = [], points = [];
        for (let [index, d] of rows.entries()) {
          let e = frameFor(d);
          if (e) {
            points.push({
              key: `${id}:${d.index}`,
              markId: id,
              group: d.series,
              groupLabel: d.series,
              datum: d,
              datumIndex: index,
              xValue: d.category,
              yValue: d.value,
              x: e.bandX + e.bandWidth / 2,
              y: e.topY,
              color: color(d.series)
            });
            for (let node of draw(d, e, d.index))
              nodes.push({
                ...node,
                className: joinClasses(node.className, familyClass, barIndexClass(d.index))
              });
          }
        }
        return { nodes, points };
      }
    }));
  };
  for (let back of backs)
    out.push(make(`depth-back:${back.dataKey}`, "back", back.dataKey, input.faded, (d, e, i) => {
      let color = back.colorAccessor?.(d.source, i) ?? back.color ?? fillOf(back.dataKey), k = `depth-back:${back.dataKey}:${d.index}`, nodes = [];
      if (e.depth >= 0.5)
        nodes.push({
          kind: "group",
          key: `${k}:faces`,
          ariaHidden: !0,
          children: [
            {
              kind: "group",
              key: `${k}:side-reveal`,
              className: `${targetClass("back", d)}-side`,
              clip: {
                x: e.bandX - e.depth - 1,
                y: input.revealed ? e.topY - e.perspectiveRise : e.baselineY,
                width: e.bandWidth + 2 * e.depth + 2,
                height: input.revealed ? e.barHeight + e.perspectiveRise : 0
              },
              children: [
                ...depthSidePieces(e, color).map((piece, index) => ({
                  kind: "area",
                  key: index === 0 ? `${k}:side` : `${k}:side:${index}`,
                  ariaHidden: !0,
                  points: piece.points,
                  style: { fill: piece.color }
                })),
                {
                  kind: "area",
                  key: `${k}:side-shade`,
                  ariaHidden: !0,
                  points: sidePoints(e, e.topY, e.bottomY),
                  style: { fill: `url(#${e.isRightOfCenter ? sideRtl : sideLtr})` }
                },
                {
                  kind: "area",
                  key: `${k}:side-glass`,
                  ariaHidden: !0,
                  points: sidePoints(e, e.topY, e.bottomY),
                  style: { fill: `url(#${e.isNegative ? negativeGlassId : glassId})` }
                }
              ]
            },
            {
              kind: "group",
              key: `${k}:lid-reveal`,
              className: `${targetClass("back", d)}-lid`,
              translateY: input.revealed || e.isNegative ? 0 : e.barHeight,
              style: { opacity: !input.revealed && e.isNegative ? 0 : 1 },
              children: [
                {
                  kind: "area",
                  key: `${k}:lid`,
                  ariaHidden: !0,
                  points: lidPoints(e),
                  style: { fill: e.segments.at(-1)?.color ?? color }
                },
                {
                  kind: "area",
                  key: `${k}:lid-tip`,
                  ariaHidden: !0,
                  points: lidPoints(e),
                  style: { fill: "white", opacity: GLASS_TIP_OPACITY }
                },
                {
                  kind: "area",
                  key: `${k}:lid-shade`,
                  ariaHidden: !0,
                  points: lidPoints(e),
                  style: { fill: `url(#${topShade})` }
                }
              ]
            }
          ]
        });
      return nodes;
    }));
  for (let front of fronts)
    out.push(make(`depth-front:${front.dataKey}`, "front", front.dataKey, input.faded, (d, e) => e.bandWidth > 0 ? [
      {
        kind: "rect",
        key: `depth-front:${front.dataKey}:${d.index}:glass`,
        className: `${targetClass("front", d)}-glass`,
        ariaHidden: !0,
        x: e.bandX,
        y: input.revealed ? e.topY : e.baselineY,
        width: e.bandWidth,
        height: input.revealed ? e.barHeight : 0,
        style: { fill: `url(#${e.isNegative ? negativeGlassId : glassId})` }
      }
    ] : []));
  for (let pulse of pulses)
    if (pulse.pulsePaused !== !0 && input.revealed && pulse.activeIndex !== void 0) {
      let activeIndex = pulse.activeIndex, datum = datums.find((item) => item.series === pulse.dataKey && item.index === activeIndex), full = datum === void 0 ? void 0 : frameFor(datum), seriesIndex = series.find((item) => item.key === pulse.dataKey)?.index ?? 0, className = `bkm-pulse-${seriesIndex}-${activeIndex}`;
      if (full !== void 0 && !input.seed && full.barHeight > 0 && !Number.isNaN(full.barHeight))
        clips.push({
          id: `${input.uid}-pulse-clip-${seriesIndex}-${activeIndex}`,
          className,
          path: depthSilhouette(full)
        });
      out.push(make(`bar-pulse:${pulse.dataKey}`, "pulse", pulse.dataKey, input.faded, (d, e, i) => {
        if (i !== activeIndex || Number.isNaN(e.barHeight) || e.barHeight <= 0)
          return [];
        let k = `bar-pulse:${pulse.dataKey}:${d.index}`, waveHeight = Math.max(e.barHeight * PULSE_WAVE_HEIGHT_RATIO, PULSE_WAVE_HEIGHT_MIN_PX), travelTop = e.topY - e.perspectiveRise - waveHeight;
        return [
          {
            kind: "group",
            key: k,
            ariaHidden: !0,
            className,
            children: [
              {
                kind: "group",
                key: `${k}:sweep`,
                className: e.isNegative ? "ts-bkm-bar-pulse-wave bkm-pulse-negative" : "ts-bkm-bar-pulse-wave",
                ariaHidden: !0,
                children: [
                  {
                    kind: "rect",
                    key: `${k}:wave`,
                    ariaHidden: !0,
                    x: e.bandX - e.depth - 1,
                    y: e.bottomY,
                    width: e.bandWidth + 2 * e.depth + 2,
                    height: waveHeight,
                    style: { fill: `url(#${pulseId})` }
                  },
                  {
                    kind: "rect",
                    key: `${k}:span`,
                    ariaHidden: !0,
                    x: e.bandX,
                    y: travelTop + waveHeight,
                    width: 1,
                    height: 1,
                    style: { fill: "none" }
                  }
                ]
              }
            ]
          }
        ];
      }));
    }
  return { marks: out, gradients, hover, clips, targets };
}, joinClasses = (...values) => values.filter((value) => value !== void 0).join(" "), PULSE_WAVE_HEIGHT_RATIO = 0.55, PULSE_WAVE_HEIGHT_MIN_PX = 36, PULSE_WAVE_PEAK_OPACITY = 0.85, PULSE_STOPS = [
  [0, 0],
  [0.1, 0],
  [0.22, 0.18],
  [0.34, 0.5],
  [0.44, 0.85],
  [0.5, 1],
  [0.56, 0.85],
  [0.66, 0.5],
  [0.78, 0.18],
  [0.9, 0],
  [1, 0]
];

// effect-ui/chart-core/bar/chart-decorations.ts
var barHoverTargets = function(bars) {
  return [
    ...bars.map((item) => ({
      select: `${keyStarts("bars:")}${keyEnds(`:${cssAttr(item.key)}`)}:not(g)`,
      keep: null,
      dim: bars[0]?.bar?.fadedOpacity ?? 0.3,
      seriesIndex: item.index,
      legendOnly: !0
    })),
    {
      select: `${keyStarts("bars:")}:not(g)`,
      keep: (index) => `:is(${bars.map((item) => keyEnds(`:${index}:${cssAttr(item.key)}`)).join(",")})`,
      dim: bars[0]?.bar?.fadedOpacity ?? 0.3
    }
  ];
};
function buildBarDecorations({
  common,
  bars,
  horizontal,
  loading,
  innerHeight
}) {
  let extra = horizontal || loading ? void 0 : buildExtraMarks({ ...common, live: { innerHeight } }), depth = horizontal || loading ? void 0 : buildDepthMarks(common), marks = [...extra?.marks ?? [], ...depth?.marks ?? []], hover = [
    ...barHoverTargets(bars),
    ...extra?.hover ?? [],
    ...depth?.hover ?? []
  ];
  return {
    marks,
    hover,
    gradients: depth?.gradients ?? [],
    pulseClips: depth?.clips ?? [],
    depthTargets: depth?.targets ?? []
  };
}

// effect-ui/chart-core/bar/chart-bars.ts
import { createMark as createMark4 } from "@tanstack/charts";

// effect-ui/chart-core/bar/front-precision.ts
var encode = (value) => Array.from(value, (unit) => unit.codePointAt(0)?.toString(16)).join("-"), barFrontClass = (id, key) => `bkm-bar-front-${encode(id)}--${encode(key)}`, axes = ["x", "y", "width", "height"], currentProperty = (axis) => `--bkm-bar-current-${axis}`, barFrontTargetCss = (rectangles) => rectangles.map((rect) => `.${rect.className}{${axes.map((axis) => `--bkm-bar-target-${axis}:${rect[axis]}px`).join(";")};--bkm-bar-radius:${rect.radius ?? 0}px}`).join("");
function barFrontCurrentRules(element) {
  let style = element.ownerDocument.createElement("style");
  style.dataset.bkmBarCurrentGeometry = "", element.append(style);
  let view = element.ownerDocument.defaultView;
  if (view === null)
    throw Error("Bar current geometry requires its owning Window");
  return {
    acquire(className) {
      let { sheet } = style;
      if (sheet === null)
        throw Error("Bar current geometry requires its mounted stylesheet");
      let index = sheet.insertRule(`.${className}{}`, sheet.cssRules.length), rule = sheet.cssRules[index];
      if (!(rule instanceof view.CSSStyleRule))
        throw Error("Bar current geometry requires a CSS style rule");
      return {
        set(axis, value) {
          rule.style.setProperty(currentProperty(axis), `${value}px`);
        },
        destroy() {
          let currentIndex = [...sheet.cssRules].indexOf(rule);
          if (currentIndex !== -1)
            sheet.deleteRule(currentIndex);
        }
      };
    },
    destroy() {
      style.remove();
    }
  };
}

// effect-ui/chart-core/bar/chart-bars.ts
var pointPosition = (frame, end, horizontal) => horizontal ? { x: end, y: frame.y + frame.height / 2 } : { x: frame.x + frame.width / 2, y: end };
function nativeBarMarks(input) {
  let { bars, series, datums, horizontal, stacked, loading, categoryBand } = input, fills = new Map(series.map((item) => [item.key, item.fill])), byKey = new Map(series.map((item) => [item.key, item])), rows = datums.filter((datum) => byKey.get(datum.series)?.kind === "bar"), offsets = /* @__PURE__ */ new Map, positive = /* @__PURE__ */ new Map, negative = /* @__PURE__ */ new Map;
  for (let datum of datums) {
    let totals = horizontal && datum.value < 0 ? negative : positive, previous = totals.get(datum.index) ?? 0;
    offsets.set(datum, previous), totals.set(datum.index, previous + (Number.isFinite(datum.value) ? datum.value : 0));
  }
  let mark = createMark4(() => ({
    id: "bars",
    motion: !1,
    channels: {
      color: { scale: "color", values: rows.map((datum) => datum.series) },
      ...horizontal ? {
        x: { scale: "x", includeZero: !0, values: rows.map((datum) => datum.value) },
        y: { scale: "y", values: rows.map((datum) => datum.category) }
      } : {
        x: { scale: "x", values: rows.map((datum) => datum.category) },
        ...Object.fromEntries([...new Set(series.map((item) => item.yAxisId))].map((id) => [
          yScaleForAxis(id).yScale,
          {
            scale: yScaleForAxis(id).yScale,
            includeZero: !0,
            values: rows.filter((datum) => byKey.get(datum.series)?.yAxisId === id).map((datum) => datum.value)
          }
        ]))
      }
    },
    render: ({ scales, chart }) => {
      let category = scaleAt(scales, horizontal ? "y" : "x"), nodes = [], points = [];
      if (category === void 0)
        return input.onProjected(""), { nodes, points };
      for (let [datumIndex, datum] of rows.entries()) {
        let item = byKey.get(datum.series);
        if (item?.bar === void 0 || !Number.isFinite(datum.value))
          continue;
        let valueScale = scaleAt(scales, horizontal ? "x" : yScaleForAxis(item.yAxisId).yScale);
        if (valueScale === void 0)
          continue;
        let value = loading ? 0 : datum.value, offset = stacked && !loading ? offsets.get(datum) ?? 0 : 0, frame = projectBarFrame({
          value,
          offset,
          index: item.index,
          count: Math.max(1, series.length),
          bandStart: category.map(datum.category) - category.bandwidth / 2,
          bandwidth: input.bandWidth,
          step: categoryBand.step(),
          innerLeft: chart.x,
          innerTop: chart.y,
          innerWidth: chart.width,
          innerHeight: chart.height,
          horizontal,
          stacked,
          scale: (number) => valueScale.map(number),
          options: item.bar
        }), key = `bars:${datum.index}:${datum.series}`, color = fills.get(datum.series) ?? "var(--chart-line-primary)", end = valueScale.map(offset + value), interval = horizontal ? { x1Value: offset, x2Value: offset + value, xInterval: "difference" } : { y1Value: offset, y2Value: offset + value, yInterval: "difference" }, point = {
          key,
          markId: "bars",
          group: datum.series,
          groupLabel: datum.series,
          datum,
          datumIndex,
          xValue: horizontal ? datum.value : datum.category,
          yValue: horizontal ? datum.category : datum.value,
          ...interval,
          ...pointPosition(frame, end, horizontal),
          color
        };
        if (points.push(point), frame.painted)
          nodes.push({
            kind: "rect",
            key,
            className: barFrontClass(input.id, key),
            x: frame.x,
            y: frame.y,
            width: frame.width,
            height: frame.height,
            radius: frame.radius,
            interaction: { point, affinity: horizontal ? "y" : "x" },
            style: { fill: color }
          });
      }
      return input.onProjected(barFrontTargetCss(nodes)), {
        nodes: [
          {
            kind: "group",
            key: "bars",
            className: `ts-chart__bar ts-chart__bar-${horizontal ? "x" : "y"}`,
            ariaHidden: !0,
            children: nodes
          }
        ],
        points
      };
    }
  }));
  return { nativeBars: bars.length === 0 ? [] : [mark] };
}

// effect-ui/chart-core/bar/chart-scales.ts
import { scaleLinear as scaleLinear4 } from "d3-scale";

// effect-ui/chart-core/cartesian/grid-guides.ts
import { ruleX, ruleY } from "@tanstack/charts/rule";
import { decorative as decorative3 } from "@tanstack/charts/mark/decorative";
import { createMark as createMark5 } from "@tanstack/charts";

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
  let document2 = svg.ownerDocument, namespace = "http://www.w3.org/2000/svg", nodes = /* @__PURE__ */ new Map;
  return {
    draw: (masks) => {
      let active = new Set(masks?.map((mask) => mask.id));
      for (let [id, node] of nodes)
        if (!active.has(id))
          node.defs.remove(), nodes.delete(id);
      for (let value of masks ?? []) {
        let node = nodes.get(value.id);
        if (node === void 0) {
          let defs = document2.createElementNS("http://www.w3.org/2000/svg", "defs"), gradient = document2.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
          setSvgAttributes(gradient, gradientAttributes(value));
          for (let stop of stops) {
            let element = document2.createElementNS("http://www.w3.org/2000/svg", "stop");
            setSvgAttributes(element, {
              offset: stop.offset,
              "stop-color": "white",
              "stop-opacity": stop.opacity
            }), gradient.append(element);
          }
          let mask = document2.createElementNS("http://www.w3.org/2000/svg", "mask"), rect = document2.createElementNS("http://www.w3.org/2000/svg", "rect");
          mask.append(rect), defs.append(gradient, mask), svg.append(defs), node = { defs, mask, rect }, nodes.set(value.id, node);
        }
        setSvgAttributes(node.mask, maskAttributes(value)), setSvgAttributes(node.rect, rectAttributes(value));
      }
    }
  };
}

// effect-ui/chart-core/cartesian/grid-guides.ts
var withoutEdges = function(ticks, hide) {
  return hide && ticks.length > 2 ? ticks.slice(1, -1) : ticks;
}, sourceGridMark = function(mark, presentation, direction) {
  if (presentation === void 0)
    return mark;
  return createMark5((context) => {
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

// effect-ui/chart-core/bar/chart-scales.ts
var valueScaleFor = function({ domain, horizontal }, yAxis, grid, rowGuides) {
  let valueScale = {
    scale: scaleLinear4().domain(domain),
    grid: grid !== void 0 && (rowGuides?.native ?? grid.vertical !== !1) ? gridLineStyle(grid) : !1,
    axis: !1
  };
  if (!horizontal)
    valueScale = {
      ...valueScale,
      side: yAxis?.orientation ?? "left"
    };
  return valueScale;
};
function categoryScaleFor({ categories, categoryBand, horizontal }, labelAxis) {
  let showAll = labelAxis?.showAllLabels ?? horizontal, maxLabels = labelAxis?.maxLabels ?? (horizontal ? 20 : 12), tickValues = labelAxis === void 0 || showAll || categories.length <= maxLabels ? void 0 : categories.filter((_, index) => index % Math.ceil(categories.length / maxLabels) === 0);
  return { categoryScale: {
    scale: categoryBand,
    grid: !1,
    axis: !1
  }, tickValues };
}
function buildBarScales(input) {
  let { domain, horizontal, xAxis, numericAxis, grid } = input, rowGuides = horizontal ? void 0 : gridRowGuides(grid, scaleLinear4().domain(domain), numericAxis !== void 0, numericAxis?.numTicks), { categoryScale, tickValues } = categoryScaleFor(input, horizontal ? void 0 : xAxis), valueScale = valueScaleFor(input, numericAxis, grid, rowGuides);
  if (xAxis?.type === "number") {
    if (!horizontal)
      throw TypeError("Numeric BarXAxis requires horizontal orientation");
    valueScale = {
      ...valueScale,
      axis: {
        line: !1,
        ticks: {
          count: 5,
          size: 0,
          format: (value) => xAxis.formatValue?.(Number(value)) ?? String(value)
        },
        tickLabels: { fontSize: 12, opacity: 1, thin: !1 }
      }
    };
  }
  let valueScales = {};
  if (!horizontal)
    for (let [id, domain] of Object.entries(input.domains)) {
      if (id === "left")
        continue;
      let axis = input.numericAxes.find((item) => barAxisId(item.yAxisId) === id);
      valueScales[`y:${id}`] = {
        ...valueScaleFor({ ...input, domain }, axis, void 0, void 0),
        channel: "y"
      };
    }
  return { categoryScale, valueScale, valueScales, rowGuides, tickValues };
}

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

// effect-ui/chart-core/bar/definition.ts
import { defineChart } from "@tanstack/charts";

// effect-ui/chart-core/bar/plot.ts
import { scaleBand as scaleBand2, scaleLinear as scaleLinear5 } from "d3-scale";
import { Predicate } from "effect";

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

// effect-ui/chart-core/bar/plot.ts
function barPlot(categories, domain, innerWidth, innerHeight, props) {
  let horizontal = props.orientation === "horizontal", categoryBand = scaleBand2().domain(categories).range([0, horizontal ? innerHeight : innerWidth]).padding(props.barGap ?? 0.2);
  return {
    categoryBand,
    bandWidth: props.barWidth ?? categoryBand.bandwidth(),
    valueScale: scaleLinear5().domain([...domain]).range(horizontal ? [0, innerWidth] : [innerHeight, 0])
  };
}
var barValueScales = (domains, innerWidth, innerHeight, horizontal) => Object.fromEntries(Object.entries(domains).map(([id, domain]) => [
  id,
  scaleLinear5().domain([...domain]).range(horizontal ? [0, innerWidth] : [innerHeight, 0])
]));

// effect-ui/chart-core/cartesian/y-axis-control.ts
import { scaleLinear as scaleLinear6 } from "d3-scale";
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
        let ticks = scaleLinear6().domain(domain).ticks(axis.numTicks === void 0 || !Number.isFinite(axis.numTicks) ? 5 : axis.numTicks), low = Math.min(domain[0] ?? 0, domain.at(-1) ?? 100), high = Math.max(domain[0] ?? 0, domain.at(-1) ?? 100), side = axis.orientation ?? (canonicalId === DEFAULT_Y_AXIS_ID ? "left" : "right"), map = scale.map;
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
import { DateTime as DateTime4, Predicate as Predicate2 } from "effect";
import { createMark as createMark6, lineY, rect } from "@tanstack/charts";
import { text } from "@tanstack/charts/text";
import { decorative as decorative4 } from "@tanstack/charts/mark/decorative";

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
import { absurd as absurd2 } from "effect";

// effect-ui/chart-core/kit/classes.ts
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
var cn = (...inputs) => twMerge(clsx(inputs));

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
var referencePatternId = (index) => `refarea-pattern-${index}`, usesPattern = (props) => props.pattern !== void 0 && props.pattern !== "none", contextAxis = (value) => Predicate2.isNumber(value) && !Number.isFinite(value) ? "left" : String(value ?? "left");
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
  return decorative4(createMark6(() => ({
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
    decorative4(rect([props], {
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
      return decorative4(lineY([x1, x2], dash === void 0 ? options : { ...options, strokeDasharray: dash }));
    })
  ], label = props.label === void 0 ? [] : [
    decorative4(text([props.label], {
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
      mid: DateTime4.toDateUtc(DateTime4.makeUnsafe((x1.getTime() + x2.getTime()) / 2)),
      size: props.markerSize ?? 6,
      fill: props.markerColor ?? "var(--chart-1)",
      yScaleId: axis.yScale,
      top,
      bottom
    })
  ];
}

// effect-ui/chart-core/bar/definition.ts
import { Option as Option4 } from "effect";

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

// effect-ui/chart-core/bar/overlay.ts
import { Predicate as Predicate3 } from "effect";

// effect-ui/chart-core/cartesian/date-pill.ts
var pillLayout = function(labels, measurePill) {
  if (labels.length === 0 || labels.length > 60)
    return null;
  let month = 0, day = 0, months = [], monthOf = [], days = [];
  for (let label of labels) {
    let [m = "", d = ""] = label.split(" "), mw = measurePill(m), dw = measurePill(d);
    if (mw === null || dw === null)
      return null;
    if (month = Math.max(month, mw), day = Math.max(day, dw), months.length === 0 || months.at(-1) !== m)
      months.push(m);
    monthOf.push(months.length - 1), days.push(d);
  }
  return {
    width: Math.round((32 + month + 4 + day) * 10) / 10,
    month: round2(-2 - day / 2),
    day: round2(2 + month / 2),
    months,
    monthOf,
    days
  };
}, PILL_LIVE_X = "--bkm-pill-x", round2 = (v) => Math.round(v * 100) / 100;

// effect-ui/chart-core/bar/overlay.ts
var barOverlay = function(props, datums, categories, series, domain, tip) {
  let springConfig = tip.springConfig ?? useChartConfig(props.environment).tooltipSpring, crosshair = tip.showCrosshair === !1 ? null : {
    color: "var(--chart-crosshair)",
    dash: void 0,
    width: 1,
    fadeEdges: tip.indicatorFadeEdges ?? "both",
    fadeLength: tip.indicatorFadeLength ?? 10
  };
  if (props.orientation === "horizontal") {
    let ends = barEndValues(datums, props.stacked === !0);
    return {
      springConfig,
      crosshair,
      dots: [],
      indexOf: (index) => index,
      pill: null,
      xOf: (index, plot) => ((ends.get(categories[index] ?? "") ?? Number.NaN) - domain[0]) / (domain[1] - domain[0] || 1) * plot.innerWidth
    };
  }
  let squares = new Map(series.flatMap((item) => item.squares === void 0 ? [] : [
    [
      item.key,
      {
        gap: item.squares.squareGap ?? 3,
        fit: item.squares.squareFit ?? !1,
        groupGap: item.squares.groupGap ?? 4
      }
    ]
  ])), bandFor = memoBand(categories, props.barGap ?? 0.2, props.barWidth);
  return {
    springConfig,
    crosshair,
    dots: verticalDots({ props, datums, categories, series, tip, squares }),
    indexOf: (index) => index,
    pill: { labels: categories, layout: pillLayout(categories, () => null) },
    xOf: (index, plot) => bandFor(plot.innerWidth).centre(categories[index] ?? "")
  };
};
function verticalDots(input) {
  let { props, datums, categories, series, tip, squares } = input;
  if (tip.showDots === !1)
    return [];
  let options = {
    datums,
    categories,
    series,
    barGap: props.barGap ?? 0.2,
    ...props.barWidth === void 0 ? {} : { barWidth: props.barWidth },
    groupGap: 4,
    stacked: props.stacked === !0,
    stackGap: props.stackGap ?? 0,
    squares
  };
  if (props.squareSnap !== void 0)
    options = { ...options, squareSnap: props.squareSnap };
  if (tip.dotVariant === "ring") {
    let ring = {
      fraction: tip.dotRadiusFraction ?? 0.25,
      scale: tip.dotScale ?? 1,
      size: tip.dotSize ?? 5,
      slotGap: props.squareSnap?.groupGap ?? [...squares.values()].at(0)?.groupGap ?? (series.length > 1 ? 4 : 0),
      strokeWidth: tip.dotStrokeWidth ?? 2
    };
    if (Predicate3.isString(tip.dotColor))
      ring = { ...ring, color: tip.dotColor };
    options = { ...options, ring };
  }
  return barOverlayDots(options);
}

// effect-ui/chart-core/bar/focus.ts
var barFocusStrategy = function(input) {
  let { categories, horizontal } = input, categoryOf = (point) => String(horizontal ? point.yValue : point.xValue), crossOf = (point) => horizontal ? point.x : point.y, along = (point) => horizontal ? point.y : point.x, byAlong = (a, b) => along(a) - along(b) || crossOf(a) - crossOf(b), cachedPoints = null, columns = /* @__PURE__ */ new Map, columnsFor = (points) => {
    if (points === cachedPoints)
      return columns;
    let candidates = /* @__PURE__ */ new Map;
    for (let point of points) {
      let category = categoryOf(point), list = candidates.get(category);
      if (list === void 0)
        candidates.set(category, [point]);
      else
        list.push(point);
    }
    columns = /* @__PURE__ */ new Map;
    for (let [category, list] of candidates) {
      let primary = list[0];
      if (primary === void 0)
        continue;
      let firstOfGroup = /* @__PURE__ */ new Map;
      for (let candidate of list) {
        if (byAlong(candidate, primary) < 0)
          primary = candidate;
        let key = String(candidate.group);
        if (!firstOfGroup.has(key))
          firstOfGroup.set(key, candidate);
      }
      let sorted = [...firstOfGroup.values()].toSorted(byAlong);
      columns.set(category, {
        sorted,
        resolved: [primary, ...sorted.filter((p) => String(p.group) !== String(primary.group))]
      });
    }
    return cachedPoints = points, columns;
  }, group = (points, point) => {
    let column = columnsFor(points).get(categoryOf(point));
    if (column === void 0)
      return [point];
    let own = String(point.group);
    return [point, ...column.sorted.filter((p) => String(p.group) !== own)];
  };
  return {
    resolve(points, { x, y }) {
      let plot = input.plot(), count = categories.length;
      if (count === 0 || plot.width <= 0 || plot.height <= 0)
        return [];
      let px = x - plot.left, py = y - plot.top;
      if (px < 0 || py < 0 || px > plot.width || py > plot.height)
        return [];
      let extent = horizontal ? plot.height : plot.width, pos = horizontal ? py : px, index = Math.max(0, Math.min(count - 1, Math.floor(pos / (extent / count))));
      return columnsFor(points).get(categories[index] ?? "")?.resolved ?? [];
    },
    group: (points, { point }) => group(points, point),
    navigation(points) {
      let seen = /* @__PURE__ */ new Map;
      for (let p of points.toSorted((a, b) => along(a) - along(b) || crossOf(a) - crossOf(b))) {
        let key = categoryOf(p);
        if (!seen.has(key))
          seen.set(key, p);
      }
      return [...seen.values()];
    }
  };
};

// effect-ui/chart-core/bar/definition.ts
var buildBarDefinition = function(data, options) {
  let { props: sourceProps, state } = options, props = { ...sourceProps, children: flattenBarLayers(sourceProps.children) }, tooltip = mergeTooltipCarriers(props.children.filter((child) => child.kind === "tooltip" || child.kind === "tooltipDot" || child.kind === "tooltipIndicator")), series = resolveBarSeries(props.children), bars = series.filter((item) => item.kind === "bar"), horizontal = props.orientation === "horizontal", stacked = props.stacked === !0, loading = state.configuration.status === "loading", categories = data.map((row) => String(row[props.xDataKey ?? "name"])), datums = buildBarData(data, props.xDataKey ?? "name", series, props.missingValues), domains = configuredBarDomains(datums, categories, series, props), domain = domains.left ?? [0, 100], margin = { top: 40, right: 40, bottom: 40, left: 40, ...props.margin }, xAxis = props.children.find((child) => child.kind === "barXAxis")?.props, yAxis = props.children.find((child) => child.kind === "barYAxis")?.props, numericAxes = props.children.filter((child) => child.kind === "yAxis").map((child) => child.props), fixedDepthAxes = new Set(Object.keys(fixedYDomains(numericAxes))), numericAxis = numericAxes.find((axis) => barAxisId(axis.yAxisId) === "left"), grid = props.children.find((child) => child.kind === "grid")?.props, seed = (!horizontal && !stacked && props.children.some((child) => child.kind === "barDepthProvider" || child.kind === "barDepthBack") || series.some((item) => item.kind === "squares") || props.children.some((child) => child.kind === "barColumnTrack")) && !state.phaseClockReady, duration = state.configuration.animationDuration, clock = options.clock ?? (() => 0), plot = { left: margin.left, top: margin.top, width: 0, height: 0 }, chart = ({
    width,
    height
  }) => {
    let guideResources = { nodes: [], css: [] }, innerWidth = width - margin.left - margin.right, innerHeight = height - margin.top - margin.bottom;
    plot = { left: margin.left, top: margin.top, width: innerWidth, height: innerHeight };
    let {
      categoryBand,
      bandWidth,
      valueScale: primaryScale
    } = barPlot(categories, domain, innerWidth, innerHeight, props), depthScales = barValueScales(domains, innerWidth, innerHeight, horizontal), common = {
      bandWidth,
      depthFrame: {
        bandWidth,
        bandStep: categoryBand.step(),
        categoryStart: (category) => (categoryBand(category) ?? Number.NaN) + margin.left,
        valueY: (value, key) => {
          let axis = series.find((item) => item.key === key)?.yAxisId ?? "left";
          return (fixedDepthAxes.has(axis) ? depthScales[axis] ?? primaryScale : primaryScale)(value) + margin.top;
        },
        innerWidth,
        plotLeft: margin.left
      },
      revealed: state.revealReady && state.configuration.status === "ready",
      datums,
      series,
      categories,
      children: props.children,
      animationDuration: duration,
      faded: bars[0]?.bar?.fadedOpacity ?? 0.3,
      uid: options.id,
      stacked,
      seed,
      clock: { at: Option4.getOrNull(state.phaseClockAt), now: clock }
    }, { marks, hover, gradients, pulseClips, depthTargets } = buildBarDecorations({
      common,
      bars,
      horizontal,
      loading,
      innerHeight
    }), { categoryScale, valueScale, valueScales, rowGuides, tickValues } = buildBarScales({
      xAxis,
      yAxis,
      numericAxis,
      numericAxes,
      domains,
      grid,
      horizontal,
      categories,
      categoryBand,
      bandWidth,
      domain,
      innerHeight
    }), categoryStarts = categories.map((category) => categoryBand(category) ?? Number.NaN), labelXs = categoryStarts.map((start) => start + bandWidth / 2 + margin.left), ends = horizontal ? barEndValues(datums, stacked) : void 0, focusXs = horizontal ? categories.map((category) => Math.max(0, primaryScale(ends?.get(category) ?? 0)) + margin.left) : labelXs;
    function publish(frontCss) {
      options.onBuilt?.({
        frontCss,
        guideResources,
        categoryStarts,
        labelXs,
        focusXs,
        pulseClips,
        depthTargets,
        overlay: tooltip === void 0 || loading ? null : barOverlay(props, datums, categories, series, domain, tooltip),
        hover,
        tickPositions: categories.map((category, index) => tickValues === void 0 ? index : tickValues.indexOf(category)),
        data,
        datums,
        categories,
        margin,
        width,
        height,
        valueDomain: domain,
        valueDomains: domains,
        bandWidth,
        gridAttrs: gridHostAttrs(grid)
      });
    }
    let { nativeBars } = nativeBarMarks({
      id: options.id,
      onProjected: (css) => {
        publish(css);
      },
      bars,
      series,
      datums,
      categoryBand,
      bandWidth,
      stacked,
      horizontal,
      loading
    });
    if (nativeBars.length === 0)
      publish("");
    let guideContext = {
      id: options.id,
      data,
      x: (row) => toDate(row[props.xDataKey ?? "date"]),
      xDomain: [toDate(0), toDate(1)],
      yDomains: new Map(Object.entries(domains)),
      left: margin.left,
      top: margin.top,
      width: innerWidth,
      height: innerHeight,
      gradients,
      resources: guideResources,
      categories: {
        horizontal,
        center: (index) => (categoryBand(categories[Math.round(index)] ?? "") ?? 0) + bandWidth / 2,
        start: (index) => (categoryBand(categories[index] ?? "") ?? 0) - Math.max(0, categoryBand.step() - bandWidth) / 2,
        step: categoryBand.step()
      }
    }, guideLayers = props.children.filter((child) => child.kind === "weekends" || child.kind === "deadline" || child.kind === "trendLine"), underGuides = guideMarks(guideLayers, guideContext, "under"), overGuides = guideMarks(guideLayers, guideContext, "over");
    return {
      marks: [...rowGuides?.marks ?? [], ...underGuides, ...nativeBars, ...marks, ...overGuides],
      margin,
      gradients: [
        ...gradients,
        ...userGradients(props.children.filter((child) => child.kind === "gradient"))
      ],
      theme: {
        foreground: "var(--chart-foreground)",
        muted: "var(--chart-label)",
        grid: "var(--chart-grid)",
        background: "transparent",
        palette: []
      },
      scales: horizontal ? { x: valueScale, y: categoryScale } : { x: categoryScale, y: valueScale, ...valueScales }
    };
  }, chartOptions = {
    controls: [
      sourceYAxisControl({
        id: options.id,
        axes: numericAxes,
        referenceAreas: referenceAreaConfigs(props.children.filter((child) => child.kind === "referenceArea")),
        ...horizontal ? { horizontalBarDomains: domains } : {}
      })
    ],
    focus: barFocusStrategy({
      categories,
      horizontal,
      plot: () => plot
    }),
    tooltip: tooltip === void 0 || loading || options.tooltipExtension === void 0 ? !1 : {
      use: options.tooltipExtension,
      anchor: { x: "value", y: "plot-top" },
      offset: 16,
      sticky: !1,
      motion: tooltipBoxMotion(tooltip, useChartConfig(props.environment).tooltipSpring)
    },
    focusRing: !1,
    maxFocusDistance: Number.POSITIVE_INFINITY,
    motion: (context) => loading || context.phase === "update" || state.updateStep !== "none" && ["axis", "axis-label", "grid", "tick", "tick-label"].includes(context.role) ? !1 : void 0
  };
  return defineChart({ chart }, chartOptions);
};

// effect-ui/chart-core/cartesian/guide-motion-resource.ts
function guideMotionResource(element) {
  let entries = /* @__PURE__ */ new Map;
  return {
    update(state, bar = !1) {
      let reduced = element.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches === !0, phase = timeSeriesChartPhase(state);
      for (let node of element.querySelectorAll(".bklit-guide")) {
        let trend = node.classList.contains("bklit-guide-trendLine"), band = node.classList.contains("bklit-guide-band"), enabled = !node.classList.contains("bklit-guide-static") && !reduced && state.configuration.animationDuration > 0, visible = ["revealing", "ready", "exitingReady"].includes(phase) && (!trend || !bar || state.revealReady || !enabled), entry = entries.get(node);
        if (entry === void 0)
          entry = { visible: !1, generation: state.generation }, entries.set(node, entry);
        if (entry.generation !== state.generation)
          entry.animation?.cancel(), entry.animation = void 0, entry.visible = !1, entry.generation = state.generation;
        if (!visible) {
          entry.animation?.cancel(), entry.animation = void 0, node.style.opacity = "0", entry.visible = !1;
          continue;
        }
        if (!entry.visible) {
          if (entry.animation?.cancel(), node.style.opacity = "1", enabled && !band)
            entry.animation = node.animate([{ opacity: 0 }, { opacity: 1 }], {
              duration: 420,
              easing: "ease-out",
              fill: "both"
            });
          entry.visible = !0;
        } else if (!enabled && entry.animation !== void 0)
          entry.animation.cancel(), entry.animation = void 0, node.style.opacity = "1";
      }
      for (let [node, entry] of entries)
        if (!node.isConnected)
          entry.animation?.cancel(), entries.delete(node);
    },
    destroy() {
      for (let entry of entries.values())
        entry.animation?.cancel();
      entries.clear();
    }
  };
}

// effect-ui/chart-core/cartesian/pill-font-measurement.ts
function pillFontMeasurement(element, limit = 256) {
  let document2 = element.ownerDocument, context = document2.createElement("canvas").getContext("2d"), font = () => `500 14px ${document2.defaultView?.getComputedStyle(document2.body).fontFamily ?? ""}`, dependencies = /* @__PURE__ */ new Map, capturedFont, unknown = !0, overflow = !1;
  return {
    begin: () => {
      capturedFont = context === null ? void 0 : font(), dependencies = /* @__PURE__ */ new Map, unknown = !0, overflow = !1;
    },
    commit: () => {
      unknown = context === null || overflow;
    },
    measure: (text) => {
      if (context === null)
        return null;
      context.font = capturedFont ??= font();
      let { width } = context.measureText(text);
      if (dependencies.size < limit || dependencies.has(text))
        dependencies.set(text, { font: context.font, width });
      else
        overflow = !0;
      return width;
    },
    changed: () => {
      if (context === null || unknown)
        return !0;
      context.font = font();
      for (let [text, previous] of dependencies)
        if (context.font !== previous.font || context.measureText(text).width !== previous.width)
          return !0;
      return !1;
    }
  };
}

// effect-ui/chart-core/cartesian/css-scope.ts
var cartesianCssScope = function(id) {
  let className = "bkm-scope-";
  for (let index = 0;index < id.length; index += 1)
    className += id.charCodeAt(index).toString(16).padStart(4, "0");
  return { className, selector: `.${className}` };
}, mountCartesianCssScope = function(element, id) {
  let { className } = cartesianCssScope(id), preexisting = element.classList.contains(className);
  element.classList.add(className);
  let released = !1;
  return () => {
    if (released)
      return;
    if (released = !0, !preexisting)
      element.classList.remove(className);
  };
};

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

// effect-ui/chart-core/bar/category-x-axis-runtime.ts
var rowClasses = "absolute left-[var(--bkm-category-x)] bottom-[12px] w-0 flex justify-center", labelClasses = "whitespace-nowrap text-[color:var(--chart-label)] text-[length:var(--text-xs,.75rem)] [line-height:var(--tw-leading,var(--text-xs--line-height,calc(1_/_.75)))]", rootClasses = "pointer-events-none absolute inset-0", visualProps = (opacity) => ({
  initial: { opacity: 1 },
  animate: { opacity },
  transition: { duration: 0.4, ease: "easeInOut" }
});
function labelsFor(snapshot, axis, focused) {
  if (axis === void 0 || axis.type === "number" || !snapshot.bandWidth)
    return [];
  let count = snapshot.categories.length, spacing = Math.abs((snapshot.labelXs[1] ?? 0) - (snapshot.labelXs[0] ?? 0)), labelWidth = snapshot.categories.reduce((width, label) => Math.max(width, label.length * 7.2), 0), step = axis.showAllLabels === !0 ? 1 : Math.max(1, Math.ceil(count / (axis.maxLabels ?? 12)), spacing > 0 ? Math.ceil((labelWidth + 8) / spacing) : 1), crosshair = focused === null ? void 0 : snapshot.focusXs[focused], half = axis.tickerHalfWidth ?? 50;
  return snapshot.categories.flatMap((text, index) => {
    let x = snapshot.labelXs[index];
    if (index % step !== 0 || x === void 0)
      return [];
    let distance = crosshair === void 0 ? Number.POSITIVE_INFINITY : Math.abs(x - crosshair), opacity = distance < half ? 0 : distance < half + 20 ? (distance - half) / 20 : 1;
    return [{ text, x, opacity, key: `${text}-${x}` }];
  });
}
function mountBarCategoryXAxis(host) {
  let root = document.createElement("div");
  root.dataset.bkmBarCategoryXAxis = "", root.className = rootClasses;
  let nodes = /* @__PURE__ */ new Map, snapshot, axis, focused = null, render = () => {
    let labels = snapshot === void 0 ? [] : labelsFor(snapshot, axis, focused);
    if (labels.length > 0 && root.parentElement !== host)
      host.append(root);
    else if (labels.length === 0)
      root.remove();
    let wanted = new Set(labels.map((label) => label.key));
    for (let [key, node] of nodes)
      if (!wanted.has(key))
        node.motion.destroy(), node.row.remove(), nodes.delete(key);
    for (let label of labels) {
      let node = nodes.get(label.key);
      if (node === void 0) {
        let row = document.createElement("div"), span = document.createElement("span");
        row.className = rowClasses, row.style.setProperty("--bkm-category-x", `${label.x}px`), span.className = labelClasses, span.textContent = label.text, row.append(span), root.append(row), node = {
          row,
          motion: mountHtmlMotion(span, { opacity: 1 }, visualProps(label.opacity), "never")
        }, nodes.set(label.key, node);
      } else
        node.motion.update(visualProps(label.opacity));
    }
  };
  return {
    draw(next, options) {
      snapshot = next, axis = options.children.find((child) => child.kind === "barXAxis")?.props, render();
    },
    focus(next) {
      if (focused !== next)
        focused = next, render();
    },
    destroy() {
      for (let node of nodes.values())
        node.motion.destroy();
      nodes.clear(), root.remove(), snapshot = void 0, axis = void 0;
    }
  };
}

// effect-ui/chart-core/bar/pulse-clips-runtime.ts
var pulseClipCss = (uid, clips) => {
  let scope = cartesianCssScope(uid).selector;
  return clips.map((clip) => `${scope} .${clip.className}{--bkm-pulse-clip:url("#${cssAttr(clip.id)}")}`).join("");
};
function pulseClipResource(element) {
  let root, defs, disposed = !1, paths = /* @__PURE__ */ new Map, clear = () => {
    root?.remove(), root = void 0, defs = void 0, paths.clear();
  };
  return {
    draw(clips) {
      if (disposed)
        return;
      if (clips.length === 0) {
        clear();
        return;
      }
      if (root === void 0)
        root = document.createElementNS("http://www.w3.org/2000/svg", "svg"), root.setAttribute("width", "0"), root.setAttribute("height", "0"), root.setAttribute("aria-hidden", "true"), root.setAttribute("class", "absolute w-0 h-0 overflow-hidden"), defs = document.createElementNS("http://www.w3.org/2000/svg", "defs"), root.append(defs), element.append(root);
      let wanted = new Set(clips.map((clip) => clip.id));
      for (let [id, path] of paths)
        if (!wanted.has(id))
          path.parentElement?.remove(), paths.delete(id);
      for (let clip of clips) {
        let path = paths.get(clip.id);
        if (path === void 0) {
          let owner = document.createElementNS("http://www.w3.org/2000/svg", "clipPath");
          owner.id = clip.id, owner.setAttribute("clipPathUnits", "userSpaceOnUse"), path = document.createElementNS("http://www.w3.org/2000/svg", "path"), owner.append(path), defs?.append(owner), paths.set(clip.id, path);
        }
        path.setAttribute("d", clip.path);
      }
    },
    destroy() {
      disposed = !0, clear();
    }
  };
}

// effect-ui/chart-core/bar/category-y-axis.ts
var labelColor = "var(--chart-label, var(--color-zinc-500))", focusedColor = "var(--foreground)", visualProps2 = (active) => ({
  initial: { opacity: 0.7, color: labelColor },
  animate: { opacity: active ? 1 : 0.7, color: active ? focusedColor : labelColor },
  transition: { duration: 0.15 }
});
function mountBarCategoryYAxis(host) {
  let root = document.createElement("div");
  root.dataset.bkmBarCategoryYAxis = "", root.className = "absolute pointer-events-none top-0 bottom-0 left-0 w-[var(--bkm-category-y-width)]";
  let labels = /* @__PURE__ */ new Map, focused = null;
  return {
    draw(snapshot, props) {
      let configured = props.children.find((child) => child.kind === "barYAxis")?.props, axis = snapshot.bandWidth ? configured : void 0;
      if (axis && root.parentElement !== host)
        host.append(root);
      else if (!axis)
        root.remove();
      let wanted = /* @__PURE__ */ new Set;
      root.style.setProperty("--bkm-category-y-width", `${snapshot.margin.left}px`);
      let step = axis?.showAllLabels !== !1 || snapshot.categories.length <= (axis.maxLabels ?? 20) ? 1 : Math.ceil(snapshot.categories.length / (axis.maxLabels ?? 20));
      if (axis)
        for (let [index, text] of snapshot.categories.entries()) {
          if (index % step !== 0)
            continue;
          let y = (snapshot.categoryStarts[index] ?? 0) + snapshot.margin.top, key = `${text}-${y}`;
          wanted.add(key);
          let label = labels.get(key);
          if (!label) {
            let row = document.createElement("div"), span = document.createElement("span");
            span.textContent = text, row.className = "absolute right-0 flex items-center justify-end pr-[8px] text-right top-[var(--bkm-category-y)] h-[var(--bkm-category-height)]", span.className = "max-w-[70px] overflow-hidden text-ellipsis whitespace-nowrap text-[12px] leading-[16px]", row.append(span), root.append(row), label = {
              row,
              index,
              motion: mountHtmlMotion(span, { opacity: 0.7, color: labelColor }, visualProps2(index === focused), "never")
            }, labels.set(key, label);
          }
          label.index = index, label.row.style.setProperty("--bkm-category-y", `${y}px`), label.row.style.setProperty("--bkm-category-height", `${snapshot.bandWidth}px`);
        }
      for (let [key, label] of labels)
        if (!wanted.has(key))
          label.motion.destroy(), label.row.remove(), labels.delete(key);
    },
    focus: (next) => {
      if (focused === next)
        return;
      focused = next;
      for (let label of labels.values())
        label.motion.update(visualProps2(label.index === next));
    },
    destroy() {
      for (let label of labels.values())
        label.motion.destroy();
      labels.clear(), root.remove();
    }
  };
}

// effect-ui/chart-core/bar/entrance-resource.ts
import { animateSingleValue as animateSingleValue2, motionValue as motionValue2 } from "motion-dom-effect-ui-charts";

// effect-ui/chart-core/bar/fade-entrance.ts
import { animateVisualElement, SVGVisualElement } from "motion-dom-effect-ui-charts";
function mountBarFade(node, transition) {
  let previous = { opacity: node.getAttribute("opacity"), filter: node.getAttribute("filter") }, visual = new SVGVisualElement({
    visualState: {
      latestValues: { opacity: 0, filter: "blur(2px)" },
      renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {}, attrs: {} }
    },
    props: {},
    presenceContext: null,
    reducedMotionConfig: "never"
  });
  visual.mount(node);
  let opacity = visual.getValue("opacity", 0), filter = visual.getValue("filter", "blur(2px)");
  return visual.render(), animateVisualElement(visual, { opacity: 1, filter: "blur(0px)", transition }), {
    draw: () => {
      visual.render();
    },
    destroy: () => {
      opacity.stop(), filter.stop(), visual.unmount(), opacity.destroy(), filter.destroy();
      for (let [name, value] of Object.entries(previous))
        if (value === null)
          node.removeAttribute(name);
        else
          node.setAttribute(name, value);
    }
  };
}

// effect-ui/chart-core/bar/depth-motion.ts
import { animateSingleValue, motionValue } from "motion-dom-effect-ui-charts";

// effect-ui/chart-core/kit/motion/transition-options.ts
import { Predicate as Predicate4 } from "effect";

// effect-ui/chart-core/kit/motion/phase.ts
var DEFAULT_ANIMATION_DURATION_MS = 1100, DEFAULT_ANIMATION_EASING = `cubic-bezier(${REVEAL_BEZIER.join(", ")})`, DEFAULT_CHART_ENTER_TRANSITION = {
  duration: DEFAULT_ANIMATION_DURATION_MS / 1000,
  ease: REVEAL_BEZIER,
  type: "tween"
};

// effect-ui/chart-core/kit/motion/transition-options.ts
var isGenerator = (value) => Predicate4.isFunction(value), singleEase = (value) => {
  if (Predicate4.isFunction(value))
    return value;
  if (Predicate4.isString(value))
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
  if (value.length === 4 && Predicate4.isNumber(a) && Predicate4.isNumber(b) && Predicate4.isNumber(c) && Predicate4.isNumber(d))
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
    options.ease = !Predicate4.isString(ease) && !Predicate4.isFunction(ease) && ease.some((value) => !Predicate4.isNumber(value)) ? ease.map((value) => {
      if (Predicate4.isNumber(value))
        throw TypeError("Mixed Motion easing list");
      return singleEase(value);
    }) : singleEase(ease);
  return options;
};

// effect-ui/chart-core/bar/depth-motion.ts
var ns = "http://www.w3.org/2000/svg";
function acquireDepthMotion(element, definitions, initial, options) {
  let side = element.querySelector(`.${initial.className}-side`), lid = element.querySelector(`.${initial.className}-lid`), glass = element.querySelector(`.${initial.className}-glass`);
  if (initial.kind === "back" ? side === null || lid === null : glass === null)
    return;
  let clip = initial.kind === "back" ? document.createElementNS(ns, "clipPath") : void 0, rect = clip === void 0 ? void 0 : document.createElementNS(ns, "rect");
  if (clip !== void 0 && rect !== void 0)
    clip.id = initial.clipId, clip.setAttribute("clipPathUnits", "userSpaceOnUse"), clip.append(rect), definitions.append(clip);
  let previousClip = side?.style.clipPath ?? "";
  if (side !== null)
    side.style.clipPath = `url("#${cssAttr(initial.clipId)}")`;
  let target = initial, loaded = options.loaded, top = (value) => value.entry.topY - (value.kind === "back" ? value.entry.perspectiveRise : 0), size = (value) => value.entry.barHeight + (value.kind === "back" ? value.entry.perspectiveRise : 0), y = motionValue(loaded ? top(initial) : initial.entry.baselineY), height = motionValue(loaded ? size(initial) : 0), lift = motionValue(loaded || initial.entry.isNegative ? 0 : initial.entry.barHeight), opacity = motionValue(!loaded && initial.entry.isNegative ? 0 : 1), paintY = (value) => (rect ?? glass)?.setAttribute("y", String(value)), paintHeight = (value) => (rect ?? glass)?.setAttribute("height", String(value)), paintLift = (value) => lid?.setAttribute("transform", `translate(0 ${value})`), paintOpacity = (value) => lid?.setAttribute("opacity", String(value)), releases = [
    y.on("change", paintY),
    height.on("change", paintHeight),
    lift.on("change", paintLift),
    opacity.on("change", paintOpacity)
  ], timing = (next) => next.loaded ? mountProgressOptions({ duration: 0.3, ease: "easeOut" }) : { ...mountProgressOptions(next.transition), delay: next.delay }, draw = () => {
    if (side !== null)
      side.style.clipPath = `url("#${cssAttr(target.clipId)}")`;
    if (rect !== void 0)
      rect.setAttribute("x", String(target.entry.bandX - target.entry.depth - 1)), rect.setAttribute("width", String(target.entry.bandWidth + 2 * target.entry.depth + 2));
    paintY(y.get()), paintHeight(height.get()), paintLift(lift.get()), paintOpacity(opacity.get());
  }, animateGeometry = (next) => {
    animateSingleValue(y, top(target), timing(next)), animateSingleValue(height, size(target), timing(next));
  };
  if (draw(), !loaded) {
    if (animateGeometry(options), initial.kind === "back") {
      if (animateSingleValue(lift, 0, timing(options)), initial.entry.isNegative)
        animateSingleValue(opacity, 1, timing(options));
    }
  }
  return {
    current() {
      return initial.kind === "back" ? side === element.querySelector(`.${initial.className}-side`) && lid === element.querySelector(`.${initial.className}-lid`) : glass === element.querySelector(`.${initial.className}-glass`);
    },
    update(next, nextOptions) {
      let changed = top(next) !== top(target) || size(next) !== size(target);
      if (target = next, !loaded && nextOptions.loaded)
        y.jump(top(next)), height.jump(size(next)), lift.jump(0), opacity.jump(1);
      else if (changed)
        animateGeometry(nextOptions);
      loaded = nextOptions.loaded, draw();
    },
    destroy() {
      for (let value of [y, height, lift, opacity])
        value.stop();
      for (let release of releases)
        release();
      for (let value of [y, height, lift, opacity])
        value.destroy();
      if (clip?.remove(), side !== null)
        side.style.clipPath = previousClip;
      glass?.setAttribute("y", String(target.entry.topY)), glass?.setAttribute("height", String(target.entry.barHeight)), lid?.setAttribute("transform", "translate(0 0)"), lid?.setAttribute("opacity", "1");
    }
  };
}

// effect-ui/chart-core/bar/entrance-resource.ts
var rectangles = (nodes) => nodes.flatMap((node) => {
  if (node.kind === "group")
    return rectangles(node.children);
  if (node.kind === "rect" && node.key.startsWith("bars:"))
    return [node];
  return [];
}), entering = (current) => !current.revealReady && current.configuration.status === "ready";
function barEntranceResource(element, props) {
  let host, state, snapshot, pending = !1, disposed = !1, entries = /* @__PURE__ */ new Map, currentRules = barFrontCurrentRules(element), frontGeneration = -1, depthEntries = /* @__PURE__ */ new Map, depthSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), depthDefs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  depthSvg.setAttribute("width", "0"), depthSvg.setAttribute("height", "0"), depthSvg.setAttribute("aria-hidden", "true"), depthSvg.dataset.bkmDepthDefinitions = "", depthSvg.setAttribute("class", "absolute w-0 h-0"), depthSvg.append(depthDefs);
  let depthGeneration = -1, refreshDepth = (current, drawing) => {
    if (depthGeneration !== current.generation) {
      for (let entry of depthEntries.values())
        entry.destroy();
      depthEntries.clear(), depthGeneration = current.generation;
    }
    let active = /* @__PURE__ */ new Set;
    if (current.configuration.status === "ready") {
      let total = current.configuration.animationDuration || 1100, stagger = drawing.data.length > 1 ? total * 0.4 / 1000 / drawing.data.length : 0;
      for (let target of drawing.depthTargets) {
        let options = {
          loaded: current.revealReady,
          delay: target.entry.index * stagger,
          transition: props().enterTransition
        };
        active.add(target.key);
        let entry = depthEntries.get(target.key);
        if (entry !== void 0 && !entry.current())
          entry.destroy(), depthEntries.delete(target.key), entry = void 0;
        if (entry === void 0) {
          if (entry = acquireDepthMotion(element, depthDefs, target, options), entry !== void 0)
            depthEntries.set(target.key, entry);
        } else
          entry.update(target, options);
      }
    }
    for (let [key, entry] of depthEntries)
      if (!active.has(key))
        entry.destroy(), depthEntries.delete(key);
    if (depthDefs.childElementCount > 0)
      element.append(depthSvg);
    else
      depthSvg.remove();
  };
  function acquire(node, geometry, bar, datum, className) {
    let horizontal = props().orientation === "horizontal", fade = bar.animationType === "fade", current = fade ? void 0 : currentRules.acquire(className), baseline = (snapshot?.height ?? 0) - (snapshot?.margin.bottom ?? 0), { index, category } = datum, x = motionValue2(horizontal && !fade ? snapshot?.margin.left ?? 0 : geometry.x), width = motionValue2(horizontal && !fade ? 0 : geometry.width), height = motionValue2(!horizontal && !fade ? 0 : geometry.height), y = motionValue2(!horizontal && !fade ? baseline : geometry.y), subscriptions = [
      x.on("change", (value) => {
        current?.set("x", value);
      }),
      width.on("change", (value) => {
        current?.set("width", value);
      }),
      height.on("change", (value) => {
        current?.set("height", value);
      }),
      y.on("change", (value) => {
        current?.set("y", value);
      })
    ], fadeOwner, draw = () => {
      current?.set("x", x.get()), current?.set("width", width.get()), current?.set("height", height.get()), current?.set("y", y.get()), fadeOwner?.draw();
    }, target = geometry, currentBar = bar, currentIndex = index, geometryValues = { x, width, height, y }, axes = ["x", "width", "height", "y"], timing = () => {
      let configuredDuration = props().animationDuration ?? 1100, total = configuredDuration === 0 ? 1100 : configuredDuration, count = snapshot?.data.length ?? 0, stagger = currentBar.staggerDelay ?? (count > 1 ? total * 0.4 / 1000 / count : 0);
      return { ...mountProgressOptions(props().enterTransition), delay: currentIndex * stagger };
    }, animate = (changed) => {
      if (fade)
        return;
      for (let axis of changed)
        if (axis !== "x" || !horizontal)
          animateSingleValue2(geometryValues[axis], target[axis], timing());
    };
    if (fade)
      fadeOwner = mountBarFade(node, timing());
    return draw(), animate(axes.filter((axis) => geometryValues[axis].get() !== target[axis])), {
      horizontal,
      fade,
      category,
      index,
      update(next, nextBar, nextIndex) {
        let changed = axes.filter((axis) => next[axis] !== target[axis]);
        if (currentBar = nextBar, currentIndex = nextIndex, target = next, fade)
          x.jump(next.x), width.jump(next.width), height.jump(next.height), y.jump(next.y);
        animate(changed), draw();
      },
      destroy() {
        x.stop(), width.stop(), height.stop(), y.stop(), fadeOwner?.destroy();
        for (let release of subscriptions)
          release();
        x.destroy(), width.destroy(), height.destroy(), y.destroy(), current?.destroy();
      }
    };
  }
  let matchesActor = (entry, bar, datum) => entry.fade === (bar.animationType === "fade") && entry.horizontal === (props().orientation === "horizontal") && entry.category === datum.category && entry.index === datum.index, refresh = () => {
    if (disposed || host === void 0 || snapshot === void 0 || state === void 0)
      return;
    if (refreshDepth(state, snapshot), frontGeneration !== state.generation) {
      for (let entry of entries.values())
        entry.destroy();
      entries.clear(), frontGeneration = state.generation;
    }
    let active = /* @__PURE__ */ new Set;
    if (entering(state)) {
      let series = resolveBarSeries(props().children);
      for (let geometry of rectangles(host.getScene().nodes)) {
        let datum = snapshot.datums.find((row) => geometry.key.endsWith(`:${row.index}:${row.series}`)), bar = series.find((item) => item.key === datum?.series)?.bar;
        if (datum === void 0 || bar === void 0 || bar.animate === !1)
          continue;
        let node = element.querySelector(`rect${keyIs(keyAttr(geometry.key))}`);
        if (node === null)
          continue;
        if (geometry.className === void 0)
          throw Error("Bar front precision requires its authored class");
        active.add(node);
        let previous = entries.get(node);
        if (previous !== void 0 && !matchesActor(previous, bar, datum))
          previous.destroy(), entries.delete(node), previous = void 0;
        if (previous === void 0)
          entries.set(node, acquire(node, geometry, bar, datum, geometry.className));
        else
          previous.update(geometry, bar, datum.index);
      }
    }
    for (let [node, entry] of entries)
      if (!active.has(node))
        entry.destroy(), entries.delete(node);
  }, schedule = () => {
    if (pending)
      return;
    pending = !0, queueMicrotask(() => {
      pending = !1, refresh();
    });
  };
  return {
    attach(next) {
      host = next, schedule();
    },
    draw(next) {
      snapshot = next, schedule();
    },
    update(next) {
      state = next, schedule();
    },
    destroy() {
      disposed = !0;
      for (let entry of entries.values())
        entry.destroy();
      entries.clear(), currentRules.destroy();
      for (let entry of depthEntries.values())
        entry.destroy();
      depthEntries.clear(), depthSvg.remove();
    }
  };
}

// effect-ui/chart-core/bar/resource.ts
import { Predicate as Predicate9 } from "effect";

// effect-ui/chart-core/bar/view-context.ts
import { DateTime as DateTime5, Predicate as Predicate6, Schema as Schema5 } from "effect";
import { scaleUtc as scaleUtc2 } from "d3-scale";

// effect-ui/chart-core/cartesian/context-bridge.ts
import { scaleLinear as scaleLinear7, scaleUtc } from "d3-scale";

// effect-ui/chart-core/cartesian/chart-context.ts
import { Predicate as Predicate5 } from "effect";

// effect-ui/chart-core/bar/view-context.ts
var barViewport = function(snapshot) {
  return {
    width: snapshot.width,
    height: snapshot.height,
    margin: snapshot.margin,
    xDomain: [0, Math.max(1, snapshot.data.length - 1)]
  };
}, shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }), isBarValue2 = Schema5.is(Schema5.Number);

// effect-ui/chart-core/cartesian/hover-overlay.ts
import { Predicate as Predicate8 } from "effect";

// effect-ui/chart-core/cartesian/glide.ts
class Ticker {
  active = /* @__PURE__ */ new Set;
  frame = 0;
  start(glide) {
    if (this.active.add(glide), this.frame === 0)
      this.frame = requestAnimationFrame(this.tick);
  }
  stop(glide) {
    this.active.delete(glide);
  }
  clear() {
    this.active.clear(), cancelAnimationFrame(this.frame), this.frame = 0;
  }
  tick = (now) => {
    this.frame = 0;
    for (let glide of this.active)
      if (glide.step(now))
        this.active.delete(glide);
    if (this.active.size > 0)
      this.frame = requestAnimationFrame(this.tick);
  };
}

class Glide {
  onMove = null;
  axes;
  sinks = [];
  clock;
  spring;
  ticker;
  constructor(el, spring, count, css, ticker, clock) {
    this.clock = clock, this.spring = spring, this.ticker = ticker, this.axes = Array.from({ length: count }, () => ({ t0: 0, target: 0, v0: 0, x0: 0 })), this.sinks.push({ css, el, last: "" });
  }
  write(values) {
    for (let sink of this.sinks) {
      let next = sink.css(values);
      if (next !== sink.last)
        sink.last = next, sink.el.style.transform = next;
    }
    this.onMove?.(values);
  }
  jump(values) {
    this.ticker.stop(this), this.axes.forEach((axis, i) => {
      axis.target = values[i] ?? 0, axis.x0 = 0, axis.v0 = 0;
    }), this.write(values);
  }
  glide(values) {
    let now = this.clock(), motion = springOf(this.spring, REST_PX);
    this.axes.forEach((axis, i) => {
      let live = motion.sample(now - axis.t0, { from: axis.x0, to: 0, velocity: axis.v0 }), target = values[i] ?? 0;
      axis.x0 = axis.target + live.value - target, axis.v0 = live.velocity, axis.target = target, axis.t0 = now;
    }), this.ticker.start(this);
  }
  step(now) {
    let motion = springOf(this.spring, REST_PX), rest = !0, at = this.axes.map((axis) => {
      let s = motion.sample(Math.max(0, now - axis.t0), {
        from: axis.x0,
        to: 0,
        velocity: axis.v0
      });
      return rest &&= s.done, axis.target + (s.done ? 0 : s.value);
    });
    return this.write(rest ? this.axes.map((axis) => axis.target) : at), rest;
  }
}

// effect-ui/chart-core/cartesian/hover-follow.ts
import { attachFollow, cancelFrame, frame, motionValue as motionValue3 } from "motion-dom-effect-ui-charts";

class SourceFollow {
  onMove = null;
  #values;
  #detach;
  #unsubscribe;
  #element;
  #css;
  #property;
  #last = "";
  #disposed = !1;
  constructor(element, spring, count, css, property) {
    this.#element = element, this.#css = css, this.#property = property, this.#values = Array.from({ length: count }, () => motionValue3(0)), this.#detach = this.#values.map((value) => attachFollow(value, 0, spring)), this.#unsubscribe = this.#values.map((value) => value.on("change", this.#schedule));
  }
  #schedule = () => {
    if (!this.#disposed)
      frame.render(this.#paint, !1, !0);
  };
  #paint = () => {
    if (this.#disposed)
      return;
    let values = this.#values.map((value) => value.get()), next = this.#css(values);
    if (next !== this.#last)
      this.#last = next, this.#element.style[this.#property] = next;
    this.onMove?.(values);
  };
  jump(values) {
    for (let [index, value] of this.#values.entries()) {
      let next = values[index] ?? 0;
      value.set(next), value.jump(next);
    }
    this.#paint();
  }
  glide(values) {
    for (let [index, value] of this.#values.entries())
      value.set(values[index] ?? 0);
  }
  stop() {
    this.jump(this.#values.map((value) => value.get())), cancelFrame(this.#paint);
  }
  destroy() {
    this.stop(), this.#disposed = !0;
    for (let unsubscribe of this.#unsubscribe)
      unsubscribe();
    for (let detach of this.#detach)
      detach();
    for (let value of this.#values)
      value.destroy();
    this.onMove = null;
  }
}

// effect-ui/chart-core/cartesian/hover-motion.ts
class HoverMotion {
  #ticker = new Ticker;
  #source = /* @__PURE__ */ new Set;
  create(element, spring, count, css, clock, source, property = "transform") {
    if (!source)
      return new Glide(element, spring, count, css, this.#ticker, clock);
    let follow = new SourceFollow(element, spring, count, css, property);
    return this.#source.add(follow), follow;
  }
  stopSource() {
    for (let follow of this.#source)
      follow.stop();
  }
  clear() {
    this.#ticker.clear();
    for (let follow of this.#source)
      follow.destroy();
    this.#source.clear();
  }
}

// effect-ui/chart-core/cartesian/crosshair-paint.ts
var fadeStops2 = function(rule) {
  let fade = Math.min(40, Math.max(2, rule.fadeLength ?? 10));
  return {
    none: [],
    top: [
      [0, 0],
      [fade, 1],
      [100, 1]
    ],
    bottom: [
      [0, 1],
      [100 - fade, 1],
      [100, 0]
    ],
    both: [
      [0, 0],
      [fade, 1],
      [50, 1],
      [100 - fade, 1],
      [100, 0]
    ]
  }[rule.fadeEdges ?? "both"];
}, createCrosshairPaint = function(options) {
  let { svg, rule, height, gradientId } = options, owner = svg.ownerDocument;
  if (rule.dash !== void 0 && rule.dash.length > 0) {
    let line = owner.createElementNS(SVG_NS, "line");
    return line.setAttribute("y2", String(height)), line.classList.add("[stroke-width:var(--bkm-rule-width)]", "[stroke-dasharray:var(--bkm-rule-dash)]", "[stroke:var(--bkm-rule-color)]"), line.style.setProperty("--bkm-rule-width", String(Math.max(1, rule.width))), line.style.setProperty("--bkm-rule-dash", rule.dash.replace(",", " ")), {
      mark: line,
      paint: (color) => {
        line.style.setProperty("--bkm-rule-color", color);
      }
    };
  }
  let bar = owner.createElementNS(SVG_NS, "rect");
  bar.setAttribute("x", String(-rule.width / 2)), bar.setAttribute("width", String(rule.width)), bar.setAttribute("height", String(height)), bar.classList.add("[fill:var(--bkm-rule-fill)]");
  let values = fadeStops2(rule);
  if (values.length === 0)
    return {
      mark: bar,
      paint: (color) => {
        bar.style.setProperty("--bkm-rule-fill", color);
      }
    };
  let defs = owner.createElementNS(SVG_NS, "defs"), gradient = owner.createElementNS(SVG_NS, "linearGradient");
  gradient.id = gradientId, gradient.setAttribute("x1", "0%"), gradient.setAttribute("x2", "0%"), gradient.setAttribute("y1", "0%"), gradient.setAttribute("y2", "100%");
  let stops = values.map(([offset, opacity]) => {
    let stop = owner.createElementNS(SVG_NS, "stop");
    return stop.setAttribute("offset", `${offset}%`), stop.classList.add("[stop-opacity:var(--bkm-rule-stop-opacity)]", "[stop-color:var(--bkm-rule-stop-color)]"), stop.style.setProperty("--bkm-rule-stop-opacity", String(opacity)), gradient.append(stop), stop;
  });
  return defs.append(gradient), svg.append(defs), bar.style.setProperty("--bkm-rule-fill", `url(#${gradientId})`), {
    mark: bar,
    paint: (color) => {
      for (let stop of stops)
        stop.style.setProperty("--bkm-rule-stop-color", color);
    }
  };
}, SVG_NS = "http://www.w3.org/2000/svg";

// effect-ui/chart-core/cartesian/hover-overlay-model.ts
import { Predicate as Predicate7 } from "effect";
var overlaySpotOf = function(dot, row, plot, key, top) {
  if (dot.at) {
    let spot = dot.at(row, plot, key);
    return spot && Number.isFinite(spot.y) ? { dx: spot.dx, y: top + spot.y } : void 0;
  }
  let value = dot.valueOf(row), domain = plot.yDomains[dot.yAxis];
  if (value === void 0 || !Number.isFinite(value) || !domain)
    return;
  return {
    dx: 0,
    y: top + plot.innerHeight - (value - domain[0]) / (domain[1] - domain[0] || 1) * plot.innerHeight
  };
}, canRetainHover = function(previous, next, samePresentation) {
  return samePresentation && previous?.sourceMotion === !0 && next?.sourceMotion === !0;
}, overlayPlotOf = (snapshot) => ({
  height: snapshot.height,
  innerWidth: snapshot.innerWidth,
  innerHeight: snapshot.innerHeight,
  xDomain: [snapshot.domains.x[0].getTime(), snapshot.domains.x[1].getTime()],
  yDomains: snapshot.domains.y
});
function hoverPresentationKey(model, plot) {
  return JSON.stringify(model === null ? null : {
    sourceMotion: model.sourceMotion,
    animatePosition: model.animatePosition,
    spring: model.springConfig,
    rule: model.crosshair && {
      width: model.crosshair.width,
      dash: model.crosshair.dash,
      fadeEdges: model.crosshair.fadeEdges ?? "both",
      fadeLength: model.crosshair.fadeLength ?? 10
    },
    pill: model.pill,
    dots: model.dots.map((dot) => ({
      glide: dot.glide,
      shapes: Predicate7.isFunction(dot.shapes) ? dot.shapes(plot) : dot.shapes
    }))
  });
}
function overlayXOf(model, plot, time) {
  if (model.xOf !== void 0)
    return model.xOf(time, plot);
  let [start, end] = plot.xDomain, span = end - start;
  return span > 0 ? (time - start) / span * plot.innerWidth : 0;
}

// effect-ui/chart-core/cartesian/hover-overlay.ts
var writeVar = (element, key, value) => {
  element.style.setProperty(key, value);
}, SVG_NS2 = "http://www.w3.org/2000/svg", PILL_ROW = 24, translate = (v) => `translate(${v[0] ?? 0}px,${v[1] ?? 0}px)`, translateX = (v) => `translateX(${v[0] ?? 0}px)`, translateXDevicePx = (v) => {
  let dpr = window.devicePixelRatio || 1;
  return `translateX(${Math.round((v[0] ?? 0) * dpr) / dpr}px)`;
}, translateY = (v) => `translateY(${v[0] ?? 0}px)`, div = (cls, parent) => {
  let el = document.createElement("div");
  return el.className = cls, parent?.append(el), el;
};

class HoverOverlay {
  uid;
  clock;
  constructor(uid, clock) {
    this.uid = uid, this.clock = clock;
  }
  gradientCount = 0;
  destroy() {
    this.motion.clear(), this.el?.remove(), this.el = null, this.focused = null, this.paintRule = null;
  }
  el = null;
  model = null;
  plot = null;
  margin = null;
  ruleGlide = null;
  paintRule = null;
  dots = [];
  pill = null;
  focused = null;
  entered = !1;
  presentationKey = "";
  monthRun = -1;
  motion = new HoverMotion;
  get root() {
    if (!this.el)
      this.el = div("bkm-hov"), this.el.setAttribute("aria-hidden", "true");
    return this.el;
  }
  update(model, plot, margin) {
    let key = model?.sourceMotion === !0 ? hoverPresentationKey(model, plot) + JSON.stringify([plot.height, plot.innerWidth, plot.innerHeight, margin]) : "", retained = canRetainHover(this.model, model, this.presentationKey === key);
    if (this.model = model, this.plot = plot, this.margin = margin, this.presentationKey = key, typeof document > "u")
      return;
    if (retained && model !== null) {
      this.dots = this.dots.map((view, index) => ({ ...view, dot: model.dots[index] ?? view.dot })), this.focus(this.focused?.time ?? null, this.focused?.row ?? null, !0);
      return;
    }
    if (this.root.replaceChildren(), this.motion.clear(), this.ruleGlide = null, this.paintRule = null, this.dots = [], this.pill = null, this.monthRun = -1, this.entered = !1, !model)
      return;
    if (model.crosshair)
      this.buildRule(model.crosshair, plot, margin);
    for (let dot of model.dots)
      this.dots.push(this.buildDot(dot, plot));
    if (model.pill)
      this.pill = this.buildPill(model.pill, plot);
    let held = this.focused;
    this.focused = null, this.focus(held?.time ?? null, held?.row ?? null);
  }
  focus(time, row, force = !1) {
    let { model, plot, margin } = this;
    if (time === null || row === null || !model || !plot || !margin) {
      this.motion.stopSource(), this.focused = null, this.entered = !1, delete this.root.dataset.on;
      return;
    }
    if (!force && this.focused?.row === row && this.focused.time === time)
      return;
    this.focused = { row, time };
    let color = model.crosshair?.color;
    if (color !== void 0)
      this.paintRule?.(Predicate8.isFunction(color) ? color(row) : color);
    let enter = !this.entered;
    this.entered = !0;
    let x = margin.left + overlayXOf(model, plot, time);
    this.ruleGlide?.[enter || model.animatePosition === !1 ? "jump" : "glide"]([x]), this.focusDots(row, time, x, plot, margin.top, enter), this.focusPill(model, time, x, enter), this.root.dataset.on = "";
  }
  focusDots(row, time, x, plot, top, enter) {
    for (let view of this.dots) {
      let { colorOf } = view.dot;
      if (colorOf !== void 0) {
        let color = colorOf(row);
        for (let shape of view.el.querySelectorAll("circle,rect"))
          shape.style.setProperty(view.dot.colorTarget === "stroke" ? "--bkm-dot-stroke" : "--bkm-dot-fill", color);
      }
      let spot = overlaySpotOf(view.dot, row, plot, time, top);
      if (view.el.classList.toggle("hidden", !spot), spot) {
        let at = [x + spot.dx, spot.y];
        if (view.glide?.[enter ? "jump" : "glide"](at), !view.glide)
          view.el.style.setProperty("--bkm-dot-position", translate(at));
      }
    }
  }
  focusPill(model, time, x, enter) {
    let { pill } = this;
    if (!pill || !model.pill)
      return;
    pill.glide[enter || model.animatePosition === !1 ? "jump" : "glide"]([x]);
    let index = model.indexOf(time), { layout } = model.pill;
    if (pill.text) {
      pill.text.textContent = model.pill.labels[index] ?? "";
      return;
    }
    if (!layout)
      return;
    let run = layout.monthOf[index] ?? 0;
    if (enter && model.sourceMotion === !0) {
      pill.days?.jump([-index * PILL_ROW]), pill.months?.jump([-run * PILL_ROW]), this.monthRun = run;
      return;
    }
    if (enter)
      pill.days?.jump([0]), pill.months?.jump([0]), this.monthRun = -1;
    if (pill.days?.glide([-index * PILL_ROW]), this.monthRun !== run)
      pill.months?.glide([-run * PILL_ROW]), this.monthRun = run;
  }
  positionSpring() {
    return { ...CROSSHAIR_SPRING, ...this.model?.springConfig };
  }
  buildRule(rule, plot, margin) {
    let height = Math.max(0, plot.innerHeight), wrap = div("bkm-hov-x [top:var(--bkm-rule-top)] [height:var(--bkm-rule-height)]", this.root);
    wrap.style.setProperty("--bkm-rule-top", `${margin.top}px`), wrap.style.setProperty("--bkm-rule-height", `${height}px`);
    let svg = document.createElementNS(SVG_NS2, "svg");
    svg.setAttribute("width", "1"), svg.setAttribute("height", String(height)), svg.classList.add("overflow-visible");
    let { mark, paint } = createCrosshairPaint({
      svg,
      rule,
      height,
      gradientId: `bkm-hov-grad-${this.uid}-${this.gradientCount}`
    });
    this.gradientCount += 1, this.paintRule = paint, svg.append(mark), wrap.append(svg), this.paintRule?.(Predicate8.isString(rule.color) ? rule.color : "var(--chart-crosshair)"), this.ruleGlide = this.motion.create(mark, this.positionSpring(), 1, translateX, this.clock, this.model?.sourceMotion === !0);
  }
  buildDot(dot, plot) {
    let el = div("bkm-hov-dot", this.root);
    if (!dot.glide)
      el.classList.add("[transform:var(--bkm-dot-position)]");
    let svg = document.createElementNS(SVG_NS2, "svg");
    svg.setAttribute("width", "1"), svg.setAttribute("height", "1"), svg.classList.add("overflow-visible");
    for (let c of Predicate8.isFunction(dot.shapes) ? dot.shapes(plot) : dot.shapes) {
      let shape;
      if (c.corner === void 0)
        shape = document.createElementNS(SVG_NS2, "circle"), shape.setAttribute("r", String(c.r));
      else
        shape = document.createElementNS(SVG_NS2, "rect"), shape.setAttribute("x", String(-c.r)), shape.setAttribute("y", String(-c.r)), shape.setAttribute("width", String(c.r * 2)), shape.setAttribute("height", String(c.r * 2)), shape.setAttribute("rx", String(c.corner));
      shape.classList.add("[fill:var(--bkm-dot-fill)]", "[stroke:var(--bkm-dot-stroke)]", "[stroke-width:var(--bkm-dot-stroke-width)]"), shape.style.setProperty("--bkm-dot-fill", c.fill), shape.style.setProperty("--bkm-dot-stroke", c.stroke), shape.style.setProperty("--bkm-dot-stroke-width", String(c.strokeWidth)), svg.append(shape);
    }
    return el.append(svg), {
      dot,
      el,
      glide: dot.glide ? this.motion.create(el, this.positionSpring(), 2, translate, this.clock, this.model?.sourceMotion === !0) : null
    };
  }
  pillGlide(wrap) {
    let source = this.model?.sourceMotion === !0, glide = this.motion.create(wrap, this.positionSpring(), 1, source ? ([x = 0]) => `${x}px` : translateXDevicePx, this.clock, source, source ? "left" : "transform");
    return glide.onMove = ([x = 0]) => {
      let host = this.root.parentElement;
      if (host)
        writeVar(host, PILL_LIVE_X, x.toFixed(1));
    }, glide;
  }
  buildPill(spec, plot) {
    let wrap = div("bkm-hov-pill [top:var(--bkm-pill-top)]", this.root);
    wrap.style.setProperty("--bkm-pill-top", `${plot.height - 36}px`);
    let box = div("bkm-hov-pill-box", wrap), { layout } = spec;
    if (!layout) {
      let text = document.createElement("span");
      return text.className = "bkm-hov-pill-text", div("bkm-hov-pill-row", box).append(text), {
        days: null,
        el: wrap,
        glide: this.pillGlide(wrap),
        months: null,
        text
      };
    }
    let column = (values) => {
      let col = div("bkm-hov-pill-col", box), stack = div("bkm-hov-pill-stack", col);
      for (let value of values) {
        let row = div("bkm-hov-pill-row", stack);
        row.textContent = value;
      }
      return this.motion.create(stack, DATE_PILL_SPRING, 1, translateY, this.clock, this.model?.sourceMotion === !0);
    }, months = column(layout.months);
    return { days: column(layout.days), el: wrap, glide: this.pillGlide(wrap), months, text: null };
  }
}

// effect-ui/chart-core/cartesian/gate-css.ts
var GATED_LAYERS = `.ts-chart-tooltip,${FOCUS_LAYERS}`, readyGateCss = (scope, deep = !1) => {
  let gated = `${scope}:not([data-bkm-ready]) :is(${GATED_LAYERS})`, inert = `${scope}:not([data-bkm-ready]) .ts-chart-host{--bkm-gate-pointer-events:none}`, hidden = deep ? `${gated},${gated} *{--bkm-gate-visibility:hidden}` : `${gated}{--bkm-gate-visibility:hidden}`;
  return inert + hidden;
}, focusEmptyHiddenCss = (scope, guard = ":not([data-bkm-on])", layers = GATED_LAYERS) => `${scope}${guard} .ts-chart-surface:hover :is(${layers}){--bkm-gate-visibility:hidden}`;

// effect-ui/chart-core/bar/loading.ts
var node = (tag, attrs = {}) => {
  let element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (let [key, value] of Object.entries(attrs))
    element.setAttribute(key, String(value));
  return element;
};
function barLoading(element, id, observe) {
  let svg = node("svg", { "aria-hidden": "true" });
  svg.setAttribute("class", "absolute overflow-visible pointer-events-none left-[var(--bkm-loading-left)] top-[var(--bkm-loading-top)]");
  let defs = node("defs"), gradient = node("linearGradient", { id: `${id}-grad`, x1: 0, x2: 1, y1: 0, y2: 0 });
  for (let index = 0;index < 17; index++) {
    let fraction = index / 16;
    gradient.append(node("stop", {
      offset: `${(fraction * 100).toFixed(0)}%`,
      "stop-color": "white",
      "stop-opacity": Number((0.05 + Math.sin(fraction * Math.PI) ** 2 * 0.85).toFixed(3))
    }));
  }
  let mask = node("mask", { id: `${id}-mask`, maskUnits: "userSpaceOnUse" }), rotate = node("g"), band = node("rect", { x: 0, fill: `url(#${id}-grad)` });
  band.classList.add("[animation:bkm-sweep-travel_2s_linear_infinite]"), rotate.append(band), mask.append(rotate), defs.append(gradient, mask);
  let group = node("g");
  svg.append(defs, group), element.append(svg);
  let media = window.matchMedia("(prefers-reduced-motion: reduce)"), state, snapshot, mounted = !1, last = "", render = () => {
    if (snapshot === void 0 || state === void 0)
      return;
    let loading = state.configuration.status === "loading", width = Math.max(0, snapshot.width - snapshot.margin.left - snapshot.margin.right), height = Math.max(0, snapshot.height - snapshot.margin.top - snapshot.margin.bottom);
    if (svg.classList.toggle("hidden", !(loading && width > 0 && height > 0)), !loading) {
      if (mounted)
        mounted = !1, observe.sweep({ kind: "removed", seriesId: "bar-skeleton", generation: state.generation });
      return;
    }
    if (!mounted) {
      mounted = !0;
      let generation = state.generation;
      queueMicrotask(() => {
        if (mounted)
          observe.sweep({ kind: "mounted", seriesId: "bar-skeleton", generation });
      });
    }
    svg.style.setProperty("--bkm-loading-left", `${snapshot.margin.left}px`), svg.style.setProperty("--bkm-loading-top", `${snapshot.margin.top}px`), svg.setAttribute("width", String(width)), svg.setAttribute("height", String(height));
    let seed = state.sweepCycles["bar-skeleton"] ?? 0, count = snapshot.data.length || 12, key = JSON.stringify([width, height, seed, count, media.matches]);
    if (key === last)
      return;
    last = key;
    let bandWidth = width / count;
    if (group.replaceChildren(...Array.from({ length: count }, (_, index) => {
      let hash = Math.sin((index + 1) * 12.9898 + seed) * 43758.5453, value = 20 + Math.floor((hash - Math.floor(hash)) * 60), barHeight = Math.max(1, height * value / 100);
      return node("rect", {
        fill: "var(--bkm-foreground)",
        "fill-opacity": 0.45,
        height: barHeight,
        rx: 2,
        width: bandWidth * 0.7,
        x: index * bandWidth + bandWidth * 0.15,
        y: height - barHeight
      });
    })), media.matches)
      defs.remove(), group.removeAttribute("mask");
    else {
      if (defs.parentNode === null)
        svg.prepend(defs);
      band.setAttribute("width", String(width)), band.setAttribute("height", String(height * 3)), band.setAttribute("y", String(-height)), band.style.setProperty("--bkm-sweep-w", `${width}px`), rotate.setAttribute("transform", `rotate(25 ${width / 2} ${height / 2})`), group.setAttribute("mask", `url(#${id}-mask)`);
    }
  }, cycle = () => {
    if (mounted && state !== void 0)
      observe.sweep({ kind: "cycle", seriesId: "bar-skeleton", generation: state.generation });
  };
  return band.addEventListener("animationiteration", cycle), media.addEventListener("change", render), {
    prepare: (next) => {
      state = next;
    },
    draw: (next) => {
      snapshot = next, render();
    },
    update: (next) => {
      state = next, render();
    },
    destroy: () => {
      mounted = !1, band.removeEventListener("animationiteration", cycle), media.removeEventListener("change", render), svg.remove();
    }
  };
}

// effect-ui/chart-core/bar/hover-indicator.ts
import { attachSpring, motionValue as motionValue4 } from "motion-dom-effect-ui-charts";
var svgNamespace = "http://www.w3.org/2000/svg";
function mountBarHoverIndicator(host) {
  let svg = host.ownerDocument.createElementNS(svgNamespace, "svg");
  svg.classList.add("absolute", "inset-0", "pointer-events-none", "z-50", "w-full", "h-full"), svg.setAttribute("aria-hidden", "true"), svg.dataset.barHoverIndicator = "";
  let reduced = host.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)"), byCategory = /* @__PURE__ */ new Map, rectangles = /* @__PURE__ */ new Map, focus = null;
  function rectangle() {
    let node = host.ownerDocument.createElementNS(svgNamespace, "rect");
    node.classList.add("fill-[var(--chart-indicator-color)]"), node.setAttribute("height", "2"), node.setAttribute("opacity", "0");
    let offset = motionValue4(0), opacity = motionValue4(0), spring = { stiffness: 300, damping: 30 }, releaseOffset = attachSpring(offset, 0, spring), releaseOpacity = attachSpring(opacity, 0, spring), releaseTransform = offset.on("change", (value) => node.setAttribute("transform", `translate(0 ${value})`)), releaseAlpha = opacity.on("change", (value) => node.setAttribute("opacity", String(value)));
    return {
      node,
      rise: 0,
      active(active) {
        node.toggleAttribute("data-active", active);
        let nextOffset = active ? this.rise : 0, nextOpacity = active ? 1 : 0;
        if (reduced?.matches)
          offset.jump(nextOffset), opacity.jump(nextOpacity);
        else
          offset.set(nextOffset), opacity.set(nextOpacity);
      },
      destroy() {
        releaseTransform(), releaseAlpha(), releaseOffset(), releaseOpacity(), offset.stop(), opacity.stop(), node.remove();
      }
    };
  }
  function show(category, active) {
    if (category === null)
      return;
    for (let rect of byCategory.get(category) ?? [])
      rect.active(active);
  }
  let preferenceChanged = () => show(focus, !0);
  return reduced?.addEventListener("change", preferenceChanged), {
    configure(snapshot, props) {
      if (!props.hoverIndicator || props.orientation === "horizontal" || props.stacked) {
        svg.remove();
        for (let rect of rectangles.values())
          rect.destroy();
        byCategory.clear(), rectangles.clear();
        return;
      }
      if (!svg.isConnected)
        host.append(svg);
      svg.setAttribute("viewBox", `0 0 ${snapshot.width} ${snapshot.height}`);
      let { margin, bandWidth, width, height, datums } = snapshot, innerWidth = width - margin.left - margin.right, innerHeight = height - margin.top - margin.bottom, scales = barValueScales(snapshot.valueDomains, innerWidth, innerHeight, !1), series = resolveBarSeries(props.children), slot = bandWidth / Math.max(1, series.length), retained = /* @__PURE__ */ new Set;
      byCategory.clear();
      for (let datum of datums) {
        let start = snapshot.categoryStarts[datum.index], item = series[datum.seriesIndex], scale = item === void 0 ? void 0 : scales[item.yAxisId] ?? scales.left;
        if (start === void 0 || !Number.isFinite(start) || scale === void 0)
          continue;
        let key = `${datum.index}:${datum.seriesIndex}`;
        retained.add(key);
        let rect = rectangles.get(key) ?? rectangle();
        if (!rect.node.isConnected)
          svg.append(rect.node), rectangles.set(key, rect);
        rect.node.setAttribute("x", String(margin.left + start + datum.seriesIndex * slot)), rect.node.setAttribute("y", String(margin.top + innerHeight)), rect.node.setAttribute("width", String(slot)), rect.rise = scale(datum.value) - innerHeight;
        let category = byCategory.get(datum.index) ?? [];
        category.push(rect), byCategory.set(datum.index, category);
      }
      for (let [key, rect] of rectangles) {
        if (retained.has(key))
          continue;
        rect.destroy(), rectangles.delete(key);
      }
      show(focus, !0);
    },
    focus(category) {
      if (focus === category)
        return;
      show(focus, !1), focus = category, show(focus, !0);
    },
    destroy() {
      reduced?.removeEventListener("change", preferenceChanged);
      for (let rect of rectangles.values())
        rect.destroy();
      svg.remove();
    }
  };
}

// effect-ui/chart-core/bar/resource.ts
var mountBarResource = function(element, observe, initialProps, id, clock) {
  let guideMotion = guideMotionResource(element), releaseCssScope = mountCartesianCssScope(element, id), props = initialProps, entrance = barEntranceResource(element, () => props), previousStyle = element.getAttribute("style");
  element.dataset.bkmKit = id, element.dataset.bkmBar = "", applyChartStyle(element, { ...bklitSurfaceStyle, ...props.style });
  let overlay = new HoverOverlay(id, clock), categoryYAxis = mountBarCategoryYAxis(element), categoryXAxis = mountBarCategoryXAxis(element), pulseClips = pulseClipResource(element), guideSvg = element.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "svg");
  guideSvg.setAttribute("width", "0"), guideSvg.setAttribute("height", "0"), guideSvg.style.position = "absolute";
  let drawGuides = guidePaintResource(guideSvg);
  element.append(guideSvg);
  let stylesheet = document.createElement("style"), scope = cartesianCssScope(id).selector, viewportClip = "";
  stylesheet.textContent = viewportClip, element.append(stylesheet, overlay.root);
  let loading = barLoading(element, `${id}-bar-sweep`, observe), pillFonts = pillFontMeasurement(element), textWidth = pillFonts.measure, snapshot, domainKey = "", indicator = mountBarHoverIndicator(element), generation = -1, timer = 0, cancelled = !1;
  return {
    get fontMetricsChanged() {
      return props.renderContext === void 0 ? pillFonts.changed : void 0;
    },
    configure: (next) => {
      replaceChartStyle(element, { ...bklitSurfaceStyle, ...props.style }, { ...bklitSurfaceStyle, ...next.style }), props = next;
    },
    prepare: (state) => {
      loading.prepare(state);
    },
    attach: (...args) => {
      entrance.attach(...args);
    },
    draw: (next) => {
      if (pillFonts.begin(), snapshot = next, drawGuides(next.guideResources), entrance.draw(next), categoryYAxis.draw(next, props), categoryXAxis.draw(next, props), pulseClips.draw(next.pulseClips), indicator.configure(next, props), props.renderContext !== void 0 || hasSquarePaints(props)) {
        let key = JSON.stringify([
          next.width,
          next.height,
          next.margin,
          next.valueDomains,
          next.data.length
        ]);
        if (key !== domainKey)
          domainKey = key, queueMicrotask(() => {
            if (!cancelled)
              observe.domains(next.valueDomains, next.valueDomains, barViewport(next));
          });
      }
      loading.draw(next);
      let horizontal = props.orientation === "horizontal", tickStyle = {
        prefix: horizontal ? "y-tick-label:" : "x-tick-label:",
        ms: horizontal ? 150 : 400,
        positions: next.tickPositions
      }, ramp = props.children.find((child) => child.kind === "barXAxis")?.props.tickerHalfWidth ?? 50, dim = barDimCss(scope, next.hover, horizontal ? tickStyle : { ...tickStyle, ramp }, next.categories.length);
      stylesheet.textContent = `${viewportClip}${pulseClipCss(id, next.pulseClips)}${readyGateCss(scope, !0)}${focusEmptyHiddenCss(scope)}${dim}${next.frontCss}`;
      let model = Predicate9.isNullish(next.overlay?.pill) ? next.overlay : {
        ...next.overlay,
        pill: {
          ...next.overlay.pill,
          layout: pillLayout(next.overlay.pill.labels, textWidth)
        }
      };
      overlay.update(model, {
        height: next.height,
        innerWidth: next.width - next.margin.left - next.margin.right,
        innerHeight: next.height - next.margin.top - next.margin.bottom,
        xDomain: [0, next.categories.length - 1],
        yDomains: Object.fromEntries(Object.entries(next.valueDomains).map(([axisId, domain]) => [
          axisId === "left" ? "y" : `y:${axisId}`,
          domain
        ]))
      }, next.margin);
      for (let [name, value] of Object.entries(next.gridAttrs))
        if (value === void 0)
          element.removeAttribute(name);
        else
          element.setAttribute(name, value);
      pillFonts.commit();
    },
    update: (state, data, focusedIndex) => {
      if (entrance.update(state), guideMotion.update(state, !0), loading.update(state), state.revealReady && state.configuration.status === "ready")
        element.dataset.bkmReady = "";
      else
        delete element.dataset.bkmReady;
      if (state.configuration.status === "loading")
        element.dataset.bkmStatus = "loading";
      else
        delete element.dataset.bkmStatus;
      let row = focusedIndex === null ? void 0 : data[focusedIndex], active = state.revealReady && state.configuration.status === "ready" && row !== void 0 && focusedIndex !== null;
      if (active) {
        if (element.dataset.bkmOn = "", element.dataset.hover = String(focusedIndex), snapshot !== void 0)
          element.style.setProperty("--bkm-bfx", String(snapshot.focusXs[focusedIndex] ?? snapshot.margin.left));
      } else
        delete element.dataset.hover, delete element.dataset.bkmOn;
      if (overlay.focus(active ? focusedIndex : null, active ? row : null), categoryYAxis.focus(active ? focusedIndex : null), categoryXAxis.focus(active ? focusedIndex : null), indicator.focus(active ? focusedIndex : null), generation === state.generation)
        return;
      ({ generation } = state), window.clearTimeout(timer);
      let current = state.generation;
      if (!state.phaseClockReady)
        queueMicrotask(() => {
          if (!cancelled && generation === current)
            observe.timing(current, null, clock());
        });
      if (!state.revealReady && state.configuration.status === "ready")
        timer = window.setTimeout(() => {
          if (!cancelled && generation === current)
            observe.revealed(current);
        }, Math.max(0, state.configuration.animationDuration * (data.length > 1 ? 1.4 : 1)));
    },
    destroy: () => {
      if (cancelled = !0, entrance.destroy(), window.clearTimeout(timer), loading.destroy(), guideMotion.destroy(), overlay.destroy(), categoryYAxis.destroy(), categoryXAxis.destroy(), indicator.destroy(), pulseClips.destroy(), stylesheet.remove(), guideSvg.remove(), releaseCssScope(), delete element.dataset.hover, delete element.dataset.bkmBar, delete element.dataset.bkmKit, previousStyle === null)
        element.removeAttribute("style");
      else
        element.setAttribute("style", previousStyle);
    }
  };
};

// effect-ui/chart-core/composed/definition.ts
import { Option as Option5 } from "effect";

// effect-ui/chart-core/composed/hover.ts
var composedBarHoverCss = function(id, bars, order) {
  let scope = `[data-bkm-kit="${id}"]`, outside = "clamp(0,calc((abs(attr(x type(<number>)) + attr(width type(<number>)) / 2 - var(--bkm-hx,-9999)) - attr(width type(<number>)) / 2) * 1000),1)";
  return bars.map((bar) => {
    let select = `${keyStarts(`bar:${cssAttr(bar.dataKey)}:string:`)}:not(g)`;
    return [
      `${scope} ${select}${NOT_MOTION}{--bkm-composed-transition:opacity .12s ease-out}`,
      `@supports (opacity:attr(opacity type(<number>), 1)){${scope}[data-bkm-hover] ${select}{--bkm-composed-opacity:calc(1 - clamp(0,calc((abs(attr(x type(<number>)) + attr(width type(<number>)) / 2 - var(--bkm-hx,-9999)) - attr(width type(<number>)) / 2) * 1000),1) * ${1 - bar.fadedOpacity})!important;--bkm-composed-transition-delay:calc(clamp(0,calc((abs(attr(x type(<number>)) + attr(width type(<number>)) / 2 - var(--bkm-hx,-9999)) - attr(width type(<number>)) / 2) * 1000),1) * .02s)}}`,
      `${scope}[data-bkm-legend]:not([data-bkm-legend="${order.indexOf(bar.dataKey)}"]) ${select}{--bkm-composed-opacity:${bar.fadedOpacity}}`
    ].join("");
  }).join("");
};

// effect-ui/chart-core/composed/bars.ts
import { rect as rect2 } from "@tanstack/charts";
import { DateTime as DateTime6 } from "effect";
var barRowsOf = function(input, geo, bar, seriesIndex) {
  let { bars, stacked, stackGap, barGap } = input, isLast = seriesIndex === bars.length - 1;
  return input.data.flatMap((row, rowIndex) => {
    let value = numberValue(row[bar.dataKey]);
    if (value === void 0)
      return [];
    let t = toDate(row[input.xKey]), leftPx = stacked ? -geo.barWidth / 2 : -geo.groupWidth / 2 + seriesIndex * (geo.barWidth + barGap), x1 = date(t.getTime() + leftPx * geo.msPerPx), x2 = date(x1.getTime() + geo.barWidth * geo.msPerPx), y1 = geo.baseline, y2 = value;
    if (stacked) {
      let offset = bars.slice(0, seriesIndex).reduce((sum, below) => sum + (numberValue(row[below.dataKey]) ?? 0), 0), raise = seriesIndex * stackGap;
      y1 = offset + (raise + (isLast ? 0 : stackGap)) * geo.unitsPerPx, y2 = offset + value + raise * geo.unitsPerPx;
    }
    return [new ComposedBarDatum(row, rowIndex, t, x1, x2, y1, y2, value, y2)];
  });
}, growMotionOf = function(input, stagger, clock) {
  return (context) => {
    if (input.glide === !0 && context.phase === "update")
      return Y_DOMAIN_GLIDE;
    let delay = context.datumIndex * stagger, total = input.animationDuration, plan = {
      delay: 0,
      duration: total,
      easing: (t) => t >= 1 ? 1 : barEasing((t * total - delay) / total)
    }, since = input.growingSince();
    if (context.phase === "enter" || context.phase === "update" && since !== null)
      return resumeEnter(plan, clock.at ?? since, input.clock()) || {
        delay: 0,
        transition: { type: "tween", duration: plan.duration, easing: plan.easing }
      };
    if (context.phase !== "update")
      return;
    return resumeEnter(plan, clock.at, input.clock());
  };
}, buildBarMarks = function(input) {
  let { data, bars, innerWidth, innerHeight, xSpanMs, yDomain, barGap, stacked, stackGap } = input, n = bars.length;
  if (n === 0 || innerWidth <= 0 || innerHeight <= 0 || data.length === 0)
    return [];
  let barWidth = seriesBarWidth({
    innerWidth,
    dataLength: data.length,
    seriesCount: n,
    ...input.barSize === void 0 ? {} : { barSize: input.barSize },
    ...input.maxBarSize === void 0 ? {} : { maxBarSize: input.maxBarSize },
    gap: barGap,
    stacked
  }), geo = {
    msPerPx: xSpanMs / innerWidth,
    unitsPerPx: (yDomain[1] - yDomain[0]) / innerHeight,
    barWidth,
    groupWidth: n * barWidth + (n > 1 ? (n - 1) * barGap : 0),
    baseline: yDomain[0]
  }, stagger = data.length > 1 ? input.animationDuration * 0.4 / data.length : 0, growMotion = growMotionOf(input, stagger, { at: null }), marks = [];
  for (let [seriesIndex, bar] of bars.entries()) {
    let rows = barRowsOf(input, geo, bar, seriesIndex), isLast = seriesIndex === n - 1, eps = 0.01 * geo.unitsPerPx, seeded = input.entered || !bar.animate ? rows : rows.map((row) => new ComposedBarDatum(row.source, row.i, row.t, row.x1, row.x2, row.y1, row.y1 + eps, row.value, row.top)), rounded = stacked ? stackGap > 0 || isLast : !0;
    marks.push(rect2(seeded, {
      id: `bar:${bar.dataKey}`,
      x: (d) => d.t,
      x1: (d) => d.x1,
      x2: (d) => d.x2,
      y: (d) => d.value,
      y1: (d) => d.y1,
      y2: (d) => d.y2,
      z: () => bar.dataKey,
      key: (d) => d.i,
      fill: bar.fill,
      inset: 0,
      radius: rounded ? bar.radius : 0,
      motion: bar.animate ? growMotion : !1
    }));
  }
  return marks;
}, buildBarDots = function(input) {
  let { bars, dots, innerWidth, innerHeight, xSpanMs, yDomain, barGap, stacked, data } = input;
  if (dots === !1 || bars.length === 0 || innerWidth <= 0 || innerHeight <= 0 || data.length === 0)
    return [];
  let barWidth = seriesBarWidth({
    innerWidth,
    dataLength: data.length,
    seriesCount: bars.length,
    ...input.barSize === void 0 ? {} : { barSize: input.barSize },
    ...input.maxBarSize === void 0 ? {} : { maxBarSize: input.maxBarSize },
    gap: barGap,
    stacked
  }), geo = {
    msPerPx: xSpanMs / innerWidth,
    unitsPerPx: (yDomain[1] - yDomain[0]) / innerHeight,
    barWidth,
    groupWidth: bars.length * barWidth + (bars.length > 1 ? (bars.length - 1) * barGap : 0),
    baseline: yDomain[0]
  };
  return bars.map((bar, seriesIndex) => {
    let topAt = new Map(barRowsOf(input, geo, bar, seriesIndex).map((d) => [d.t.getTime(), d.top]));
    return {
      yAxis: DEFAULT_Y_AXIS_ID,
      valueOf: (row) => topAt.get(toDate(row[input.xKey]).getTime()),
      shapes: [
        {
          r: dots.radius,
          fill: dots.color ?? bar.dotColor,
          stroke: "var(--chart-background)",
          strokeWidth: dots.strokeWidth
        }
      ],
      glide: !0
    };
  });
}, seriesBarWidth = function(input) {
  let { innerWidth, dataLength, seriesCount, barSize, maxBarSize, gap, stacked } = input, groupCount = stacked ? 1 : Math.max(1, seriesCount), slot = dataLength < 2 ? innerWidth : innerWidth / (dataLength - 1), width = barSize ?? Math.min(slot * 0.88, maxBarSize ?? Number.POSITIVE_INFINITY);
  if (maxBarSize !== void 0)
    width = Math.min(width, maxBarSize);
  if (groupCount > 1) {
    let maxGroup = slot * 0.92;
    if (groupCount * width + (groupCount - 1) * gap > maxGroup && maxGroup > 0)
      width = Math.max(4, (maxGroup - (groupCount - 1) * gap) / groupCount);
  }
  return Math.max(2, width);
}, barYValues = function(data, keys, stacked) {
  return data.flatMap((row) => {
    let values = keys.flatMap((key) => numberValue(row[key]) ?? []);
    return stacked ? [values.reduce((sum, v) => sum + v, 0)] : values;
  });
}, numberValue = (value) => typeof value === "number" && Number.isFinite(value) ? value : void 0, date = (milliseconds) => DateTime6.toDateUtc(DateTime6.makeUnsafe(milliseconds)), barEasing = cubicBezier(0.85, 0, 0.15, 1), Y_DOMAIN_GLIDE = {
  transition: { type: "tween", duration: 500, easing: barEasing }
};

class ComposedBarDatum {
  source;
  i;
  t;
  x1;
  x2;
  y1;
  y2;
  value;
  top;
  constructor(source, i, t, x1, x2, y1, y2, value, top) {
    this.source = source, this.i = i, this.t = t, this.x1 = x1, this.x2 = x2, this.y1 = y1, this.y2 = y2, this.value = value, this.top = top;
  }
}

// effect-ui/chart-core/cartesian/guide-band-interaction.ts
import { dot } from "@tanstack/charts";
function bandFocusMarks(layers, data, x) {
  return layers.flatMap((layer, index) => layer.kind === "band" && layer.props.showInTooltip !== !1 ? [layer.props.lowerKey, layer.props.upperKey].map((key, edge) => dot(data.filter((row) => typeof row[key] === "number" && Number.isFinite(row[key])), {
    id: `band-focus:${index}:${edge}`,
    x,
    y: (row) => Number(row[key]),
    ...yScaleForAxis(layer.props.yAxisId),
    r: 0,
    fill: "transparent"
  })) : []);
}
function bandOverlayDots(layers) {
  return layers.flatMap((layer) => layer.kind === "band" && layer.props.showInTooltip !== !1 ? [layer.props.lowerKey, layer.props.upperKey].map((key) => ({
    yAxis: axisId(layer.props.yAxisId),
    valueOf: (row) => {
      let value = row[key];
      return typeof value === "number" && Number.isFinite(value) ? value : void 0;
    },
    glide: !0,
    shapes: [
      {
        r: 5,
        fill: layer.props.fill ?? "var(--chart-line-primary)",
        stroke: "var(--chart-background)",
        strokeWidth: 2
      }
    ]
  })) : []);
}

// effect-ui/chart-core/cartesian/reveal.ts
var wipeWrap = function(mark, tag, wipe, margin) {
  let padding = wipe.padding ?? 0, shift = (1 - wipe.progress) * (wipe.width + 2 * padding), wrap = (scene) => ({
    ...scene,
    nodes: [
      {
        kind: "group",
        key: `${WIPE_KEY}o:${tag}`,
        className: "bkm-wipe-o",
        translateX: -shift,
        clip: {
          x: 0,
          y: 0,
          width: margin.left + wipe.width + padding,
          height: wipe.height + margin.top + margin.bottom
        },
        children: [
          {
            kind: "group",
            key: `${WIPE_KEY}i:${tag}`,
            className: "bkm-wipe-i",
            translateX: shift,
            children: scene.nodes
          }
        ]
      }
    ]
  }), route = (own) => own === void 0 ? void 0 : (context) => context.key.startsWith(WIPE_KEY) ? wipe.physical === !0 ? !1 : wipeMotion(wipe.duration, wipe.armedAt, wipe.clock()) : typeof own === "function" ? own(context) : own, motion = route(mark.motion);
  return {
    ...mark,
    ...motion === void 0 ? {} : { motion },
    initialize(context) {
      let initialized = mark.initialize(context), localMotion = route(initialized.motion ?? mark.motion), resolveLayout = initialized.resolveLayout;
      return {
        ...initialized,
        ...localMotion === void 0 ? {} : { motion: localMotion },
        render: (renderContext) => wrap(initialized.render(renderContext)),
        ...resolveLayout === void 0 ? {} : {
          resolveLayout: (layoutContext) => {
            let layout = resolveLayout(layoutContext);
            return { ...layout, render: (renderContext) => wrap(layout.render(renderContext)) };
          }
        }
      };
    }
  };
}, wipeMotion = function(duration, armedAt, now) {
  let resumed = armedAt?.current == null ? !1 : resumeEnter({ delay: 0, duration, easing: REVEAL_EASING }, armedAt.current, now);
  return resumed === !1 ? { transition: { type: "tween", duration, easing: REVEAL_EASING } } : resumed;
}, WIPE_KEY = "wipe-";

// effect-ui/chart-core/cartesian/time-series-motion.ts
var timeSeriesMotion = function(options) {
  return (context) => {
    if (context.key.startsWith(WIPE_KEY))
      return revealMotion(options);
    if (options.domainFrame !== void 0)
      return !1;
    if (options.updateStep === "window") {
      let moves = context.axis === "y" || context.role === "line" || context.role === "area" || context.markId === "grid-rows" || context.markId === "grid-highlight-rows";
      return context.phase === "update" && moves ? glide : !1;
    }
    if (context.phase === "enter")
      return instant2;
    if (options.updateStep === "snap")
      return !1;
    return options.updateStep === "glide" ? glide : update;
  };
}, revealMotion = function(options) {
  if (options.physicalReveal === !0 || options.wipe?.duration === 0)
    return !1;
  return wipeMotion(options.wipe?.duration ?? options.animationDuration ?? 1100, options.wipeArmedAt === void 0 ? void 0 : { current: options.wipeArmedAt }, options.clock?.() ?? 0);
}, glide = {
  transition: { type: "tween", duration: 500, easing: REVEAL_EASING }
}, instant2 = { transition: { type: "tween", duration: 0 } }, update = {
  transition: { type: "tween", duration: 200, easing: "ease-in-out" }
};
function createTimeSeriesWrap(options, plot, margin) {
  let sequence = 0;
  return (mark, prefix) => {
    let { wipe } = options;
    if (wipe === void 0)
      return mark;
    let config = {
      progress: options.physicalReveal === !0 ? 1 : wipe.conceal === !0 ? 2 + margin.left / Math.max(1, plot.innerWidth) : wipe.progress,
      physical: options.physicalReveal === !0,
      duration: wipe.duration,
      width: plot.innerWidth,
      height: plot.innerHeight,
      clock: options.clock ?? (() => 0)
    };
    if (options.wipePadding !== void 0)
      config = { ...config, padding: options.wipePadding(plot.innerWidth) };
    if (options.wipeArmedAt !== void 0)
      config = { ...config, armedAt: { current: options.wipeArmedAt } };
    let tag = `${prefix}${sequence}`;
    return sequence += 1, wipeWrap(mark, tag, config, margin);
  };
}

// effect-ui/chart-core/cartesian/projection-marks.ts
import { constVoid } from "effect/Function";
import { lineY as lineY2, dot as dot2 } from "@tanstack/charts";
import { decorative as decorative5 } from "@tanstack/charts/mark/decorative";
import { d3Curve } from "@tanstack/charts/d3/shape";
import { curveLinear as curveLinear3 } from "d3-shape";
var hidesLegacyEndpoint = function(props) {
  return props.showEndpoints === !1;
}, visibleTail = function(props, xDomain, innerWidth) {
  let last = props.data.at(-1), span = xDomain[1].getTime() - xDomain[0].getTime();
  if (last === void 0 || innerWidth <= 0 || span <= 0)
    return props.data;
  let radius = hidesLegacyEndpoint(props) || props.showEndMarker === !1 ? 0 : props.endpointRadius ?? 5, endX = (last.date.getTime() - xDomain[0].getTime()) / span * innerWidth, visibleEndX = Math.min(endX, Math.max(0, innerWidth - (radius + (props.strokeWidth ?? 2) / 2 + 1)));
  if (visibleEndX >= endX)
    return props.data;
  return [
    ...props.data.slice(0, -1),
    {
      ...last,
      date: toDate(xDomain[0].getTime() + visibleEndX / innerWidth * span)
    }
  ];
}, curveProjectionBezier = (context) => {
  let first = !0, previousX = 0, previousY = 0;
  return {
    areaStart: constVoid,
    areaEnd: constVoid,
    lineStart() {
      first = !0;
    },
    lineEnd: constVoid,
    point(x, y) {
      if (first)
        context.moveTo(x, y);
      else {
        let dx = (x - previousX) * 0.45;
        context.bezierCurveTo(previousX + dx, previousY, x - dx, y, x, y);
      }
      first = !1, previousX = x, previousY = y;
    }
  };
};
function projectionExtents(children) {
  let xValues = [], yValues = /* @__PURE__ */ new Map;
  for (let child of children) {
    if (child.kind !== "projection")
      continue;
    let axis = axisId(child.props.yAxisId), bucket = yValues.get(axis) ?? [];
    for (let point of child.props.data)
      xValues.push(toDate(point.date)), bucket.push(point.value);
    yValues.set(axis, bucket);
  }
  return { xValues, yValues };
}
function mergeProjectionDomains(dataDomains, values) {
  let domains = { ...dataDomains };
  for (let [axis, projected] of values) {
    let [min, max] = domains[axis] ?? [0, 100], nextMin = Math.min(min, ...projected), nextMax = Math.max(max, ...projected), pad = (nextMax - nextMin) * 0.05 || 1;
    domains[axis] = nextMin >= 0 && min >= 0 ? [0, nextMax <= 0 ? 100 : nextMax * 1.1] : [nextMin - pad, nextMax + pad];
  }
  return domains;
}
function projectionMarks(children, context) {
  let index = 0;
  return children.flatMap((child) => {
    if (child.kind !== "projection")
      return [];
    let { props } = child, projectionIndex = index;
    index += 1;
    let stroke = props.stroke ?? "var(--chart-3)", paint = stroke;
    if (props.strokeStyle === "gradient") {
      let id = `${context.uid}-proj-${projectionIndex}`;
      context.gradients.push({
        id,
        x1: 0,
        y1: 0,
        x2: 1,
        y2: 0,
        stops: [
          { offset: 0, color: props.gradientStart ?? stroke },
          { offset: 1, color: props.gradientEnd ?? "var(--chart-5)" }
        ]
      }), paint = `url(#${id})`;
    }
    let mark = lineY2(visibleTail(props, context.xDomain, context.innerWidth), {
      id: `projection:${projectionIndex}`,
      ...yScaleForAxis(props.yAxisId),
      x: (point) => toDate(point.date),
      y: (point) => point.value,
      curve: d3Curve(props.curveKind === "bezier" ? curveProjectionBezier : curveLinear3),
      stroke: paint,
      strokeWidth: props.strokeWidth ?? 2,
      strokeOpacity: props.strokeOpacity ?? 1,
      strokeDasharray: (props.strokeDasharray ?? "6,4").replaceAll(",", " "),
      lineCap: "round"
    });
    return [decorative5(context.wrap(mark, `p${projectionIndex}`))];
  });
}
function terminalMarker(props, index, last, x) {
  let radius = props.radius ?? 5, strokeWidth = props.strokeWidth ?? 1.5, xy = {
    ...yScaleForAxis(props.yAxisId),
    x,
    y: (row) => Number(row[props.dataKey])
  }, ring = decorative5(dot2([last], {
    id: `terminal:${index}:ring`,
    ...xy,
    r: radius + (props.ringGap ?? 0) + strokeWidth / 2,
    fill: "none",
    stroke: props.stroke ?? "var(--chart-1)",
    strokeWidth
  }));
  if (props.fill === void 0 || props.fill === "" || props.fill === "transparent")
    return [ring];
  return [
    ring,
    decorative5(dot2([last], {
      id: `terminal:${index}:core`,
      ...xy,
      r: radius,
      fill: props.fill
    }))
  ];
}
function terminalMarks(children, rows, x) {
  let last = rows.at(-1);
  if (last === void 0)
    return [];
  return children.filter((child) => child.kind === "terminalMarker").flatMap(({ props }, index) => terminalMarker(props, index, last, x));
}

// effect-ui/chart-core/cartesian/time-series-scales.ts
import { scaleLinear as scaleLinear8, scaleUtc as scaleUtc3 } from "d3-scale";

// effect-ui/chart-core/cartesian/data-ticks.ts
import { DateTime as DateTime7 } from "effect";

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
}, fromMillis = (value) => DateTime7.toDateUtc(DateTime7.makeUnsafe(value)), shortDateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

// effect-ui/chart-core/cartesian/time-series-scales.ts
var axisFormat = function(axis) {
  return axis.formatValue ?? ((value) => axis.formatLargeNumbers !== !1 && Math.abs(value) >= 1000 ? `${(value / 1000).toFixed(0)}k` : String(value));
};
function timeSeriesYScales(domains, axes, rowGuides, grid) {
  let scales = {}, primaryY;
  for (let [id, domain] of domains) {
    let axis = axes.find((child) => axisId(child.yAxisId) === id), primary = id === DEFAULT_Y_AXIS_ID, ticks = { count: primary ? rowGuides.count : axis?.numTicks ?? 5, size: 0 }, scale = {
      scale: scaleLinear8().domain(domain),
      axis: {
        line: !1,
        ticks: axis === void 0 ? ticks : { ...ticks, format: axisFormat(axis) },
        tickLabels: axis === void 0 ? !1 : { fontSize: 12, opacity: 1, thin: !1 }
      },
      grid: primary && rowGuides.native && grid !== void 0 ? gridLineStyle(grid) : !1
    };
    if (!primary)
      scale = { ...scale, channel: "y", side: axis?.orientation ?? "right" };
    else if (axis?.orientation !== void 0)
      scale = { ...scale, side: axis.orientation };
    if (primary)
      primaryY = scale;
    else
      scales[`y:${id}`] = scale;
  }
  return { scales, primaryY };
}
function timeSeriesTicks(rows, x, axis, xDomain, explicitDomain, overlaysWidenX = !1) {
  if (overlaysWidenX) {
    let count = axis?.numTicks ?? 5, first = xDomain[0].getTime(), span = xDomain[1].getTime() - first;
    return {
      values: Array.from({ length: count }, (_, index) => toDate(first + span * index / Math.max(1, count - 1)))
    };
  }
  let visibleRows = explicitDomain === void 0 ? rows : rows.filter((row) => {
    let time = x(row).getTime();
    return time >= xDomain[0].getTime() && time <= xDomain[1].getTime();
  });
  return axis?.tickMode === "domain" ? { count: axis.numTicks ?? 5 } : { values: dataTickValues(visibleRows, x, axis?.numTicks ?? 5, explicitDomain) };
}
var timeSeriesXScale = function(axis, domain, ticks, format, innerHeight, explicitDomain) {
  let base = { scale: scaleUtc3().domain(domain), grid: !1 };
  if (axis === void 0)
    return { ...base, axis: !1 };
  let labels = {
    fontSize: 12,
    opacity: 1,
    thin: { minGap: 8, priority: "ends" }
  };
  if (innerHeight < 1)
    labels = { ...labels, dy: innerHeight - 1 };
  if (explicitDomain)
    labels = { ...labels, motion: !1 };
  return {
    ...base,
    axis: {
      line: !1,
      ticks: { ...ticks, size: 0, padding: 14.4, format },
      tickLabels: labels
    }
  };
};
function seriesYValues(rows, skeletonRows, series, valueOf) {
  let values = /* @__PURE__ */ new Map;
  for (let item of series) {
    let bucket = values.get(item.yAxisId) ?? [];
    bucket.push(...rows.map((row) => valueOf(row, item)), ...skeletonRows.map((row) => toNumber(row[item.dataKey]))), values.set(item.yAxisId, bucket);
  }
  if (!values.has(DEFAULT_Y_AXIS_ID))
    values.set(DEFAULT_Y_AXIS_ID, []);
  return values;
}
function timeSeriesYDomains(values, extras, projections, from, fixed = {}) {
  values.get(DEFAULT_Y_AXIS_ID)?.push(...extras);
  let targetY = { ...mergeProjectionDomains(Object.fromEntries([...values].map(([id, entries]) => [id, bklitYDomain(entries)])), projections), ...fixed }, fixedByAxis = new Map(Object.entries(fixed)), yDomains = new Map(Object.entries(targetY).map(([id, domain]) => [
    id,
    fixedByAxis.get(id) ?? from?.[id] ?? domain
  ]));
  return { targetY, yDomains };
}

// effect-ui/chart-core/cartesian/event-marker-marks.ts
import { Predicate as Predicate10 } from "effect";
import { createMark as createMark7 } from "@tanstack/charts";
import { decorative as decorative6 } from "@tanstack/charts/mark/decorative";
var groupMarkerItems = function(items) {
  let byDate = /* @__PURE__ */ new Map;
  for (let item of items) {
    let date = Predicate10.isNumber(item.date) ? item.date : item.date.getTime(), group = byDate.get(date) ?? [];
    group.push(item), byDate.set(date, group);
  }
  return [...byDate.values()];
}, markerSets = function(children) {
  return [
    ...children.flatMap((child) => child.kind === "markers" ? [child.props] : []),
    ...children.flatMap((child) => child.kind === "markerGroup" ? [markerGroupProps(child.props)] : [])
  ];
}, markerGroupProps = function(props) {
  let set = { items: props.markers };
  if (props.size !== void 0)
    Object.assign(set, { size: props.size });
  if (props.showLine !== void 0)
    Object.assign(set, { showLines: props.showLine });
  if (props.maxFanned !== void 0)
    Object.assign(set, { maxFanned: props.maxFanned });
  if (props.forceOpen !== void 0)
    Object.assign(set, { forceOpen: props.forceOpen });
  if (props.marginLeft !== void 0)
    Object.assign(set, { marginLeft: props.marginLeft });
  if (props.marginTop !== void 0)
    Object.assign(set, { marginTop: props.marginTop });
  if (props.borderColor !== void 0)
    Object.assign(set, { borderColor: props.borderColor });
  if (props.borderWidth !== void 0)
    Object.assign(set, { borderWidth: props.borderWidth });
  if (props.isMuted !== void 0)
    Object.assign(set, { isMuted: props.isMuted });
  return set;
}, hasMarkerAction = (item) => item.onClick !== void 0 || item.href !== void 0 && item.href !== "", SHADOW_FILL = "black", MARKER_BORDER = "var(--chart-marker-border)", FAN_RADIUS = 50, FAN_ANGLE = 160, ICON_DY = 1;
function eventMarker({ id, mi, groups, set }) {
  let size = set.size ?? 28, showLines = set.showLines !== !1, { maxFanned } = set, r = size / 2, icon = (x, y, v) => ({
    kind: "label",
    key: `${id}:icon`,
    x,
    y,
    text: Predicate10.isString(v) || Predicate10.isNumber(v) ? String(v) : "",
    anchor: "middle",
    baseline: "middle",
    fontSize: size * 0.5,
    style: { fill: "var(--chart-marker-foreground)" }
  }), disc = (x, y, color) => ({
    kind: "dot",
    key: `${id}:disc`,
    x,
    y,
    radius: r,
    style: {
      fill: color ?? "var(--chart-marker-background)",
      stroke: set.borderColor ?? MARKER_BORDER,
      strokeWidth: set.borderWidth ?? 1.5
    }
  }), shadows = (key) => [1, 2].map((layer) => ({
    kind: "dot",
    key: `${key}:sh${layer}`,
    className: `bkm-evt-sh bkm-evt-sh${layer}`,
    x: 0,
    y: 0,
    radius: r - (layer === 1 ? 3 : 4),
    style: { fill: SHADOW_FILL }
  })), fanItem = (key, k, a, it, gi) => {
    let itemKey = `${key}:item${k}`, discNodes = [
      ...shadows(itemKey),
      { ...disc(0, 0, it.color), key: `${itemKey}:disc`, className: "bkm-evt-item-disc" },
      { ...icon(0, ICON_DY, it.icon), key: `${itemKey}:icon` }
    ], hasAction = hasMarkerAction(it), press = {
      kind: "group",
      key: `${itemKey}:press`,
      className: `bkm-evt-act bkm-evt-act-${mi}-${gi}-${k}`,
      children: discNodes
    };
    return {
      kind: "group",
      key: itemKey,
      className: "bkm-evt-item",
      children: [
        {
          kind: "group",
          key: `${itemKey}:at`,
          translateX: Math.cos(a) * FAN_RADIUS,
          translateY: Math.sin(a) * FAN_RADIUS,
          children: hasAction ? [press] : discNodes
        }
      ]
    };
  }, badge = (key, n) => {
    let bx = r + 2;
    return {
      kind: "group",
      key: `${key}:badge`,
      className: "bkm-evt-badge",
      children: [
        {
          kind: "dot",
          key: `${key}:badge-disc`,
          x: bx,
          y: -bx,
          radius: 9,
          style: { fill: "var(--chart-marker-badge-background)" }
        },
        {
          kind: "label",
          key: `${key}:badge-count`,
          x: bx,
          y: -bx,
          text: String(n),
          anchor: "middle",
          baseline: "middle",
          fontSize: 11,
          fontWeight: 600,
          style: { fill: "var(--chart-marker-badge-foreground)" }
        }
      ]
    };
  }, groupScene = (g, gi, x, chart) => {
    let key = `${id}:g${gi}`, n = g.items.length, first = g.items.at(0), children = [];
    if (showLines)
      children.push({
        kind: "rule",
        key: `${key}:rule`,
        className: "bkm-evt-rule",
        x1: 0,
        x2: 0,
        y1: r + 4,
        y2: chart.height + 8,
        style: {
          stroke: MARKER_BORDER,
          strokeOpacity: 0.6,
          strokeWidth: 1,
          strokeDasharray: "4 4",
          lineCap: "round"
        }
      });
    let body = [
      {
        kind: "dot",
        key: `${key}:shadow`,
        x: 0,
        y: 2,
        radius: r,
        style: { fill: SHADOW_FILL, fillOpacity: 0.15 }
      },
      { ...disc(0, 0, first?.color), key: `${key}:disc` },
      { ...icon(0, ICON_DY, first?.icon), key: `${key}:icon` }
    ];
    if (n > 1)
      body.push(badge(key, n));
    let bodyGroup = {
      kind: "group",
      key: `${key}:body`,
      className: "bkm-evt-body",
      children: body
    }, restBody = set.isMuted === !0 ? { kind: "group", key: `${key}:muted`, style: { opacity: 0.4 }, children: [bodyGroup] } : bodyGroup;
    if (children.push(restBody, {
      kind: "rect",
      key: `${key}:hit`,
      className: n === 1 && first !== void 0 && hasMarkerAction(first) ? `bkm-evt-hit bkm-evt-act bkm-evt-act-${mi}-${gi}-0` : "bkm-evt-hit",
      x: -size * 0.75,
      y: -size,
      width: size * 1.5,
      height: size * 1.5,
      style: { fill: "transparent" }
    }), n > 1) {
      let fanned = maxFanned === void 0 ? g.items : g.items.slice(0, maxFanned), angleAt = (k) => (-90 - FAN_ANGLE / 2 + (fanned.length > 1 ? k * FAN_ANGLE / (fanned.length - 1) : 0)) * Math.PI / 180, fan = [
        {
          kind: "dot",
          key: `${key}:core`,
          className: "bkm-evt-core",
          x: 0,
          y: 0,
          radius: r / 2,
          style: { fill: MARKER_BORDER }
        },
        ...fanned.map((it, k) => fanItem(key, k, angleAt(k), it, gi))
      ];
      children.push({
        kind: "group",
        key: `${key}:fan`,
        translateX: (set.marginLeft ?? chart.x) - chart.x,
        translateY: (set.marginTop ?? chart.y) - chart.y,
        children: fan
      });
    }
    let openSuffix = set.forceOpen === !0 ? " bkm-evt-open" : "";
    return {
      kind: "group",
      key,
      className: n > 1 ? `bkm-evt bkm-evt-cluster${openSuffix}` : "bkm-evt",
      ariaHidden: !0,
      translateX: x,
      translateY: chart.y - 8,
      children
    };
  };
  return decorative6(createMark7(() => ({
    id,
    channels: {},
    render: ({ scales, chart }) => {
      let nodes = groups.flatMap((g, gi) => {
        let x = scales.x?.map(g.date) ?? Number.NaN;
        return Number.isFinite(x) ? [groupScene(g, gi, x, chart)] : [];
      });
      return {
        nodes: [{ kind: "group", key: id, ariaHidden: !0, children: nodes }],
        points: []
      };
    }
  })));
}
function eventMarkerMarks(children) {
  return markerSets(children).map((set, mi) => {
    let groups = groupMarkerItems(set.items).flatMap((items) => {
      let first = items.at(0);
      return first === void 0 ? [] : [{ date: first.date, items }];
    });
    return eventMarker({ id: `evtmarker:${mi}`, mi, groups, set });
  });
}

// effect-ui/chart-core/cartesian/skeleton.ts
import { DateTime as DateTime8, Schema as Schema6 } from "effect";
var generateChartSkeletonData = function(options = {}) {
  let key = options.dataKey ?? "value", baseDate = options.baseDate ?? DateTime8.toDateUtc(DateTime8.makeUnsafe("2025-01-01"));
  return Array.from({ length: options.pointCount ?? 7 }, (_, index) => {
    let date = DateTime8.toDateUtc(DateTime8.makeUnsafe(baseDate.getTime()));
    return date.setDate(baseDate.getDate() + index), { date, [key]: Math.round(110 + Math.sin(index * 1.15) * 36 + index * 9) };
  });
}, SkeletonRow = Schema6.Struct({ date: Schema6.DateFromString, value: Schema6.Finite });

// effect-ui/chart-core/cartesian/background.ts
import { createMark as createMark8 } from "@tanstack/charts";
var activeBackground = function(children) {
  let props = children.find((child) => child.kind === "background")?.props;
  return props?.showFill !== !1 && props?.pattern !== "none" ? props : void 0;
};
var backgroundCss = function(scope, children) {
  let props = activeBackground(children);
  if (props === void 0)
    return "";
  let horizontal = fadeEdge(props.fadeHorizontal, props.fadeHorizontalLength), vertical = fadeEdge(props.fadeVertical, props.fadeVerticalLength);
  return `${scope} .bkm-bg{--bkm-bg-h:${horizontal}%;--bkm-bg-v:${vertical}%}`;
}, BACKGROUND_PATTERN_ID = "chart-background", fadeEdge = (on = !0, length = 10) => on ? Math.min(45, Math.max(0, length)) : 0;
function backgroundMarks(children, uid) {
  let props = activeBackground(children);
  if (props === void 0)
    return [];
  let fill = `url(#${scopedPatternId(uid, BACKGROUND_PATTERN_ID)})`;
  return [
    createMark8(() => ({
      id: "background-fill",
      channels: {},
      render: ({ chart }) => ({
        nodes: [
          {
            kind: "group",
            key: "background:fill",
            className: "bkm-bg",
            ariaHidden: !0,
            translateX: chart.x,
            translateY: chart.y,
            children: [
              {
                kind: "rect",
                key: "background:rect",
                x: 0,
                y: 0,
                width: chart.width,
                height: chart.height,
                style: { fill, opacity: props.opacity ?? 1 }
              }
            ]
          }
        ],
        points: []
      })
    }))
  ];
}

// effect-ui/chart-core/cartesian/segment-marks.ts
import { Match as Match2, SchemaGetter } from "effect";
import { rect as rect3, ruleX as ruleX2 } from "@tanstack/charts";
import { decorative as decorative7 } from "@tanstack/charts/mark/decorative";
var readSegmentProps = function(children) {
  return {
    background: children.find((child) => child.kind === "segmentBackground")?.props,
    lines: [
      children.find((child) => child.kind === "segmentLineFrom")?.props,
      children.find((child) => child.kind === "segmentLineTo")?.props
    ]
  };
}, resolveSegmentProps = function(children, domain) {
  let props = readSegmentProps(children);
  return (domain.explicit || domain.count > 0 && (domain.first === domain.last || Number.isFinite(domain.first))) && hasSegments(props) ? props : null;
}, segmentDate = Match2.value(SchemaGetter.Date()).pipe(Match2.tag("Transform", (getter) => getter.transform), Match2.orElse(() => {
  throw Error("Effect Date conversion requires a synchronous Transform");
})), hasSegments = (props) => Boolean(props.background) || props.lines.some(Boolean);
function gradientRule(line, index, perPx, { uid, xDomain, yDomain: [lo, hi], gradients }) {
  let color = line.stroke ?? "var(--chart-segment-line)", id = `${uid}-segment-line-${index}`, half = (line.strokeWidth ?? 1) / 2 * perPx;
  return gradients.push({
    id,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 1,
    stops: [0, 0.1, 0.9, 1].map((offset) => ({
      offset,
      color,
      opacity: offset === 0 || offset === 1 ? 0 : 1
    }))
  }), decorative7(rect3([xDomain[0]], {
    x1: (date) => segmentDate(date.getTime() - half),
    x2: (date) => segmentDate(date.getTime() + half),
    y1: () => lo,
    y2: () => hi,
    id: `segment-edge-${index}`,
    key: () => `segment:edge:${index}`,
    fill: `url(#${id})`
  }));
}
function plainRule(line, index, { xDomain, yDomain: [lo, hi] }) {
  let options = {
    x: (date) => date,
    y1: () => lo,
    y2: () => hi,
    id: `segment-edge-${index}`,
    key: () => `segment:edge:${index}`,
    stroke: line.stroke ?? "var(--chart-segment-line)",
    strokeWidth: line.strokeWidth ?? 1
  };
  return decorative7(ruleX2([xDomain[0]], (line.variant ?? "dashed") === "dashed" ? { ...options, strokeDasharray: "4 4" } : options));
}
function segmentMarks(props, context) {
  let {
    xDomain,
    yDomain: [lo, hi],
    plotWidth
  } = context, { background } = props, band = background === void 0 ? [] : [
    decorative7(rect3([xDomain], {
      x1: (domain) => domain[0],
      x2: (domain) => domain[1],
      y1: () => lo,
      y2: () => hi,
      id: "segment-band",
      key: () => "segment:band",
      fill: background.fill ?? "var(--chart-segment-background)"
    }))
  ], perPx = plotWidth > 0 ? (xDomain[1].getTime() - xDomain[0].getTime()) / plotWidth : 0, lines = props.lines.flatMap((line, index) => {
    if (line === void 0)
      return [];
    if (line.variant === "gradient" && perPx > 0)
      return [gradientRule(line, index, perPx, context)];
    return [plainRule(line, index, context)];
  });
  return [...band, ...lines];
}

// effect-ui/chart-core/cartesian/definition.ts
import { Predicate as Predicate11, DateTime as DateTime9 } from "effect";
import { defineChart as defineChart2, areaY as importedArea, lineY as importedLine } from "@tanstack/charts";
import { decorative as decorative8 } from "@tanstack/charts/mark/decorative";

// effect-ui/chart-core/cartesian/decimate.ts
var decimateTimeSeries = function(data, maxPoints, valueKeys = []) {
  let len = data.length;
  if (maxPoints >= len || maxPoints < 3)
    return;
  let y = (index) => {
    let point = data[index];
    if (point === void 0)
      return index;
    if (valueKeys.length === 0)
      return Object.values(point).find(isNumber) ?? index;
    let values = valueKeys.flatMap((key) => {
      let value = point[key];
      return isNumber(value) ? [value] : [];
    });
    return values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : index;
  }, bucketSize = (len - 2) / (maxPoints - 2), picked = [0], previous = 0;
  for (let i = 0;i < maxPoints - 2; i += 1) {
    let rangeStart = Math.floor((i + 1) * bucketSize) + 1, rangeEnd = Math.min(Math.floor((i + 2) * bucketSize) + 1, len - 1), next = nextAverage(len, rangeStart, Math.min(Math.floor((i + 3) * bucketSize) + 1, len), y), ay = y(previous), maxArea = -1, maxIndex = rangeStart;
    for (let j = rangeStart;j < rangeEnd; j += 1) {
      let area = Math.abs((previous - next.x) * (y(j) - ay) - (previous - j) * (next.y - ay)) * 0.5;
      if (area > maxArea)
        maxArea = area, maxIndex = j;
    }
    picked.push(maxIndex), previous = maxIndex;
  }
  return picked.push(len - 1), {
    indices: picked,
    rows: picked.flatMap((index) => {
      let row = data[index];
      return row === void 0 ? [] : [row];
    })
  };
}, rowSets = function(input) {
  let { data, x, xDomain, innerWidth } = input, rows = visibleRows(data, x, xDomain);
  if (innerWidth === void 0 || innerWidth <= 0)
    return { rows, drawRows: rows, pathRows: data };
  let keys = input.valueKeys, sample = decimateTimeSeries(data, maxRenderPointsForWidth(innerWidth), keys), decimated = sample?.rows ?? data, drawRows = visibleRows(decimated, x, xDomain), result = { rows, drawRows, pathRows: xDomain ? decimated : drawRows };
  return sample === void 0 ? result : { ...result, pathIndices: sample.indices };
}, preserveGapRows = function(data, sampled, indices, valueOf) {
  if (indices === void 0)
    return sampled;
  let retained, previousDefined;
  for (let [index, row] of data.entries()) {
    let defined = Number.isFinite(valueOf(row));
    if (previousDefined !== void 0 && defined !== previousDefined)
      retained ??= new Set(indices), retained.add(index - 1), retained.add(index);
    previousDefined = defined;
  }
  return retained === void 0 ? sampled : [...retained].toSorted((a, b) => a - b).flatMap((index) => {
    let row = data[index];
    return row === void 0 ? [] : [row];
  });
}, maxRenderPointsForWidth = function(innerWidth) {
  return Math.max(64, Math.ceil(innerWidth * 1.5));
}, nextAverage = function(len, from, to, y) {
  if (to <= from)
    return { x: len - 1, y: y(len - 1) };
  let sumX = 0, sumY = 0;
  for (let j = from;j < to; j += 1)
    sumX += j, sumY += y(j);
  return { x: sumX / (to - from), y: sumY / (to - from) };
};

// effect-ui/chart-core/cartesian/definition.ts
import { scaleLinear as scaleLinear9, scaleTime, scaleUtc as scaleUtc4 } from "d3-scale";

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

// effect-ui/chart-core/cartesian/series-fade.ts
function addFadeGradient(id, fade, { left, width, resources }, color) {
  resources.nodes.push({
    tag: "linearGradient",
    attributes: { id, gradientUnits: "userSpaceOnUse", x1: left, x2: left + width, y1: 0, y2: 0 },
    children: [
      { offset: 0, opacity: fade === "right" ? 1 : 0 },
      { offset: 0.15, opacity: 1 },
      { offset: 0.85, opacity: 1 },
      { offset: 1, opacity: fade === "left" ? 1 : 0 }
    ].map(({ offset, opacity }) => ({
      tag: "stop",
      attributes: { offset, "stop-color": color, "stop-opacity": opacity }
    }))
  });
}
function fadeStroke(key, fade, plot, color) {
  let id = guideResourceId(key) + "-stroke";
  return addFadeGradient(id, fade, plot, color), `url(#${id})`;
}
function signFadeMask(key, fade, plot, bleed) {
  let { left, top, width, height, resources } = plot, paint = guideResourceId(key), gradient = paint + "-fade", mask = paint + "-mask", bounds = {
    x: left - bleed,
    y: top - bleed,
    width: width + 2 * bleed,
    height: height + 2 * bleed
  };
  return addFadeGradient(gradient, fade, plot, "white"), resources.nodes.push({
    tag: "mask",
    attributes: { id: mask, maskUnits: "userSpaceOnUse", ...bounds },
    children: [{ tag: "rect", attributes: { ...bounds, fill: `url(#${gradient})` } }]
  }), resources.css.push(`.${paint}{mask:url(#${mask})}`), paint;
}
function maskLine(mark, paint) {
  return {
    ...mark,
    initialize(context) {
      let initialized = mark.initialize(context);
      return {
        ...initialized,
        render(context) {
          let scene = initialized.render(context);
          return {
            ...scene,
            nodes: scene.nodes.map((node) => ({
              ...node,
              className: [node.className, paint].filter(Boolean).join(" ")
            }))
          };
        }
      };
    }
  };
}

// effect-ui/chart-core/cartesian/series-marks.ts
import { dot as dot3 } from "@tanstack/charts";
import { d3Curve as d3Curve2 } from "@tanstack/charts/d3/shape";
var areaFill = function(ctx, area) {
  if (isGradientRef(area.fill))
    return area.fill;
  if (area.pattern)
    return area.pattern.color;
  let id = `${ctx.input.uid}-area-${area.index}`, span = Math.min(1, Math.max(0.01, area.gradientSpan));
  return ctx.state.gradients.push({
    id,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 1,
    stops: [
      { offset: 0, color: area.fill, opacity: area.fillOpacity },
      { offset: span, color: area.fill, opacity: area.gradientToOpacity ?? 0 },
      ...span < 1 ? [{ offset: 1, color: area.fill, opacity: area.gradientToOpacity ?? 0 }] : []
    ]
  }), `url(#${id})`;
}, pushAreaFill = function(ctx, s, area) {
  let curve = d3Curve2(s.curve), baseline = ctx.yDomains.get(s.yAxisId)?.[0] ?? 0, fill = areaFill(ctx, area);
  if (pushDecorative(ctx.state.marks, ctx.wrap(ctx.areaY(ctx.rows, {
    id: `${s.id}:fill${fadeSuffix(area.fadeEdges)}`,
    ...yScaleOf(s),
    x: ctx.xAccessor,
    y1: baseline,
    y2: (d) => ctx.valueOf(d, s),
    fill,
    fillOpacity: 1,
    curve,
    key: ctx.keyOf
  }), "a")), s.kind !== "pattern")
    ctx.state.hoverDim.push({
      select: `g${keyStarts(`${keyAttr(s.id)}:fill`)}`,
      opacity: dimOpacityOf(s),
      series: s.index,
      legendOpacity: dimOpacityOf(s)
    });
}, profitLossStroke = function(ctx, s) {
  let { profitLoss } = s;
  if (!profitLoss)
    return { stroke: s.stroke, plOpacity: 1 };
  let { state, input } = ctx, hoveredSign = input.profitLossHovered ?? null, signOpacity = (sign) => hoveredSign !== null && hoveredSign !== sign ? 0.25 : 1, { POSITIVE_INFINITY: lo, NEGATIVE_INFINITY: hi } = Number;
  for (let row of ctx.rows) {
    let v = ctx.valueOf(row, s);
    if (Number.isFinite(v))
      lo = Math.min(lo, v), hi = Math.max(hi, v);
  }
  let lineGroup = `g${keyStarts(`${keyAttr(s.id)}:`)}:not(${keyStarts(`${keyAttr(s.id)}:hl`)}):not(${keyStarts(`${keyAttr(s.id)}:fill`)}):not(${keyIs(`${keyAttr(s.id)}:dot`)})`;
  if (hi <= 0)
    return state.plRules.push({ kind: "dim", select: lineGroup, sign: 1 }), { stroke: profitLoss.negative, plOpacity: signOpacity(1) };
  if (lo >= 0)
    return state.plRules.push({ kind: "dim", select: lineGroup, sign: 0 }), { stroke: profitLoss.positive, plOpacity: signOpacity(0) };
  let id = `${input.uid}-pl-${s.index}`, zero = hi / (hi - lo);
  return state.gradients.push({
    id,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 1,
    stops: [
      { offset: 0, color: profitLoss.positive, opacity: signOpacity(0) },
      { offset: zero, color: profitLoss.positive, opacity: signOpacity(0) },
      { offset: zero, color: profitLoss.negative, opacity: signOpacity(1) },
      { offset: 1, color: profitLoss.negative, opacity: signOpacity(1) }
    ]
  }), state.plRules.push({ kind: "stops", gradient: id }), { stroke: `url(#${id})`, plOpacity: 1 };
}, dashedAt = function(ctx, s) {
  return s.dashFromIndex !== void 0 && s.dashFromIndex > 0 && s.dashFromIndex < ctx.input.data.length ? s.dashFromIndex : void 0;
}, splitAtDash = function(ctx, dashAt) {
  let { data } = ctx.input;
  if (!ctx.focusRows)
    return { head: data.slice(0, dashAt + 1), tail: data.slice(dashAt) };
  let row = data[dashAt], at = row === void 0 ? Number.NaN : ctx.keyOf(row);
  return {
    head: ctx.rows.filter((r) => ctx.keyOf(r) <= at),
    tail: ctx.rows.filter((r) => ctx.keyOf(r) >= at)
  };
}, pushLine = function(ctx, s) {
  let { input, rows, state } = ctx, curve = d3Curve2(s.curve), yValue = (d) => ctx.valueOf(d, s), { stroke, plOpacity } = profitLossStroke(ctx, s), lineId = `${input.uid}-line-${s.kind}-${s.index}`, paint = s.profitLoss || s.fadeEdges === !1 ? stroke : fadeStroke(lineId, s.fadeEdges, ctx.plot, stroke), dashAt = dashedAt(ctx, s), common = {
    ...yScaleOf(s),
    x: ctx.xAccessor,
    y: yValue,
    z: () => s.dataKey,
    key: ctx.keyOf,
    strokeWidth: s.strokeWidth,
    curve,
    strokeOpacity: plOpacity
  }, mask = s.profitLoss && s.fadeEdges !== !1 ? signFadeMask(lineId, s.fadeEdges, ctx.plot, s.strokeWidth * 4) : void 0;
  state.hoverDim.push({
    select: `g${keyStarts(`${keyAttr(s.id)}:`)}:not(${keyStarts(`${keyAttr(s.id)}:hl`)}):not(${keyStarts(`${keyAttr(s.id)}:fill`)}):not(${keyIs(`${keyAttr(s.id)}:dot`)}):not(${keyStarts(`${keyAttr(s.id)}:active-`)}):not(${keyHas(":marker")})`,
    opacity: dimOpacityOf(s),
    series: s.index,
    legendOpacity: dimOpacityOf(s)
  });
  let pushLineMark = (mark) => {
    let line = ctx.wrap(mask === void 0 ? mark : maskLine(mark, mask), "l");
    if (ctx.focusRows === void 0)
      state.marks.push(line);
    else
      pushDecorative(state.marks, line);
  };
  if (dashAt === void 0)
    pushLineMark(ctx.lineY(rows, { id: s.id, ...common, stroke: paint }));
  else {
    let { head, tail } = splitAtDash(ctx, dashAt);
    pushLineMark(ctx.lineY(head, { id: s.id, ...common, stroke: paint })), pushLineMark(ctx.lineY(tail, {
      id: `${s.id}:tail`,
      ...common,
      stroke: paint,
      strokeDasharray: s.dashArray.replace(",", " ")
    }));
  }
  if (ctx.focusRows !== void 0)
    state.marks.push(ctx.wrap(ctx.lineY(ctx.focusRows, {
      id: `${s.id}:focus`,
      ...common,
      stroke: "transparent",
      strokeOpacity: 0,
      strokeWidth: 0
    }), "l"));
  if (s.loading && s.loading.style !== "sweep")
    pushDecorative(state.marks, ctx.wrap(ctx.lineY(rows, {
      id: `${s.id}:loading`,
      ...common,
      stroke: s.loading.stroke,
      strokeOpacity: 1
    }), "l"));
  return dashAt;
}, pushPointMarkers = function(ctx, s) {
  let { markerRows: rows, state } = ctx, mk = s.marker;
  state.hoverDim.push({
    select: `g${keyStarts(`${keyAttr(s.id)}:marker`)}`,
    opacity: mk.fadeOnHover ? mk.inactiveOpacity : 1,
    series: s.index,
    legendOpacity: mk.fadeOnHover ? mk.inactiveOpacity : 1,
    marker: {
      opacity: mk.fadeOnHover ? mk.inactiveOpacity : 1,
      blur: mk.fadeOnHover ? mk.inactiveBlur : 0,
      enterBlur: mk.enterBlur,
      animate: mk.animate
    }
  });
  let r = mk.radius, xy = {
    ...yScaleOf(s),
    x: ctx.xAccessor,
    y: (d) => ctx.valueOf(d, s),
    key: ctx.keyOf
  };
  for (let index = 0;index < rows.length; index += 1) {
    let row = rows[index];
    if (row === void 0)
      continue;
    let part = [row], marker = (mark) => ctx.wrap(mark, "marker");
    if (mk.outlineWidth > 0) {
      let ringOuter = mk.strokeWidth > 0 ? r + mk.ringGap + mk.strokeWidth : r;
      pushDecorative(state.marks, marker(dot3(part, {
        ...xy,
        id: `${s.id}:marker-out:${index}`,
        r: ringOuter + mk.outlineWidth / 2,
        fill: "none",
        stroke: mk.outlineColor,
        strokeWidth: mk.outlineWidth
      })));
    }
    if (mk.strokeWidth > 0)
      pushDecorative(state.marks, marker(dot3(part, {
        ...xy,
        id: `${s.id}:marker-ring:${index}`,
        r: r + mk.ringGap + mk.strokeWidth / 2,
        fill: "none",
        stroke: mk.stroke,
        strokeWidth: mk.strokeWidth
      })));
    pushDecorative(state.marks, marker(dot3(part, { ...xy, id: `${s.id}:marker:${index}`, r, fill: mk.fill })));
  }
}, pushHighlight = function(ctx, s, dashAt) {
  let hlRows = dashAt === void 0 ? ctx.rows : ctx.input.data.slice(0, dashAt + 1);
  ctx.state.hoverHighlights.push({ select: `path${keyStarts(`${keyAttr(s.id)}:hl`)}` });
  let yScale = yScaleOf(s), curve = d3Curve2(s.curve);
  pushDecorative(ctx.state.marks, ctx.wrap(ctx.lineY(hlRows, {
    id: `${s.id}:hl`,
    ...yScale,
    x: ctx.xAccessor,
    y: (d) => ctx.valueOf(d, s),
    key: ctx.keyOf,
    stroke: s.stroke,
    strokeWidth: s.strokeWidth,
    curve
  }), "l"));
}, pushSeriesMarks = function(input) {
  for (let s of input.input.series) {
    let ctx = s.kind === "line" ? input : {
      ...input,
      rows: preserveGapRows(input.input.data, input.rows, input.pathIndices, (row) => input.valueOf(row, s))
    };
    if (isAreaLike(s))
      pushAreaFill(ctx, s, s);
    if (!drawsLine(s))
      continue;
    let dashAt = pushLine(ctx, s);
    if (s.showMarkers)
      pushPointMarkers(ctx, s);
    if (drawsHighlight(s))
      pushHighlight(ctx, s, dashAt);
  }
}, fadeSuffix = function(fadeEdges) {
  if (fadeEdges === !1)
    return "";
  if (fadeEdges === "left")
    return ":fade-left";
  return fadeEdges === "right" ? ":fade-right" : ":fade";
}, isGradientRef = (paint) => paint.startsWith("url("), dimOpacityOf = (s) => {
  if (!s.showHighlight)
    return 1;
  return s.kind === "area" ? 0.6 : 0.3;
}, isAreaLike = (s) => s.kind === "area" || s.kind === "pattern", drawsLine = (s) => !isAreaLike(s) || s.kind !== "pattern" && s.showLine, drawsHighlight = (s) => drawsLine(s) && s.showHighlight && !s.profitLoss;

// effect-ui/chart-core/cartesian/definition.ts
var requireTimeSeriesLayers = function(children) {
  for (let child of children)
    if (child.kind === "candlestick" || child.kind === "scatter")
      throw TypeError(`Cartesian ${child.kind} requires its family compiler`);
}, buildTimeSeriesDefinition = function(data, options) {
  let margin = { top: 40, right: 40, bottom: 40, left: 40, ...options.margin };
  requireTimeSeriesLayers(options.children);
  let projections = projectionExtents(options.children), series = resolveSeries(options.children, options.chartLoading), xAxis = options.children.find((child) => child.kind === "xAxis")?.props, yAxes = options.children.filter((child) => child.kind === "yAxis").map((child) => child.props), gridCarrier = options.children.find((child) => child.kind === "grid")?.props, grid = (options.gridLoading ?? options.chartLoading) === !0 ? loadingGridProps(gridCarrier) : gridCarrier, rows = visibleRows(data, options.x, options.xDomain), skeletonKey = series.find((item) => item.kind !== "pattern")?.dataKey, emptySkeleton = emptySkeletonRows(data.length, options.skeletonRows, skeletonKey), valueOf = (row, item) => options.skeletonRows === !0 && item.dataKey === skeletonKey ? Math.round(95 + Math.sin(data.indexOf(row) * 1.05) * 28 + data.indexOf(row) * 7) : seriesValueOf(item.kind)(row[item.dataKey]), values = seriesYValues(rows, emptySkeleton, series, valueOf);
  for (let [axis, bandValues] of guideBandValues(options.children, rows))
    values.set(axis, [...values.get(axis) ?? [], ...bandValues]);
  let references = options.children.flatMap((child, position) => child.kind === "referenceArea" ? [{ props: child.props, position }] : []), referenceValues = references.flatMap(({ props }) => [props.y1, props.y2].filter((value) => value !== void 0)), fixed = fixedYDomains(yAxes, options.yDomain), { targetY, yDomains: targetDomains } = timeSeriesYDomains(values, [...options.extraYValues ?? [], ...referenceValues], projections.yValues, options.yDomainFrom, fixed), yDomains = options.domainFrame?.resolve(targetY, fixed) ?? targetDomains, times = [
    ...data.map((row) => options.x(row).getTime()),
    ...projections.xValues.map((value) => value.getTime()),
    ...emptySkeleton.map((row) => toDate(row.date).getTime())
  ], first = times.length === 0 ? 0 : Math.min(...times), last = times.length === 0 ? 1 : Math.max(...times), xDomain = options.xDomain ?? [
    date2(first === last ? first - 43200000 : first),
    date2(first === last ? last + 43200000 : last)
  ], segmentProps = resolveSegmentProps(options.children, {
    explicit: options.xDomain !== void 0,
    count: times.length,
    first,
    last
  }), segments = segmentProps !== null, formatX = xAxis?.formatValue ?? ((value) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(value)), plotSize = { innerWidth: 0, innerHeight: 0 }, chart = ({
    width,
    height
  }) => {
    plotSize = {
      innerWidth: width - margin.left - margin.right,
      innerHeight: height - margin.top - margin.bottom
    };
    let primaryAxis = yAxes.find((axis) => axisId(axis.yAxisId) === DEFAULT_Y_AXIS_ID), primaryDomain = yDomains.get(DEFAULT_Y_AXIS_ID) ?? [0, 100], rowGuides = gridRowGuides(grid, scaleLinear9().domain(primaryDomain), primaryAxis !== void 0, primaryAxis?.numTicks), wrap = createTimeSeriesWrap(options, plotSize, margin), guideResources = { nodes: [], css: [] }, plot = {
      left: margin.left,
      top: margin.top,
      width: plotSize.innerWidth,
      height: plotSize.innerHeight,
      resources: guideResources
    }, state = {
      marks: [],
      gradients: userGradients(options.children.filter((child) => child.kind === "gradient")),
      hoverDim: [],
      hoverHighlights: [],
      plRules: []
    }, rowInput = {
      data,
      x: options.x,
      innerWidth: plotSize.innerWidth,
      valueKeys: series.map((item) => item.dataKey)
    }, drawingRows = rowSets(options.xDomain === void 0 ? rowInput : { ...rowInput, xDomain: options.xDomain });
    if (emptySkeleton.length === 0) {
      let context = {
        wrap,
        valueOf,
        input: { data, uid: options.id, series },
        rows: drawingRows.pathRows,
        pathIndices: drawingRows.pathIndices,
        markerRows: drawingRows.rows,
        yDomains,
        plot,
        xAccessor: options.x,
        keyOf: (row) => options.x(row).getTime(),
        lineY: importedLine,
        areaY: importedArea,
        state
      };
      pushSeriesMarks(drawingRows.pathRows === drawingRows.rows ? context : { ...context, focusRows: drawingRows.rows });
    }
    let skeletonState = {
      marks: [],
      gradients: state.gradients,
      hoverDim: [],
      hoverHighlights: [],
      plRules: []
    };
    if (emptySkeleton.length > 0)
      pushSeriesMarks({
        wrap,
        valueOf: (row, item) => toNumber(row[item.dataKey]),
        input: { data: emptySkeleton, uid: options.id, series },
        rows: emptySkeleton,
        markerRows: emptySkeleton,
        yDomains,
        plot,
        xAccessor: (row) => toDate(row.date),
        keyOf: (row) => toDate(row.date).getTime(),
        lineY: importedLine,
        areaY: importedArea,
        state: skeletonState
      });
    let firstSeries = options.children.findIndex((child) => child.kind === "line" || child.kind === "area" || child.kind === "patternArea"), referenceBoundary = firstSeries === -1 ? Number.POSITIVE_INFINITY : firstSeries, referenceMarks = references.map((child, index) => ({
      before: child.position < referenceBoundary,
      marks: referenceAreaMarks(child.props, {
        index,
        uid: options.id,
        xDomain,
        yDomain: yDomains.get(DEFAULT_Y_AXIS_ID) ?? [0, 100]
      })
    })), guides = {
      id: options.id,
      data,
      x: options.x,
      xDomain,
      yDomains,
      hasColumns: options.hasColumns,
      left: margin.left,
      top: margin.top,
      width: plotSize.innerWidth,
      height: plotSize.innerHeight,
      gradients: state.gradients,
      resources: guideResources
    }, marks = [
      ...backgroundMarks(options.children, options.id),
      ...rowGuides.marks,
      ...gridColumnGuides(grid, scaleTime().domain(xDomain)),
      ...referenceMarks.filter((entry) => entry.before).flatMap((entry) => entry.marks),
      ...guideMarks(options.children, guides, "under"),
      ...bandFocusMarks(options.children, data, options.x),
      ...state.marks,
      ...referenceMarks.filter((entry) => !entry.before).flatMap((entry) => entry.marks),
      ...projectionMarks(options.children, {
        uid: options.id,
        xDomain,
        innerWidth: plotSize.innerWidth,
        gradients: state.gradients,
        wrap
      }),
      ...terminalMarks(options.children, data, options.x),
      ...guideMarks(options.children, guides, "over"),
      ...eventMarkerMarks(options.children),
      ...options.extraMarks?.({
        ...plotSize,
        xDomain,
        yDomain: yDomains.get(DEFAULT_Y_AXIS_ID) ?? [0, 100]
      }).map((mark) => wrap(mark, "extra")) ?? [],
      ...segments ? segmentMarks(segmentProps, {
        uid: options.id,
        xDomain,
        yDomain: primaryDomain,
        plotWidth: plotSize.innerWidth,
        gradients: state.gradients
      }) : [],
      ...skeletonState.marks.map((mark) => decorative8(mark))
    ], { scales, primaryY } = timeSeriesYScales(yDomains, yAxes, rowGuides, grid), ticks = timeSeriesTicks(rows, options.x, xAxis, xDomain, options.xDomain, projections.xValues.length > 0), xScale = timeSeriesXScale(xAxis, xDomain, ticks, formatX, plotSize.innerHeight, options.xDomain !== void 0);
    if (options.onBuilt !== void 0) {
      let extra = options.extraDots === void 0 && !options.children.some((child) => child.kind === "band") ? void 0 : {
        extraDots: [
          ...bandOverlayDots(options.children),
          ...options.extraDots?.({
            ...plotSize,
            xDomain,
            yDomain: yDomains.get(DEFAULT_Y_AXIS_ID) ?? [0, 100]
          }) ?? []
        ]
      }, snapshot = {
        guideResources,
        resourceCss: backgroundCss(cartesianCssScope(options.id).selector, options.children),
        width,
        height,
        ...plotSize,
        margin,
        domains: { x: xDomain, y: Object.fromEntries(yDomains) },
        targetY,
        series,
        rows,
        gridAttrs: gridHostAttrs(grid),
        tickTimes: "values" in ticks ? ticks.values.map((value) => value.getTime()) : scaleUtc4().domain(xDomain).ticks(ticks.count).map((value) => value.getTime()),
        hover: {
          dim: state.hoverDim,
          highlights: state.hoverHighlights,
          pl: state.plRules,
          times: rows.map((row) => options.x(row).getTime()),
          plSigns: rows.map((row) => {
            let item = series.find((candidate) => candidate.profitLoss !== void 0), value = item === void 0 ? void 0 : row[item.dataKey];
            if (!Predicate11.isNumber(value))
              return null;
            return value >= 0 ? 0 : 1;
          }),
          segmentLeft: segments ? margin.left : null,
          bandClip: `${options.id}-hlband`
        }
      };
      options.onBuilt(extra === void 0 ? snapshot : { ...extra, ...snapshot });
    }
    return {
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
      margin,
      marks,
      gradients: state.gradients,
      clip: !1,
      scales: {
        ...scales,
        x: xScale,
        y: primaryY ?? { scale: scaleLinear9().domain([0, 100]), axis: !1 }
      }
    };
  }, chartOptions = {
    focus: cartesianFocus(margin, () => plotSize),
    tooltip: options.tooltipExtension === void 0 ? !1 : {
      use: options.tooltipExtension,
      anchor: { x: "value", y: "plot-top" },
      offset: 16,
      sticky: !1,
      motion: tooltipBoxMotion(mergeTooltipCarriers(options.children), options.tooltipSpring)
    },
    focusRing: options.sourceHover === !0 ? !1 : {},
    maxFocusDistance: Number.POSITIVE_INFINITY,
    motion: timeSeriesMotion(options)
  };
  return defineChart2({ chart }, chartOptions);
}, date2 = (milliseconds) => DateTime9.toDateUtc(DateTime9.makeUnsafe(milliseconds)), emptySkeletonRows = (length, enabled, key) => length === 0 && enabled === !0 ? generateChartSkeletonData({ dataKey: key ?? "value" }) : [];

// effect-ui/chart-core/composed/definition.ts
var composedDefinition = function(id, props) {
  let children = props.children.filter((child) => child.kind !== "seriesBar"), bars = props.children.filter((child) => child.kind === "seriesBar").map(({ props: bar }) => ({
    dataKey: bar.dataKey,
    fill: bar.fill ?? "var(--chart-line-primary)",
    dotColor: bar.stroke ?? bar.fill ?? "var(--chart-line-primary)",
    radius: bar.radius ?? 0,
    animate: bar.animate !== !1,
    fadedOpacity: bar.fadedOpacity ?? 0.3
  })), order = [
    ...new Set(props.children.flatMap((child) => child.kind === "line" || child.kind === "area" || child.kind === "seriesBar" ? [child.props.dataKey] : []))
  ], tooltip = mergeTooltipCarriers(children);
  return (data, state, onBuilt, clock, tooltipExtension) => {
    let layout = (plot) => ({
      data,
      bars,
      xKey: props.xDataKey ?? "date",
      ...plot,
      xSpanMs: plot.xDomain[1].getTime() - plot.xDomain[0].getTime(),
      barGap: props.barGap ?? 4,
      stacked: props.stacked === !0,
      stackGap: props.stackGap ?? 0,
      animationDuration: state.configuration.animationDuration,
      entered: state.phaseClockReady,
      glide: state.updateStep === "glide",
      growingSince: () => Option5.getOrNull(state.phaseClockAt),
      clock,
      ...props.barSize === void 0 ? {} : { barSize: props.barSize },
      ...props.maxBarSize === void 0 ? {} : { maxBarSize: props.maxBarSize },
      dots: tooltip === void 0 || tooltip.showDots === !1 ? !1 : {
        radius: tooltip.dotSize ?? 5,
        strokeWidth: tooltip.dotStrokeWidth ?? 2,
        ...typeof tooltip.dotColor === "string" ? { color: tooltip.dotColor } : {}
      }
    });
    return buildTimeSeriesDefinition(data, {
      id,
      x: props.x ?? ((row) => toDate(row[props.xDataKey ?? "date"])),
      children,
      ...props.yDomain === void 0 ? {} : { yDomain: props.yDomain },
      tooltipSpring: useChartConfig(props.environment).tooltipSpring,
      ...props.margin === void 0 ? {} : { margin: props.margin },
      ...props.xDomain === void 0 ? {} : { xDomain: props.xDomain },
      wipeArmedAt: Option5.getOrNull(state.phaseClockAt),
      wipePadding: (innerWidth) => {
        let width = seriesBarWidth({
          innerWidth,
          dataLength: data.length,
          seriesCount: bars.length,
          gap: props.barGap ?? 4,
          stacked: props.stacked === !0,
          ...props.barSize === void 0 ? {} : { barSize: props.barSize },
          ...props.maxBarSize === void 0 ? {} : { maxBarSize: props.maxBarSize }
        });
        return bars.length === 0 ? 0 : Math.ceil((props.stacked === !0 || bars.length <= 1 ? width : bars.length * width + (bars.length - 1) * (props.barGap ?? 4)) / 2);
      },
      hasColumns: bars.length > 0,
      extraYValues: barYValues(data, bars.map((bar) => bar.dataKey), props.stacked === !0),
      extraMarks: (plot) => buildBarMarks(layout(plot)),
      extraDots: (plot) => buildBarDots(layout(plot)),
      skeletonRows: loadingFlags(state.phase).skeletonRows,
      chartLoading: loadingFlags(state.phase).chartLoading,
      gridLoading: loadingFlags(state.phase).gridLoading,
      animationDuration: state.configuration.animationDuration,
      wipe: state.configuration.status === "ready" ? {
        progress: state.configuration.animationDuration > 0 && !state.phaseClockReady ? 0 : 1,
        duration: state.configuration.animationDuration
      } : loadingWipe(state.phase, state.configuration.animationDuration),
      clock,
      sourceHover: !0,
      ...tooltip === void 0 || tooltipExtension === void 0 ? {} : { tooltipExtension },
      ...state.updateStep === "none" ? {} : { updateStep: state.updateStep },
      ...state.updateStep === "snap" ? { yDomainFrom: state.yDomainFrom } : {},
      onBuilt: (snapshot) => onBuilt({
        ...snapshot,
        resourceCss: (snapshot.resourceCss ?? "") + composedBarHoverCss(id, bars, order),
        hover: {
          ...snapshot.hover,
          dim: snapshot.hover.dim.map((rule) => {
            if (rule.series === void 0)
              return rule;
            let key = snapshot.series.find((series) => series.index === rule.series)?.dataKey, at = key === void 0 ? -1 : order.indexOf(key);
            return at < 0 ? rule : { ...rule, series: at };
          })
        }
      })
    });
  };
};

// effect-ui/chart-core/scatter/paint-runtime.ts
import { Match as Match3, Struct } from "effect";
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
  let fallback = Match3.value(role).pipe(Match3.when("disc", () => series.fill), Match3.when("ring", () => series.stroke), Match3.when("outline", () => series.outlineColor), Match3.exhaustive);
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
}, safe = (value) => Array.from(value, (unit) => unit.codePointAt(0)?.toString(16)).join("-"), scatterSeriesClass = (scope, index) => `bkm-scatter-series-${safe(scope)}-${index}`, scatterPointClass = (scope, series, row) => `bkm-scatter-frame-${safe(scope)}-${series}-${row}`, gradientId = (id, series, role) => `bkm-scatter-${safe(id)}-${series}-${role}-gradient`, roleRadius = (series, role) => Match3.value(role).pipe(Match3.when("disc", () => series.radius), Match3.when("ring", () => series.radius + series.ringGap + series.ringWidth / 2), Match3.when("outline", () => (series.ringWidth > 0 ? series.radius + series.ringGap + series.ringWidth : series.radius) + series.outlineWidth / 2), Match3.exhaustive), attributes = (gradient) => ({
  id: gradient.id,
  gradientUnits: "objectBoundingBox",
  x1: "0",
  x2: "0",
  y1: String(gradient.y1),
  y2: "0.5"
});
function scatterPaintResource(svg) {
  let document2 = svg.ownerDocument, nodes = /* @__PURE__ */ new Map;
  return (projection) => {
    let active = new Set(projection?.gradients.map((gradient) => gradient.id));
    for (let [id, node] of nodes)
      if (!active.has(id))
        node.remove(), nodes.delete(id);
    for (let gradient of projection?.gradients ?? []) {
      let node = nodes.get(gradient.id);
      if (node === void 0)
        node = document2.createElementNS("http://www.w3.org/2000/svg", "linearGradient"), node.append(document2.createElementNS("http://www.w3.org/2000/svg", "stop"), document2.createElementNS("http://www.w3.org/2000/svg", "stop")), svg.append(node), nodes.set(gradient.id, node);
      for (let [name, value] of Object.entries(attributes(gradient)))
        node.setAttribute(name, value);
      let [from, to] = [...node.children];
      from?.setAttribute("offset", "0%"), from?.setAttribute("stop-color", gradient.from), to?.setAttribute("offset", "100%"), to?.setAttribute("stop-color", gradient.to);
    }
  };
}

// effect-ui/chart-core/scatter/entrance-resource.ts
import { animateVisualElement as animateVisualElement2, SVGVisualElement as SVGVisualElement2 } from "motion-dom-effect-ui-charts";
function enterPoint(node, blur, delay) {
  let styles = ["opacity", "filter"].map((name) => ({
    name,
    value: node.style.getPropertyValue(name),
    priority: node.style.getPropertyPriority(name)
  })), attributes = ["opacity", "filter"].map((name) => ({
    name,
    value: node.getAttribute(name)
  })), visual = new SVGVisualElement2({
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
  return visual.render(), animateVisualElement2(visual, {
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

// effect-ui/chart-core/candlestick/entrance-resource.ts
import { animateVisualElement as animateVisualElement3, SVGVisualElement as SVGVisualElement3 } from "motion-dom-effect-ui-charts";
function animateNode(node, property, target) {
  let originalStyles = (property === "opacity" ? ["opacity"] : ["transform", "transform-origin", "transform-box"]).map((name) => ({
    name,
    value: node.style.getPropertyValue(name),
    priority: node.style.getPropertyPriority(name)
  })), originalOpacity = node.getAttribute("opacity"), visual = new SVGVisualElement3({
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
  return visual.render(), animateVisualElement3(visual, target), () => {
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

// effect-ui/chart-core/kit/loading/pulse-clip-motion.ts
import { animateSingleValue as animateSingleValue3, motionValue as motionValue5, SVGVisualElement as SVGVisualElement4, transformValue } from "motion-dom-effect-ui-charts";
var EASE = [0.85, 0, 0.15, 1], CYCLE_SECONDS = 2.2;
function pulseClipGeometry(innerWidth, progress) {
  let full = innerWidth + 20;
  return progress <= 0.5 ? { width: progress * 2 * full, x: -10 } : { width: (2 - progress * 2) * full, x: innerWidth + 10 - (2 - progress * 2) * full };
}
function createPulseClipMotion(rect, completed) {
  let progress = motionValue5(0), plotWidth = motionValue5(0), left = motionValue5(0), width = transformValue(() => pulseClipGeometry(plotWidth.get(), progress.get()).width), x = transformValue(() => left.get() + pulseClipGeometry(plotWidth.get(), progress.get()).x), props = { style: { width, x } }, visual = new SVGVisualElement4({
    visualState: {
      latestValues: { width: width.get(), x: x.get() },
      renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {}, attrs: {} }
    },
    props,
    presenceContext: null,
    reducedMotionConfig: "never"
  });
  visual.mount(rect), visual.render();
  let previous, controls, generation = 0, stop = () => {
    generation += 1, controls?.stop(), controls = void 0;
  }, run = (mode) => {
    stop();
    let active = generation, finish = () => {
      if (generation === active)
        completed();
    }, animate = (to, seconds, onComplete) => {
      controls = animateSingleValue3(progress, to, {
        duration: Math.max(seconds, 0.01),
        ease: [...EASE],
        onComplete: () => {
          if (generation === active)
            onComplete();
        }
      });
    }, shrink = (from) => {
      animate(1, CYCLE_SECONDS / 2 * ((1 - from) / 0.5), finish);
    };
    if (mode === "loop")
      progress.set(0), animate(1, CYCLE_SECONDS, finish);
    else if (mode === "enter")
      progress.set(0), animate(0.5, CYCLE_SECONDS / 2, finish);
    else if (progress.get() < 0.5)
      animate(0.5, CYCLE_SECONDS / 2 * ((0.5 - progress.get()) / 0.5), () => {
        shrink(0.5);
      });
    else
      shrink(progress.get());
  };
  return {
    update(frame) {
      rect.style.display = frame.width > 0 ? "" : "none", rect.setAttribute("height", String(frame.height + 20)), rect.setAttribute("y", String(frame.top - 10)), plotWidth.set(frame.width), left.set(frame.left);
      let restart = previous === void 0 || !Object.is(previous.width, frame.width) || previous.mode !== frame.mode || !Object.is(previous.epoch, frame.epoch) || previous.callbackKey !== frame.callbackKey;
      if (previous = frame, restart)
        if (frame.width > 0)
          run(frame.mode);
        else
          stop();
    },
    pause() {
      controls?.pause();
    },
    play() {
      controls?.play();
    },
    destroy() {
      stop(), visual.unmount(), width.destroy(), x.destroy(), plotWidth.destroy(), left.destroy(), progress.destroy();
    }
  };
}

// effect-ui/chart-core/cartesian/loading-pulse.ts
var NS = "http://www.w3.org/2000/svg";
function loadingPulses(element, id, observe) {
  element.dataset.bkmPhysicalPulses = "";
  let root = document.createElementNS(NS, "svg");
  root.setAttribute("width", "0"), root.setAttribute("height", "0"), root.setAttribute("aria-hidden", "true"), root.classList.add("absolute");
  let defs = document.createElementNS(NS, "defs"), stylesheet = document.createElement("style");
  root.append(defs), element.append(root, stylesheet);
  let entries = /* @__PURE__ */ new Map, state, snapshot, nextId = 0, disposed = !1, updateEntry = (entry) => {
    if (snapshot === void 0 || entry.series.loading === void 0)
      return;
    let { loading } = entry.series;
    entry.mode = loading.followsPhase && state?.phase === "exiting" ? "exit" : loading.mode, entry.generation = state?.phase === "exiting" ? state.generation : void 0;
    let { margin, innerWidth, innerHeight } = snapshot;
    entry.gradient.setAttribute("x1", String(margin.left)), entry.gradient.setAttribute("x2", String(margin.left + innerWidth));
    for (let stop of entry.stops)
      stop.setAttribute("stop-color", loading.stroke);
    entry.motion.update({
      width: innerWidth,
      height: innerHeight,
      left: margin.left,
      top: margin.top,
      mode: entry.mode,
      epoch: entry.epoch,
      callbackKey: loading.onCycleComplete
    });
  }, createEntry = (series) => {
    let paintId = `${id}-pulse-${nextId}`;
    nextId += 1;
    let clip = document.createElementNS(NS, "clipPath");
    clip.id = `${paintId}-clip`, clip.setAttribute("clipPathUnits", "userSpaceOnUse");
    let rect = document.createElementNS(NS, "rect");
    clip.append(rect);
    let gradient = document.createElementNS(NS, "linearGradient");
    gradient.id = `${paintId}-gradient`, gradient.setAttribute("gradientUnits", "userSpaceOnUse"), gradient.setAttribute("y1", "0"), gradient.setAttribute("y2", "0");
    let stops = [0, 0.15, 0.85, 1].map((offset, index) => {
      let stop = document.createElementNS(NS, "stop");
      return stop.setAttribute("offset", `${offset * 100}%`), stop.setAttribute("stop-opacity", index === 0 || index === 3 ? "0" : "1"), gradient.append(stop), stop;
    });
    defs.append(clip, gradient);
    let entry = {
      clip,
      gradient,
      stops,
      paintId,
      series,
      mode: "loop",
      epoch: 0,
      pause: void 0,
      generation: void 0,
      motion: createPulseClipMotion(rect, () => {
        if (disposed || entries.get(series.id) !== entry)
          return;
        if (entry.series.loading?.onCycleComplete?.(), entry.mode === "loop")
          entry.pause = window.setTimeout(() => {
            entry.pause = void 0, entry.epoch += 1, updateEntry(entry);
          }, 280);
        else if (entry.generation !== void 0 && state?.generation === entry.generation)
          observe.deadline(entry.generation);
      })
    };
    return entry;
  }, removeEntry = (entry) => {
    window.clearTimeout(entry.pause), entry.motion.destroy(), entry.clip.remove(), entry.gradient.remove();
  }, render = () => {
    if (snapshot === void 0)
      return;
    let series = snapshot.series.filter((item) => item.loading?.style === "pulse");
    for (let [key, entry] of entries)
      if (!series.some((item) => item.id === key))
        removeEntry(entry), entries.delete(key);
    for (let item of series) {
      let entry = entries.get(item.id);
      if (entry === void 0)
        entry = createEntry(item), entries.set(item.id, entry);
      entry.series = item, updateEntry(entry);
    }
    let scope = cartesianCssScope(id).selector, css = [...entries.values()].map((entry) => {
      let selector = `${scope} g${keyStarts(keyAttr(`${entry.series.id}:loading`))}`;
      return `${selector}{--bkm-loading-clip-path:url(#${entry.paintId}-clip);--bkm-loading-opacity:${entry.series.loading?.strokeOpacity ?? 0.5};--bkm-loading-pointer-events:none}${selector} path{--bkm-loading-stroke:url(#${entry.paintId}-gradient)}`;
    }).join("");
    if (stylesheet.textContent !== css)
      stylesheet.textContent = css;
  };
  return {
    prepare(next) {
      state = next;
    },
    draw(next) {
      snapshot = next, render();
    },
    update(next) {
      state = next, render();
    },
    schedule(next) {
      return next.phase === "exiting" && entries.size > 0;
    },
    destroy() {
      disposed = !0;
      for (let entry of entries.values())
        removeEntry(entry);
      entries.clear(), root.remove(), stylesheet.remove(), delete element.dataset.bkmPhysicalPulses;
    }
  };
}

// effect-ui/chart-core/cartesian/reveal-clip-resource.ts
import { animateVisualElement as animateVisualElement4, motionValue as motionValue6, SVGVisualElement as SVGVisualElement5 } from "motion-dom-effect-ui-charts";

// effect-ui/chart-core/cartesian/reveal-transition.ts
import { Predicate as Predicate12, Schema as Schema7 } from "effect";
var revealTransition = function(supplied, logicalDuration) {
  let transition = supplied ?? { type: "tween", duration: logicalDuration / 1000 };
  if (transition.type !== "tween")
    return { type: "tween", duration: transition.duration ?? 1.1, ease: [...EASE2] };
  let { ease: authoredEase, ...options } = transition, ease = authoredEase ?? [...EASE2];
  if (!isMotionEase(ease))
    throw TypeError("Invalid clip reveal easing");
  return { ...options, type: "tween", ease };
}, EASE2 = [0.85, 0, 0.15, 1], NamedEase = Schema7.Literals([
  "linear",
  "easeIn",
  "easeOut",
  "easeInOut",
  "circIn",
  "circOut",
  "circInOut",
  "backIn",
  "backOut",
  "backInOut",
  "anticipate"
]), markerRevealDuration = (supplied, logicalDuration) => (supplied?.type === "tween" ? supplied.duration ?? logicalDuration / 1000 : supplied?.duration ?? 1.1) * 1000, isMotionEase = (value) => {
  if (Predicate12.isFunction(value) || Schema7.is(NamedEase)(value))
    return !0;
  if (!Array.isArray(value))
    return !1;
  return value.every(Predicate12.isNumber) ? value.length === 4 : value.every(isMotionEase);
};

// effect-ui/chart-core/cartesian/reveal-clip-resource.ts
var contentVisibility = function(scope, snapshot, state) {
  if (state.phase !== "swap" && state.phase !== "tween" && state.phase !== "tweenLoading")
    return "";
  let lineMarkers = snapshot.series.filter((series) => series.kind === "line").map((series) => `${scope} .bkm-wipe-o:has(g${keyStarts(`${keyAttr(series.id)}:marker`)})`).join(",");
  return `${scope} .bkm-wipe-o{--bkm-reveal-visibility:hidden}${lineMarkers.length > 0 ? `${lineMarkers}{--bkm-reveal-visibility:visible}` : ""}`;
}, NS2 = "http://www.w3.org/2000/svg";
function revealMode(state, eligible) {
  if (eligible && state.phase === "concealing")
    return "conceal";
  return eligible && state.phase === "ready" && !state.revealReady ? "reveal" : "static";
}
function revealClipResource(element, id, props, observe) {
  let svg = document.createElementNS(NS2, "svg");
  svg.setAttribute("width", "0"), svg.setAttribute("height", "0"), svg.setAttribute("aria-hidden", "true"), svg.classList.add("absolute");
  let clip = document.createElementNS(NS2, "clipPath");
  clip.id = `${id}-series-reveal`, clip.setAttribute("clipPathUnits", "userSpaceOnUse");
  let rect = document.createElementNS(NS2, "rect"), width = motionValue6(0), x = motionValue6(0), activeDefinition, concealGeneration, disposed = !1, visual = new SVGVisualElement5({
    visualState: {
      latestValues: { width: 0, x: 0 },
      renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {}, attrs: {} }
    },
    props: {
      style: { width, x },
      onAnimationComplete: (definition) => {
        if (!disposed && definition === activeDefinition && concealGeneration !== void 0)
          observe.deadline(concealGeneration);
      }
    },
    presenceContext: null,
    reducedMotionConfig: "never"
  });
  clip.append(rect), svg.append(clip);
  let style = document.createElement("style"), scope = `[data-bkm-physical-reveal="${CSS.escape(id)}"]`, baseCss = `${scope}[data-bkm-reveal-clip] .bkm-wipe-o{--bkm-reveal-clip:url(#${CSS.escape(clip.id)})}`;
  element.dataset.bkmPhysicalReveal = id, element.append(svg, style), visual.mount(rect), visual.render();
  let state, snapshot, key = "", epoch = -1, previousMode = "static", pending = !1, canAnimate = (next) => snapshot !== void 0 && snapshot.rows.length > 1 && snapshot.innerWidth > 0 && next.configuration.animationDuration > 0, stop = () => {
    activeDefinition = void 0, concealGeneration = void 0, width.stop(), x.stop();
  }, draw = () => {
    if (state === void 0 || snapshot === void 0)
      return;
    let { innerWidth, innerHeight, margin } = snapshot;
    rect.setAttribute("height", String(innerHeight + 20)), rect.setAttribute("y", "0"), clip.setAttribute("transform", `translate(${margin.left} ${margin.top})`);
    let eligible = canAnimate(state);
    if (eligible)
      element.dataset.bkmRevealClip = "";
    else
      delete element.dataset.bkmRevealClip;
    let css = baseCss + contentVisibility(scope, snapshot, state);
    if (style.textContent !== css)
      style.textContent = css;
    let mode = revealMode(state, eligible), next = JSON.stringify([state.generation, mode, innerWidth]);
    if (next === key)
      return;
    let newEpoch = epoch !== state.generation || previousMode !== mode;
    epoch = state.generation, previousMode = mode, key = next, stop();
    let { generation } = state;
    if (mode === "static") {
      width.set(innerWidth), x.set(0), visual.render();
      return;
    }
    if (newEpoch)
      width.set(mode === "conceal" ? innerWidth : 0), x.set(0), visual.render();
    let transition = revealTransition(props().enterTransition, state.configuration.animationDuration), definition = mode === "conceal" ? { width: 0, x: innerWidth, transition } : { width: innerWidth, transition };
    activeDefinition = definition, concealGeneration = mode === "conceal" ? generation : void 0, animateVisualElement4(visual, definition);
  };
  return {
    prepare: (next) => {
      state = next;
    },
    draw: (next) => {
      if (snapshot = next, !pending)
        pending = !0, queueMicrotask(() => {
          if (pending = !1, !disposed)
            draw();
        });
    },
    update: (next) => {
      state = next, draw();
    },
    schedule: (next) => next.phase === "concealing" && canAnimate(next),
    destroy: () => {
      disposed = !0, stop(), visual.unmount(), width.destroy(), x.destroy(), svg.remove(), style.remove(), delete element.dataset.bkmPhysicalReveal, delete element.dataset.bkmRevealClip;
    }
  };
}

// effect-ui/chart-core/cartesian/marker-enter-resource.ts
import { animateVisualElement as animateVisualElement5, SVGVisualElement as SVGVisualElement6 } from "motion-dom-effect-ui-charts";
var visibleSeries = (series, state) => series.showMarkers && series.marker.animate && (series.kind === "line" || state.phase === "ready" || state.phase === "concealing"), entranceNode = (node) => node.closest("g.bkm-wipe-i") ?? node;
function markerEnterResource(element, id, props) {
  let style = document.createElement("style");
  style.textContent = "", element.dataset.bkmPhysicalMarkers = id, element.append(style);
  let entries = /* @__PURE__ */ new Map, state, snapshot, epoch = !1, disposed = !1, pending = !1, create = (node, blur, delay) => {
    let original = {
      opacity: node.getAttribute("opacity"),
      filter: node.getAttribute("filter"),
      opacityStyle: node.style.opacity,
      filterStyle: node.style.filter
    }, visual = new SVGVisualElement6({
      visualState: {
        latestValues: { opacity: 0, filter: `blur(${blur}px)` },
        renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {}, attrs: {} }
      },
      props: {},
      presenceContext: null,
      reducedMotionConfig: "never"
    });
    visual.mount(node);
    let opacity = visual.getValue("opacity", 0), filter = visual.getValue("filter", `blur(${blur}px)`);
    return node.dataset.bkmMarkerEnter = "", visual.render(), animateVisualElement5(visual, {
      opacity: 1,
      filter: "blur(0px)",
      transition: { duration: 0.5, delay, ease: [0.85, 0, 0.15, 1] }
    }), {
      epoch,
      restore: () => {
        opacity?.stop(), filter?.stop(), visual.unmount(), opacity?.destroy(), filter?.destroy(), delete node.dataset.bkmMarkerEnter;
        for (let [key, value] of Object.entries({
          opacity: original.opacity,
          filter: original.filter
        }))
          if (value === null)
            node.removeAttribute(key);
          else
            node.setAttribute(key, value);
        node.style.opacity = original.opacityStyle, node.style.filter = original.filterStyle;
      }
    };
  }, refresh = () => {
    if (disposed || state === void 0 || snapshot === void 0)
      return;
    let active = /* @__PURE__ */ new Set;
    if (!(state.phase === "ready" && state.revealReady)) {
      let { innerWidth } = snapshot, [start, end] = snapshot.domains.x, span = end.getTime() - start.getTime() || 1, revealMs = markerRevealDuration(props().enterTransition, state.configuration.animationDuration);
      for (let series of snapshot.series) {
        if (!visibleSeries(series, state))
          continue;
        let { marker } = series, ring = marker.strokeWidth > 0 ? marker.ringGap + marker.strokeWidth : 0, extent = marker.radius + ring + marker.outlineWidth + (marker.showActiveHighlight ? marker.radius * 0.35 : 0) + 2;
        for (let [index, time] of snapshot.hover.times.entries()) {
          let cx = (time - start.getTime()) / span * innerWidth, delay = innerWidth > 0 ? Math.max(0, cx - extent) / innerWidth * revealMs / 1000 : 0;
          for (let part of ["marker-out", "marker-ring", "marker"]) {
            let node = element.querySelector(`g${CLS.dot}${keyIs(keyAttr(`${series.id}:${part}:${index}`))}`);
            if (node === null)
              continue;
            let target = entranceNode(node);
            active.add(target);
            let old = entries.get(target);
            if (old?.epoch === epoch)
              continue;
            old?.restore(), entries.set(target, create(target, marker.enterBlur, delay));
          }
        }
      }
    }
    for (let [node, entry] of entries)
      if (!active.has(node))
        entry.restore(), entries.delete(node);
  };
  return {
    draw: (next) => {
      if (snapshot = next, !pending)
        pending = !0, queueMicrotask(() => {
          pending = !1, refresh();
        });
    },
    update: (next, revealEpoch) => {
      state = next, epoch = revealEpoch, refresh();
    },
    destroy: () => {
      disposed = !0;
      for (let entry of entries.values())
        entry.restore();
      entries.clear(), style.remove(), delete element.dataset.bkmPhysicalMarkers;
    }
  };
}

// effect-ui/chart-core/cartesian/time-series-domain-frame.ts
class TimeSeriesDomainFrame {
  #clock;
  #props;
  #state;
  #reduced;
  #target;
  #current;
  #from = {};
  #started = 0;
  #duration = 500;
  #active = !1;
  #fixed = /* @__PURE__ */ new Map;
  constructor(clock, props, state, reduced) {
    this.#clock = clock, this.#props = props, this.#state = state, this.#reduced = reduced;
  }
  get active() {
    return this.#active;
  }
  #sample(now) {
    if (this.#target === void 0)
      return this.#current;
    let elapsed = now - this.#started, progress = this.#active ? REVEAL_EASING(Math.min(1, elapsed / this.#duration)) : 1;
    return this.#current = Object.fromEntries(Object.entries(this.#target).map(([id, to]) => {
      let from = this.#fixed.get(id) ?? this.#from[id] ?? to;
      return [
        id,
        shouldTweenYDomain(from, to) ? [from[0] + (to[0] - from[0]) * progress, from[1] + (to[1] - from[1]) * progress] : to
      ];
    })), this.#active &&= elapsed < this.#duration, this.#current;
  }
  #canAnimate(state, props) {
    let phase = state?.phase, livePhase = phase === "ready" && state?.revealReady === !0 || phase === "tween" || phase === "tweenLoading", enabled = state?.configuration.yDomainTween ?? props.yDomainTween !== !1;
    return livePhase && enabled && !this.#reduced();
  }
  resolve(target, fixed = {}) {
    let now = this.#clock();
    this.#sample(now), this.#fixed = new Map(Object.entries(fixed));
    let props = this.#props(), state = this.#state(), canAnimate = this.#canAnimate(state, props);
    if (JSON.stringify(this.#target) !== JSON.stringify(target))
      this.#from = this.#current ?? target, this.#target = target, this.#started = now, this.#duration = state?.configuration.yDomainTweenDuration ?? props.yDomainTweenDuration ?? 500, this.#active = this.#current !== void 0 && canAnimate && this.#duration > 0 && Object.entries(target).some(([id, to]) => !this.#fixed.has(id) && shouldTweenYDomain(this.#from[id] ?? to, to));
    if (!canAnimate)
      this.#active = !1;
    return new Map(Object.entries(this.#sample(now) ?? target));
  }
}

// effect-ui/chart-core/cartesian/time-series-domain-resource.ts
function timeSeriesDomainResource(options) {
  let animation = 0, redraw, completion, disposed = !1, frame = new TimeSeriesDomainFrame(options.clock, options.props, options.state, () => matchMedia("(prefers-reduced-motion: reduce)").matches), complete = () => {
    let state = options.state();
    if (completion === void 0 || frame.active || state?.generation !== completion)
      return;
    let generation = completion;
    completion = void 0, queueMicrotask(() => {
      if (!disposed)
        options.completed(generation);
    });
  };
  return {
    definition: (data, state, draw, clock, tooltipExtension) => options.compile(data, state, draw, clock, frame, options.props(), tooltipExtension),
    draw: () => {
      if (complete(), frame.active && animation === 0)
        animation = requestAnimationFrame(() => {
          if (animation = 0, !disposed)
            redraw?.();
        });
    },
    attach: (invalidate) => {
      redraw = invalidate;
    },
    schedule: (state) => {
      if (state.phase === "swap") {
        let generation = state.generation;
        return queueMicrotask(() => {
          if (!disposed && options.state()?.generation === generation)
            options.completed(generation);
        }), !0;
      }
      if (state.phase !== "tween" && state.phase !== "tweenLoading")
        return !1;
      return completion = state.generation, complete(), !0;
    },
    destroy: () => {
      disposed = !0, cancelAnimationFrame(animation);
    }
  };
}

// effect-ui/chart-core/cartesian/hover-css.ts
var splitTopLevel = function(select) {
  let parts = [], depth = 0, start = 0;
  for (let i = 0;i < select.length; i += 1) {
    let ch = select[i];
    if (ch === "(" || ch === "[")
      depth += 1;
    if (ch === ")" || ch === "]")
      depth -= 1;
    if (ch === "," && depth === 0)
      parts.push(select.slice(start, i).trim()), start = i + 1;
  }
  return parts.push(select.slice(start).trim()), parts.filter(Boolean);
}, markerDimRules = function(scope, { select, marker }) {
  let filter = marker.blur > 0 ? `blur(${marker.blur}px)` : "none", dimmed = `--bkm-series-opacity:${marker.opacity};--bkm-series-filter:${filter}`, noAnimation = marker.animate ? "" : ";--bkm-marker-animation:none";
  return [
    `${scope}[data-bkm-hover]:not([data-bkm-evt], .bkm-evt:hover) ${select}{${dimmed}}`,
    `${scope}[data-bkm-hover][data-bkm-evt]:not(:has(.bkm-evt:hover)) ${select}{${dimmed}}`,
    `${scope} ${select}{--bkm-enter-blur:${marker.enterBlur}${noAnimation}}`
  ];
}, seriesDimRules = function(scope, on, dim) {
  return dim.flatMap((rule) => {
    if (rule.marker)
      return markerDimRules(scope, { ...rule, marker: rule.marker });
    return [
      `${splitTopLevel(rule.select).map((part) => `${scope} ${part}${NOT_MOTION}`).join(",")}{--bkm-series-transition:opacity .4s ease-in-out}`,
      `${on} ${rule.select}{--bkm-series-opacity:${rule.opacity}}`
    ];
  });
}, legendDimRules = function(scope, dim) {
  return dim.flatMap(({ series, legendOpacity, marker, select }) => {
    if (series === void 0 || legendOpacity === void 0)
      return [];
    let blur = marker && marker.blur > 0 ? `;--bkm-series-filter:blur(${marker.blur}px)` : "";
    return [
      `${scope}[data-bkm-legend]:not([data-bkm-legend="${series}"]) ${select}{--bkm-series-opacity:${legendOpacity}${blur}}`
    ];
  });
}, highlightRules = function(scope, on, highlights, bandClip) {
  return highlights.flatMap((hl) => [
    `${scope} ${hl.select}{--bkm-series-opacity:0;--bkm-series-clip-path:url(#${bandClip})}`,
    `${on} ${hl.select}{--bkm-series-opacity:1}`,
    `${on} ${hl.select}${NOT_MOTION}{--bkm-series-transition:opacity .4s ease-in-out}`
  ]);
}, segmentRules = function(scope, segmentLeft) {
  let band = bandOf2("--bkm-hl0", "--bkm-hl1"), bandKey = segmentKey("segment-band"), shift = (v) => `translateX(calc((var(${v},0) - ${segmentLeft}) * 1px))`;
  return [
    `${scope} ${bandKey}{--bkm-series-opacity:0;--bkm-series-clip-path:${band}}`,
    `${scope} ${bandKey}${NOT_MOTION}{--bkm-series-transition:opacity .15s ease-out}`,
    `${scope}[data-bkm-segon] ${bandKey}{--bkm-series-opacity:1}`,
    `${scope} ${SEGMENT_EDGES}{--bkm-series-opacity:0}`,
    `${scope}[data-bkm-segon] ${SEGMENT_EDGES}{--bkm-series-opacity:1}`,
    `${scope} ${segmentKey("segment-edge-0")}{--bkm-series-transform:${shift("--bkm-hl0")}}`,
    `${scope} ${segmentKey("segment-edge-1")}{--bkm-series-transform:${shift("--bkm-hl1")}}`
  ];
}, profitLossRules = function(scope, pl) {
  let hovering = (sign) => [
    `${scope}[data-bkm-pl="${sign}"]`,
    `${scope}[data-bkm-plf="${sign}"]:not([data-bkm-pl])`
  ];
  return pl.flatMap((rule) => {
    if (rule.kind === "dim") {
      let off = hovering(rule.sign === 0 ? 1 : 0), live = `${rule.select}${NOT_MOTION}`;
      return [
        `${within(off, live)}{--bkm-series-transition:opacity .2s ease-in-out}`,
        `${within(off, rule.select)}{--bkm-series-opacity:.25}`
      ];
    }
    let g = `linearGradient[id$="${rule.gradient}"] stop`, positiveStops = `${g}:nth-child(n+3)`, negativeStops = `${g}:nth-child(-n+2)`;
    return [
      `${scope} ${g}{--bkm-series-transition:stop-opacity .2s ease-in-out}`,
      `${within(hovering(0), positiveStops)}{--bkm-series-stop-opacity:.25}`,
      `${within(hovering(1), negativeStops)}{--bkm-series-stop-opacity:.25}`
    ];
  });
}, hoverStaticCss = function(scope, hover) {
  let on = `${scope}:is([data-bkm-hover],[data-bkm-drag])`;
  return [
    focusHiddenRule(scope),
    ...seriesDimRules(scope, on, hover.dim),
    ...legendDimRules(scope, hover.dim),
    ...highlightRules(scope, on, hover.highlights, hover.bandClip),
    ...hover.segmentLeft === null ? [] : segmentRules(scope, hover.segmentLeft),
    ...profitLossRules(scope, hover.pl)
  ].join("");
}, bandOf2 = (v0, v1) => `polygon(calc(var(${v0},0) * 1px) -100%,calc(var(${v1},0) * 1px) -100%,calc(var(${v1},0) * 1px) 200%,calc(var(${v0},0) * 1px) 200%) view-box`, focusHiddenRule = (scope) => focusEmptyHiddenCss(scope, ":not([data-bkm-hover]):not([data-bkm-drag])", FOCUS_LAYERS), SEGMENT_EDGES = keyStarts("segment-edge-"), segmentKey = (id) => keyStarts(`${id}:`), within = (roots, tail) => roots.map((root) => `${root} ${tail}`).join(",");

// effect-ui/chart-core/cartesian/loading-css.ts
var FADE_MASK = "linear-gradient(90deg, transparent, #000 15%, #000 85%, transparent)", EASE3 = "cubic-bezier(0.85, 0, 0.15, 1)", PULSE_CLIP = "inset(-10px calc(100% * (1 - min(var(--bkm-p) * 2, 1))) -10px calc(100% * max(var(--bkm-p) * 2 - 1, 0)))", EXIT_ANIMATION = `bkm-loading-grow var(--bkm-x-grow) ${EASE3} forwards, bkm-loading-shrink var(--bkm-x-shrink) ${EASE3} var(--bkm-x-grow) forwards`, escapeAttr = (value) => value.replaceAll(/["\\\n]/g, String.raw`\$&`), animationOf = ({ mode }) => {
  if (mode === "enter")
    return `--bkm-loading-animation: bkm-loading-enter 1.1s ${EASE3} forwards;`;
  if (mode === "exit")
    return `--bkm-loading-animation: bkm-loading-exit 1.1s ${EASE3} forwards;`;
  return `--bkm-loading-animation: bkm-loading-pulse 2.48s linear infinite;--bkm-loading-clip-path: ${PULSE_CLIP};`;
}, loadingCss = (scope, series) => series.flatMap((s) => s.loading === void 0 || s.loading.style === "sweep" ? [] : [{ id: s.id, loading: s.loading }]).map(({ id, loading }) => {
  let key = escapeAttr(`${id}:loading`), sel = `${scope} g${keyStarts(key)}`, mask = `--bkm-loading-mask-image: ${FADE_MASK}; --bkm-loading-mask-image: ${FADE_MASK};`, exit = loading.mode === "loop" ? `${scope}[data-bkm-exit] g${keyStarts(key)}{--bkm-loading-animation:${EXIT_ANIMATION}}` : "";
  return `${sel}{--bkm-loading-opacity:${loading.strokeOpacity};--bkm-loading-pointer-events:none;${mask}${animationOf(loading)}}${exit}@media (prefers-reduced-motion: reduce){${sel}{--bkm-loading-animation:none;--bkm-loading-clip-path:none}}`;
}).join("");

// effect-ui/chart-core/cartesian/pill-ticks.ts
var writePillSameLabel = function(host, times, time, px) {
  let label = date3.format(time), index = 0;
  for (let value of times)
    if (index < 4 && value !== time && date3.format(value) === label)
      host.style.setProperty(`--bkm-same${index}`, px(value).toFixed(2)), index++;
  for (;index < 4; index++)
    host.style.removeProperty(`--bkm-same${index}`);
}, pillTickStaticCss = function(scope, tickerHalfWidth, position = "pill") {
  let sel = `${scope} text${keyStarts("x-tick-label:")}`, same = Array.from({ length: 4 }, (_, index) => `calc((abs(attr(x type(<number>)) - var(--bkm-same${index},-9999)) - .5) * 1000)`).join(", "), x = position === "focus" ? "var(--bkm-hx,-9999)" : "var(--bkm-pill-x, var(--bkm-hx,-9999))";
  return `${sel}${NOT_MOTION}{--bkm-pill-transition:opacity .4s ease-in-out}@supports (opacity: attr(opacity type(<number>), 1)){${scope}[data-bkm-hover]${position === "focus" ? ":not([data-bkm-press],[data-bkm-drag])" : ""} text${keyStarts("x-tick-label:")}{--bkm-pill-opacity:clamp(0, min(calc((abs(attr(x type(<number>)) - ${x}) - ${tickerHalfWidth}) / 20), ${same}), 1)!important}}`;
}, date3 = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

// effect-ui/chart-core/cartesian/time-series-paint.ts
import { Option as Option6 } from "effect";
var timeSeriesResourceCss = function(id, next, props, tooltip, focusTicks = !1) {
  let scope = cartesianCssScope(id).selector, [first, last] = next.domains.x, span = last.getTime() - first.getTime() || 1, stagger = next.series.filter((series) => series.showMarkers).flatMap((series) => {
    let { marker } = series, ring = marker.strokeWidth > 0 ? marker.ringGap + marker.strokeWidth : 0, extent = marker.radius + ring + marker.outlineWidth + (marker.showActiveHighlight ? marker.radius * 0.35 : 0) + 2;
    return next.hover.times.map((time, index) => {
      let cx = (time - first.getTime()) / span * next.innerWidth, fraction = next.innerWidth > 0 ? Math.max(0, cx - extent) / next.innerWidth : 0, selectors = ["marker", "marker-ring", "marker-out"].map((part) => keyIs(keyAttr(`${series.id}:${part}:${index}`))).join(",");
      return `${scope} ${CLS.marks} :is(${selectors}){--bkm-mk:${fraction}}`;
    });
  }).join("");
  return (focusTicks ? `${scope}{--bkm-marker-stagger-ms:${markerRevealDuration(props.enterTransition, props.animationDuration ?? 1100)}ms}` : "") + (next.resourceCss ?? "") + hoverStaticCss(scope, next.hover) + (focusTicks ? "" : loadingCss(scope, next.series)) + stagger + (focusTicks || tooltip !== void 0 && tooltip.showDatePill !== !1 ? pillTickStaticCss(scope, propsFor(props.children, "xAxis")[0]?.tickerHalfWidth ?? 50, focusTicks ? "focus" : "pill") : "");
}, writeFocusCenter = function(element, snapshot, activeRow, fallback) {
  let candle = snapshot.candleGeometry;
  if (candle === void 0)
    element.style.setProperty("--bkm-hx", fallback.toFixed(2));
  else {
    let center = activeRow === void 0 ? void 0 : candle.centers[snapshot.rows.indexOf(activeRow)];
    if (center === void 0)
      element.style.removeProperty("--bkm-hx");
    else
      element.style.setProperty("--bkm-hx", String(center));
  }
}, paintTimeSeriesFocus = function({
  element,
  state,
  data,
  focusedIndex,
  props,
  snapshot,
  overlay,
  band,
  bandActive
}) {
  let row = focusedIndex === null ? void 0 : data[focusedIndex], active = row !== void 0 && state.revealReady && state.phase === "ready", activeRow = active ? row : void 0, x = props.x ?? ((item) => toDate(item[props.xDataKey ?? "date"]));
  if (overlay.focus(activeRow === void 0 ? null : x(activeRow).getTime(), activeRow ?? null), active && snapshot?.hoverEnabled !== !1)
    element.dataset.bkmHover = "";
  else
    delete element.dataset.bkmHover;
  if (Option6.getOrNull(state.selection)?.active === !0)
    element.dataset.bkmDrag = "";
  else
    delete element.dataset.bkmDrag;
  if (snapshot === void 0)
    return delete element.dataset.bkmSegon, bandActive;
  let range = focusBandRange(snapshot, state.selection, activeRow, x);
  if (range.dragging) {
    let lo = Math.min(range.a, range.b), hi = Math.max(range.a, range.b);
    if (element.style.setProperty("--bkm-hl0", lo.toFixed(2)), element.style.setProperty("--bkm-hl1", hi.toFixed(2)), hi - lo > 5)
      element.dataset.bkmSegon = "";
    else
      delete element.dataset.bkmSegon;
  } else
    delete element.dataset.bkmSegon;
  if (band.set(Math.min(range.a, range.b), Math.max(range.a, range.b), !bandActive), active)
    writeFocusCenter(element, snapshot, activeRow, range.px(range.time)), writePillSameLabel(element, snapshot.tickTimes, range.time, range.px);
  return active || range.dragging;
}, paintTimeSeriesGeometry = function(element, next, duration) {
  for (let [name, value] of Object.entries(next.resourceAttrs ?? {}))
    element.setAttribute(name, value);
  for (let [name, value] of Object.entries(next.resourceStyle ?? {}))
    element.style.setProperty(name, value);
  let { margin } = next;
  element.style.setProperty("--bkm-wipe-w", `${next.innerWidth}px`), element.style.setProperty("--bkm-enter-ms", `${duration}ms`), element.style.setProperty("--bkm-plot-clip", `inset(${margin.top}px ${margin.right}px ${margin.bottom - 20}px ${margin.left}px)`), element.style.setProperty("--bkm-clip", `inset(${margin.top}px ${margin.right}px ${margin.bottom}px ${margin.left}px)`);
  for (let [attribute, value] of Object.entries(next.gridAttrs))
    if (value === void 0)
      element.removeAttribute(attribute);
    else
      element.setAttribute(attribute, value);
  return margin;
};
function focusBandRange(snapshot, selection, activeRow, x) {
  let range = Option6.getOrNull(selection), dragging = range?.active === !0, time = activeRow === void 0 ? 0 : x(activeRow).getTime(), index = snapshot.rows.findIndex((item) => x(item).getTime() === time), previous = snapshot.rows[Math.max(0, index - 1)], next = snapshot.rows[Math.min(snapshot.rows.length - 1, index + 1)], left = time, right = time;
  if (dragging)
    left = range.startX, right = range.endX;
  else {
    if (previous !== void 0)
      left = x(previous).getTime();
    if (next !== void 0)
      right = x(next).getTime();
  }
  let px = (value) => snapshot.margin.left + (value - snapshot.domains.x[0].getTime()) / (snapshot.domains.x[1].getTime() - snapshot.domains.x[0].getTime() || 1) * snapshot.innerWidth, a = dragging ? snapshot.margin.left + left : px(left), b = dragging ? snapshot.margin.left + right : px(right);
  return { a, b, time, px, dragging };
}

// effect-ui/chart-core/pie/private/spring-driver.ts
var FRAME_MS = 8.333333333333334, MAX_MS = 20000, createFrameLoop = () => {
  let steps = /* @__PURE__ */ new Set, pending = 0, tick = () => {
    pending = 0;
    for (let step of steps)
      if (!step())
        steps.delete(step);
    if (steps.size > 0)
      pending = requestAnimationFrame(tick);
  };
  return {
    run(step) {
      if (steps.add(step), pending === 0)
        pending = requestAnimationFrame(tick);
    },
    destroy() {
      if (pending !== 0)
        cancelAnimationFrame(pending);
      pending = 0, steps.clear();
    }
  };
}, toKebab = (name) => name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`), createSpringDriver = (clock, reducedMotion = () => !1) => {
  let states = /* @__PURE__ */ new WeakMap, active = /* @__PURE__ */ new Set, runFrames = createFrameLoop(), playFrames = (el, values, duration, target, frame) => {
    if (!(el instanceof HTMLElement) && !(el instanceof SVGElement))
      return { playState: "idle", currentTime: 0, cancel: () => {
        return;
      } };
    let style = el.style, keys = Object.keys(frame(target)).map(toKebab), start = clock(), playState = "running", clear = () => {
      for (let key of keys)
        style.removeProperty(key);
    }, write = (value) => {
      for (let [key, css] of Object.entries(frame(value)))
        style.setProperty(toKebab(key), String(css));
    }, animationClock = {
      cancel: () => {
        if (playState === "running")
          playState = "idle", active.delete(animationClock), clear();
      },
      get currentTime() {
        return clock() - start;
      },
      get playState() {
        return playState;
      }
    }, step = () => {
      if (playState !== "running")
        return !1;
      let ms = clock() - start;
      if (ms >= duration)
        return playState = "finished", active.delete(animationClock), clear(), !1;
      let at = ms / FRAME_MS, index = Math.floor(at), from = values[index] ?? 0, to = values[index + 1] ?? 0;
      return write(target + from + (to - from) * (at - index)), !0;
    };
    return active.add(animationClock), step(), runFrames.run(step), animationClock;
  }, live = (el, rest) => {
    let state = states.get(el), animation = state?.animation;
    if (state === void 0 || animation === null || animation === void 0 || animation.playState !== "running")
      return { value: state === void 0 ? rest : state.target, velocity: 0 };
    let seconds = (Number(animation.currentTime ?? 0) - state.delay) / 1000;
    if (seconds <= 0)
      return { value: state.target + state.x0, velocity: state.v0 };
    let sample = springOf(state.spring, restOf(state.x0)).sample(seconds * 1000, {
      from: state.x0,
      to: 0,
      velocity: state.v0
    });
    return { value: state.target + sample.value, velocity: sample.velocity };
  };
  return {
    destroy: () => {
      for (let animation of active)
        animation.cancel();
      active.clear(), runFrames.destroy();
    },
    value: (el) => states.has(el) ? live(el, 0).value : void 0,
    play: ({
      el,
      spring,
      target,
      rest,
      from,
      frame,
      affine = !1,
      delay = 0,
      frames = !1
    }) => {
      if (reducedMotion()) {
        states.get(el)?.animation?.cancel();
        return;
      }
      let start = from === void 0 ? live(el, rest) : { value: from, velocity: 0 };
      states.get(el)?.animation?.cancel();
      let x0 = start.value - target, thresholds = restOf(x0);
      if (Math.abs(x0) <= thresholds.delta && Math.abs(start.velocity) <= thresholds.speed) {
        states.set(el, { animation: null, delay: 0, spring, target, v0: 0, x0: 0 });
        return;
      }
      let native = springOf(spring, thresholds), state = { from: x0, to: 0, velocity: start.velocity }, values = [], duration = MAX_MS;
      for (let ms = 0;ms < MAX_MS; ms += FRAME_MS) {
        if (ms > 0 && native.sample(ms, state).done) {
          duration = ms;
          break;
        }
        values.push(native.sample(ms, state).value);
      }
      if (frames && delay === 0) {
        states.set(el, {
          animation: playFrames(el, values, duration, target, frame),
          delay: 0,
          spring,
          target,
          v0: start.velocity,
          x0
        });
        return;
      }
      let motion = affine && Math.abs(x0) > thresholds.delta ? {
        easing: `linear(${values.map((value) => Math.round((1 - value / x0) * 1e4) / 1e4).join(",")},1)`,
        frames: [frame(start.value), frame(target)]
      } : {
        easing: "linear",
        frames: [...values.map((value) => frame(target + value)), frame(target)]
      }, animation = el.animate(motion.frames, {
        delay,
        duration,
        easing: motion.easing,
        fill: delay > 0 ? "backwards" : "none"
      });
      active.add(animation);
      let release = () => active.delete(animation);
      animation.addEventListener("finish", release, { once: !0 }), animation.addEventListener("cancel", release, { once: !0 }), states.set(el, { animation, delay, spring, target, v0: start.velocity, x0 });
    }
  };
};

// effect-ui/chart-core/cartesian/event-marker-resource.ts
var mountEventMarkerResource = function(element, children, clock) {
  let springDriver = createSpringDriver(clock), ACT_HOVER_SCALE = 1.15, ACT_PRESS_SCALE = 0.95, ITEM_STAGGER_MS = 40, GROUP = ".bkm-evt-cluster", play = (el, spring, hot, frame, delay = 0) => {
    if (isMotionNode(el))
      return;
    springDriver.play({ delay, el, frame, rest: 0, spring, target: hot ? 1 : 0 });
  }, springCluster = (group, hot) => {
    let body = group.querySelector(".bkm-evt-body");
    if (body !== null) {
      let lag = cssTimeMs(getComputedStyle(body).animationDelay);
      play(body, MARKER_BODY_SPRING, hot, (v) => ({
        filter: `blur(${Math.max(0, 2 * v)}px)`,
        opacity: String(1 - v),
        transform: `scale(${1 - 0.4 * v})`
      }), lag);
    }
    let badge = group.querySelector(".bkm-evt-badge");
    if (badge !== null)
      play(badge, MARKER_BADGE_SPRING, hot, (v) => ({
        opacity: String(1 - v),
        transform: `scale(${1 - v})`
      }));
    let core = group.querySelector(".bkm-evt-core");
    if (core !== null)
      play(core, MARKER_BADGE_SPRING, hot, (v) => ({
        opacity: String(0.5 * v),
        transform: `scale(${v})`
      }));
    for (let [k, item] of [...group.querySelectorAll(".bkm-evt-item")].entries())
      play(item, MARKER_ITEM_SPRING, hot, (v) => ({ opacity: String(v), transform: `scale(${v})` }), k * 40);
  }, clusterOf = (node) => node instanceof Element ? node.closest(".bkm-evt-cluster") : null, ACT = ".bkm-evt-act", actOf = (node) => node instanceof Element ? node.closest(".bkm-evt-act") : null, REST_SHADOW = [
    [-3, 10, 15, 0.1],
    [-4, 4, 6, 0.1]
  ], HOT_SHADOW = [
    [0, 4, 20, 0.25],
    [0, 0, 0, 0]
  ], SHADOW_LAYERS = [
    [".bkm-evt-sh1", 0],
    [".bkm-evt-sh2", 1]
  ], shadowFrame = (layer, rest, t) => {
    let [s0, y0, b0, a0] = REST_SHADOW[layer], [s1, y1, b1, a1] = HOT_SHADOW[layer], mix = (v0, v1) => v0 + (v1 - v0) * t;
    return {
      cy: `${mix(y0, y1)}px`,
      fillOpacity: String(Math.max(0, mix(a0, a1))),
      filter: `blur(${Math.max(0, mix(b0, b1)) / 2}px)`,
      r: `${Math.max(0, rest - s0 + mix(s0, s1))}px`
    };
  }, actScale = (hover, pressed) => {
    if (pressed)
      return 0.95;
    return hover ? 1.15 : 1;
  }, springAct = (act, hover, pressed) => {
    let scale = actScale(hover, pressed);
    springDriver.play({
      el: act,
      frame: (v) => ({ transform: `scale(${v})` }),
      rest: 1,
      spring: MARKER_ACT_SPRING,
      target: scale
    });
    for (let [sel, layer] of SHADOW_LAYERS) {
      let sh = act.querySelector(sel);
      if (sh instanceof SVGElement) {
        let rest = Number(sh.getAttribute("r"));
        springDriver.play({
          el: sh,
          frame: (v) => shadowFrame(layer, rest, v),
          rest: 0,
          spring: MARKER_ACT_SPRING,
          target: hover ? 1 : 0
        });
      }
    }
  }, ACT_INDEX = /(?:^|\s)bkm-evt-act-(?<list>\d+)-(?<group>\d+)-(?<item>\d+)(?:\s|$)/u, release = ((host, getLists) => {
    let pressed = null, onOver = (event) => {
      let nextAct = actOf(event.target), prevAct = actOf(event.relatedTarget);
      if (nextAct !== prevAct) {
        if (prevAct !== null)
          springAct(prevAct, !1, pressed === prevAct);
        if (nextAct !== null)
          springAct(nextAct, !0, pressed === nextAct);
      }
      let next = clusterOf(event.target), previous = clusterOf(event.relatedTarget);
      if (next === previous)
        return;
      if (previous !== null)
        springCluster(previous, !1);
      if (next !== null)
        springCluster(next, !0);
    }, onOut = (event) => {
      if (event.relatedTarget instanceof Node && host.contains(event.relatedTarget))
        return;
      let act = actOf(event.target);
      if (act !== null)
        springAct(act, !1, pressed === act);
      let previous = clusterOf(event.target);
      if (previous !== null)
        springCluster(previous, !1);
    }, onDown = (event) => {
      let act = actOf(event.target);
      if (act === null || event.button !== 0)
        return;
      pressed = act, springAct(act, !0, !0);
    }, onUp = () => {
      let act = pressed;
      if (pressed = null, act !== null)
        springAct(act, act.matches(":hover"), !1);
    }, onClick = (event) => {
      let act = actOf(event.target), match = ACT_INDEX.exec(act?.getAttribute("class") ?? "");
      if (match === null)
        return;
      let marker = groupMarkerItems(getLists()[Number(match.groups?.list)] ?? [])[Number(match.groups?.group)]?.at(Number(match.groups?.item));
      if (marker === void 0)
        return;
      event.stopPropagation(), runAction(marker);
    };
    return host.addEventListener("mouseover", onOver), host.addEventListener("mouseout", onOut), host.addEventListener("pointerdown", onDown), host.addEventListener("click", onClick), window.addEventListener("pointerup", onUp, !0), window.addEventListener("pointercancel", onUp, !0), () => {
      host.removeEventListener("mouseover", onOver), host.removeEventListener("mouseout", onOut), host.removeEventListener("pointerdown", onDown), host.removeEventListener("click", onClick), window.removeEventListener("pointerup", onUp, !0), window.removeEventListener("pointercancel", onUp, !0);
    };
  })(element, () => markerSets(children()).map((set) => set.items));
  return () => {
    release(), springDriver.destroy();
  };
}, cssTimeMs = (value) => {
  let first = value.split(",")[0]?.trim() ?? "", n = leadingFloat(first);
  if (!Number.isFinite(n))
    return 0;
  return first.endsWith("ms") ? n : n * 1000;
}, runAction = (marker) => {
  if (marker.onClick !== void 0) {
    marker.onClick();
    return;
  }
  if (marker.href === void 0 || marker.href === "")
    return;
  if (marker.target === "_blank")
    window.open(marker.href, "_blank", "noopener,noreferrer");
  else
    window.location.href = marker.href;
};

// effect-ui/chart-core/cartesian/time-series-status.ts
var paintTimeSeriesStatus = function(element, state, children, flags) {
  if (flags.chartLoading)
    element.dataset.bkmStatus = "loading";
  else
    delete element.dataset.bkmStatus;
  let [grid] = propsFor(children, "grid");
  if (flags.chartLoading && grid?.shimmer === !0)
    element.dataset.bkmLoadingShimmer = "";
  else
    delete element.dataset.bkmLoadingShimmer;
  if (element.style.setProperty("--bkm-loading-shimmer-duration", `${2.48 / Math.max(0.1, grid?.shimmerSpeed ?? 1)}s`), state.revealReady && state.phase === "ready")
    element.dataset.bkmReady = "";
  else
    delete element.dataset.bkmReady;
};

// effect-ui/chart-core/cartesian/time-series-overlay.ts
import { Predicate as Predicate13 } from "effect";
var timeSeriesHoverModel = function(next, props, tooltip, textWidth, sourceMotion = !1) {
  let interactive = next.series.filter((series) => series.kind !== "pattern"), dots = [
    ...seriesMarkerDots(next),
    ...tooltip === void 0 || tooltip.showDots === !1 ? [] : [...tooltipDots(next, tooltip), ...next.extraDots ?? []]
  ], dates = next.rows.map((row) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format((props.x ?? ((item) => toDate(item[props.xDataKey ?? "date"])))(row))), hasMarks = interactive.length > 0 || (next.extraDots?.length ?? 0) > 0;
  if (tooltip === void 0 && dots.length === 0)
    return null;
  return {
    sourceMotion,
    springConfig: tooltip?.springConfig ?? useChartConfig(props.environment).tooltipSpring,
    crosshair: crosshairModel(tooltip, hasMarks),
    dots,
    pill: hasMarks && tooltip !== void 0 && tooltip.showDatePill !== !1 ? { labels: dates, layout: pillLayout(dates, textWidth) } : null,
    indexOf: (time) => next.rows.findIndex((row) => (props.x ?? ((item) => toDate(item[props.xDataKey ?? "date"])))(row).getTime() === time)
  };
}, measuredOverlayPill = function(overlay, textWidth) {
  if (overlay === null || overlay.pill === null || overlay.pill === void 0)
    return overlay;
  return {
    ...overlay,
    pill: { ...overlay.pill, layout: pillLayout(overlay.pill.labels, textWidth) }
  };
}, seriesMarkerDots = function(next) {
  let interactive = next.series.filter((series) => series.kind !== "pattern"), dots = [];
  for (let series of interactive) {
    let { marker } = series;
    if (series.showMarkers && marker.fadeOnHover) {
      let scale = marker.showActiveHighlight ? 1.35 : 1, ringOuter = marker.strokeWidth > 0 ? marker.radius + marker.ringGap + marker.strokeWidth : marker.radius;
      dots.push({
        yAxis: series.yAxisId,
        valueOf: (row) => seriesValueOf(series.kind)(row[series.dataKey]),
        glide: !1,
        shapes: [
          ...marker.outlineWidth > 0 ? [
            {
              r: (ringOuter + marker.outlineWidth / 2) * scale,
              fill: "none",
              stroke: marker.outlineColor,
              strokeWidth: marker.outlineWidth * scale
            }
          ] : [],
          { r: marker.radius * scale, fill: marker.fill, stroke: "none", strokeWidth: 0 },
          ...marker.strokeWidth > 0 ? [
            {
              r: (marker.radius + marker.ringGap + marker.strokeWidth / 2) * scale,
              fill: "none",
              stroke: marker.stroke,
              strokeWidth: marker.strokeWidth * scale
            }
          ] : []
        ]
      });
    }
  }
  return dots;
}, tooltipDots = function(next, tooltip) {
  let interactive = next.series.filter((series) => series.kind !== "pattern"), dots = [];
  if (tooltip?.showDots !== !1)
    for (let [index, series] of interactive.entries()) {
      let color = tooltip?.dotColor, customRows = tooltip?.rows, dot = {
        yAxis: series.yAxisId,
        valueOf: (row) => seriesValueOf(series.kind)(row[series.dataKey]),
        glide: !0,
        colorTarget: tooltip?.dotVariant === "ring" ? "stroke" : "fill",
        shapes: [tooltipDotShape(tooltip, Predicate13.isString(color) ? color : series.stroke)]
      };
      dots.push(Predicate13.isFunction(color) || customRows !== void 0 ? {
        ...dot,
        colorOf: (row) => {
          let rowColor = customRows?.(row)[index]?.color;
          if (rowColor !== void 0 && rowColor !== "")
            return rowColor;
          return Predicate13.isFunction(color) ? color(row, {
            dataKey: series.dataKey,
            stroke: series.stroke,
            strokeWidth: series.strokeWidth,
            yAxisId: series.yAxisId
          }) : color ?? series.stroke;
        }
      } : dot);
    }
  return dots;
}, tooltipDotShape = function(tooltip, color) {
  let r = (tooltip?.dotSize ?? 5) * (tooltip?.dotScale ?? 1);
  return tooltip?.dotVariant === "ring" ? {
    r,
    corner: r * 2 * Math.max(0, Math.min(0.5, tooltip.dotRadiusFraction ?? 0.25)),
    fill: "transparent",
    stroke: color,
    strokeWidth: tooltip.dotStrokeWidth ?? 2
  } : { r, fill: color, stroke: "var(--chart-background)", strokeWidth: 2 };
}, indicatorWidth = function(width) {
  if (Predicate13.isNumber(width))
    return width;
  return { thin: 2, medium: 4, thick: 8, line: 1 }[width ?? "line"];
};
function crosshairModel(tooltip, hasMarks) {
  if (tooltip === void 0 || !hasMarks || tooltip.showCrosshair === !1)
    return null;
  return {
    color: tooltip.indicatorColor ?? "var(--chart-crosshair)",
    width: indicatorWidth(tooltip.indicatorWidth),
    dash: tooltip.indicatorDasharray,
    fadeEdges: tooltip.indicatorFadeEdges ?? "both",
    fadeLength: tooltip.indicatorFadeLength ?? 10
  };
}

// effect-ui/chart-core/cartesian/time-series-resource.ts
import { constVoid as constVoid2 } from "effect/Function";

// effect-ui/chart-core/cartesian/time-series-publication.ts
import { Option as Option7 } from "effect";
function timeSeriesPublication(observe, state, snapshot, needsViewport) {
  let domainKey = "", viewportKey, demanded = needsViewport(), demandGeneration = 0, disposed = !1, draw = (next, activate = !1) => {
    let current = state(), viewport = needsViewport() ? chartViewport(next) : void 0, nextDomainKey = JSON.stringify([next.domains.y, next.targetY]), nextViewportKey = viewport === void 0 ? void 0 : JSON.stringify(viewport), semantic = nextDomainKey !== domainKey || current === void 0 || current.updateStep === "snap", geometry = viewport !== void 0 && (activate || nextViewportKey !== viewportKey || current === void 0 || Option7.isNone(current.viewport));
    if (!semantic && !geometry)
      return;
    domainKey = nextDomainKey, viewportKey = nextViewportKey;
    let generation = demandGeneration;
    queueMicrotask(() => {
      let currentDemand = needsViewport() && generation === demandGeneration;
      if (!disposed && (semantic || currentDemand))
        observe.domains(next.domains.y, next.targetY, currentDemand ? viewport : void 0);
    });
  };
  return {
    draw,
    configure: () => {
      let nextDemand = needsViewport();
      if (nextDemand === demanded)
        return;
      if (demanded = nextDemand, demandGeneration += 1, viewportKey = void 0, !demanded)
        return;
      let generation = demandGeneration;
      queueMicrotask(() => {
        let latest = snapshot();
        if (!disposed && generation === demandGeneration && needsViewport() && latest !== void 0)
          draw(latest, !0);
      });
    },
    destroy: () => {
      disposed = !0;
    }
  };
}

// effect-ui/chart-core/cartesian/loading-sweep.ts
import { area as d3Area, line as d3Line } from "d3-shape";
var NS3 = "http://www.w3.org/2000/svg", node2 = (tag, attributes = {}) => {
  let element = document.createElementNS(NS3, tag);
  for (let [name, value] of Object.entries(attributes))
    element.setAttribute(name, String(value));
  return element;
}, hashFract = (value) => {
  let x = Math.sin(value) * 43758.5453;
  return x - Math.floor(x);
}, paths = (curve, width, height, seed) => {
  let points = Array.from({ length: 14 }, (_, index) => ({
    index,
    value: 20 + Math.floor(hashFract((index + 1) * 12.9898 + seed) * 60)
  })), x = (point) => point.index / 13 * width, y = (point) => height - point.value / 100 * height;
  return {
    line: d3Line().curve(curve).x(x).y(y)(points) ?? "",
    area: d3Area().curve(curve).x(x).y0(height).y1(y)(points) ?? ""
  };
};
function silhouette(id, observeCycle) {
  let root = node2("g"), defs = node2("defs"), gradient = node2("linearGradient", { id: `${id}-grad`, x1: "0", x2: "1", y1: "0", y2: "0" });
  for (let i = 0;i < 17; i++) {
    let t = i / 16;
    gradient.append(node2("stop", {
      offset: `${(t * 100).toFixed(0)}%`,
      "stop-color": "white",
      "stop-opacity": Number((0.05 + Math.sin(t * Math.PI) ** 2 * 0.85).toFixed(3))
    }));
  }
  let mask = node2("mask", { id: `${id}-mask`, maskUnits: "userSpaceOnUse" }), rotation = node2("g"), band = node2("rect", { fill: `url(#${id}-grad)`, x: 0 });
  band.classList.add("[animation:bkm-sweep-travel_2s_linear_infinite]"), band.addEventListener("animationiteration", observeCycle), rotation.append(band), mask.append(rotation);
  let areaGradient = node2("linearGradient", {
    id: `${id}-area`,
    x1: "0",
    x2: "0",
    y1: "0",
    y2: "1"
  }), top = node2("stop", { offset: "0%", "stop-opacity": 0.18 }), bottom = node2("stop", { offset: "100%", "stop-opacity": 0.02 });
  areaGradient.append(top, bottom), defs.append(gradient, mask, areaGradient);
  let group = node2("g"), area = node2("path", { fill: `url(#${id}-area)` }), line = node2("path", { fill: "none", "stroke-linecap": "round" });
  return root.append(defs, group), {
    root,
    update: (series, width, height, seed, exiting, reduced) => {
      let shape = paths(series.curve, width, height, seed), mode = exiting ? "exit" : series.loading?.mode ?? "loop", stroke = series.loading?.stroke ?? "var(--chart-foreground)";
      if (area.setAttribute("d", shape.area), line.setAttribute("d", shape.line), line.setAttribute("stroke", stroke), line.setAttribute("stroke-opacity", String(series.loading?.strokeOpacity ?? 0.55)), line.setAttribute("stroke-width", String(series.strokeWidth)), top.setAttribute("stop-color", stroke), bottom.setAttribute("stop-color", stroke), series.kind === "area") {
        if (area.parentElement === null)
          group.prepend(area);
      } else
        area.remove();
      if (line.parentElement === null)
        group.append(line);
      if (reduced)
        defs.replaceChildren(...series.kind === "area" ? [areaGradient] : []), group.removeAttribute("mask"), group.classList.remove("[animation:bkm-sweep-fade-enter_0.45s_cubic-bezier(0.85,0,0.15,1)_forwards]", "[animation:bkm-sweep-fade-exit_0.45s_cubic-bezier(0.85,0,0.15,1)_forwards]");
      else {
        if (gradient.parentElement === null)
          defs.prepend(gradient, mask);
        if (series.kind === "area" && areaGradient.parentElement === null)
          defs.append(areaGradient);
        if (series.kind !== "area")
          areaGradient.remove();
        band.setAttribute("height", String(height * 3)), band.setAttribute("width", String(width)), band.setAttribute("y", String(-height)), band.style.setProperty("--bkm-sweep-w", `${width}px`), rotation.setAttribute("transform", `rotate(25 ${width / 2} ${height / 2})`), group.setAttribute("mask", `url(#${id}-mask)`), group.classList.toggle("[animation:bkm-sweep-fade-enter_0.45s_cubic-bezier(0.85,0,0.15,1)_forwards]", mode === "enter"), group.classList.toggle("[animation:bkm-sweep-fade-exit_0.45s_cubic-bezier(0.85,0,0.15,1)_forwards]", mode === "exit");
      }
    },
    destroy: () => {
      band.removeEventListener("animationiteration", observeCycle), root.remove();
    }
  };
}
function loadingSweeps(element, id, observe) {
  let root = node2("svg", { "aria-hidden": "true" });
  root.setAttribute("class", "absolute pointer-events-none overflow-visible z-[1] left-[var(--bkm-loading-left)] top-[var(--bkm-loading-top)]"), element.append(root);
  let media = window.matchMedia("(prefers-reduced-motion: reduce)"), items = /* @__PURE__ */ new Map, pendingMounts = /* @__PURE__ */ new Set, snapshot, state, render = () => {
    if (snapshot === void 0)
      return;
    let { innerWidth: width, innerHeight: height, margin } = snapshot, series = snapshot.series.filter((series) => series.loading?.style === "sweep");
    root.classList.toggle("hidden", !(width > 0 && height > 0 && series.length > 0)), root.style.setProperty("--bkm-loading-left", `${margin.left}px`), root.style.setProperty("--bkm-loading-top", `${margin.top}px`), root.setAttribute("width", String(width)), root.setAttribute("height", String(height));
    for (let [key, item] of items)
      if (!series.some((series) => series.id === key)) {
        if (item.destroy(), items.delete(key), pendingMounts.delete(key), state !== void 0)
          observe.sweep({ kind: "removed", generation: state.generation, seriesId: key });
      }
    for (let [index, seriesItem] of series.entries()) {
      let item = items.get(seriesItem.id);
      if (item === void 0)
        item = silhouette(`${id}-line-sweep-${index}`, () => {
          if (state !== void 0 && state.phase !== "exiting" && (snapshot?.series.find((series) => series.id === seriesItem.id)?.loading?.mode ?? "loop") === "loop")
            observe.sweep({ kind: "cycle", generation: state.generation, seriesId: seriesItem.id });
        }), items.set(seriesItem.id, item), pendingMounts.add(seriesItem.id), root.append(item.root);
      if (item.update(seriesItem, width, height, pendingMounts.has(seriesItem.id) ? 0 : state?.sweepCycles[seriesItem.id] ?? 0, state?.phase === "exiting", media.matches), state !== void 0 && pendingMounts.delete(seriesItem.id)) {
        let generation = state.generation, mounted = item;
        queueMicrotask(() => {
          if (items.get(seriesItem.id) === mounted)
            observe.sweep({ kind: "mounted", generation, seriesId: seriesItem.id });
        });
      }
    }
  };
  return media.addEventListener("change", render), {
    prepare: (next) => {
      state = next;
    },
    draw: (next) => {
      snapshot = next, render();
    },
    update: (next) => {
      state = next, render();
    },
    destroy: () => {
      media.removeEventListener("change", render);
      for (let item of items.values())
        item.destroy();
      items.clear(), pendingMounts.clear(), root.remove();
    }
  };
}

// effect-ui/chart-core/cartesian/time-series-resource.ts
import { Option as Option8 } from "effect";

// effect-ui/chart-core/cartesian/loading-label.ts
function loadingLabel(text) {
  let output = document.createElement("output");
  output.className = "ts-bkm-loading-label-wrap [transition:transform_0.45s_cubic-bezier(0.85,_0,_0.15,_1),_opacity_0.45s_cubic-bezier(0.85,_0,_0.15,_1),_filter_0.45s_cubic-bezier(0.85,_0,_0.15,_1)] data-[hidden]:hidden data-[exiting]:[transform:translateY(30px)] data-[exiting]:opacity-0 data-[exiting]:[filter:blur(2px)]", output.setAttribute("data-slot", "loading-label"), output.setAttribute("aria-live", "polite");
  let length = text.length, cycle = 1 + length * 0.05, end = 100 / cycle, style = document.createElement("style");
  style.textContent = `@keyframes bkm-label-char-${length}{0%{color:var(--bkm-label-color);animation-timing-function:ease-in-out}${end / 2}%{color:var(--bkm-shimmer-color);animation-timing-function:ease-in-out}${end}%,100%{color:var(--bkm-label-color)}}`;
  let content = document.createElement("span");
  content.className = "ts-bkm-loading-label-text select-none";
  for (let [index, char] of text.split("").entries()) {
    let span = document.createElement("span");
    span.className = "ts-bkm-loading-label-char [animation:var(--bkm-label-animation)] [animation-delay:var(--bkm-label-delay)]", span.setAttribute("aria-hidden", "true"), span.textContent = char, span.style.setProperty("--bkm-label-animation", `bkm-label-char-${length} ${cycle}s infinite`), span.style.setProperty("--bkm-label-delay", `${index / length}s`), content.append(span);
  }
  let accessible = document.createElement("span");
  return accessible.textContent = text, accessible.className = "absolute [width:1px] [height:1px] [margin:-1px] p-0 overflow-hidden [clip-path:inset(50%)] whitespace-nowrap border-0", content.append(accessible), output.append(style, content), {
    element: output,
    update: (shown, exiting) => {
      output.toggleAttribute("data-hidden", !shown || text.trim() === ""), output.toggleAttribute("data-exiting", exiting);
    }
  };
}

// effect-ui/chart-core/cartesian/pointer-observations.ts
var pointerObservations = function(element, host, snapshot, state, observe, data) {
  let activePointerId = null, point = (event) => {
    let plot = snapshot(), at = host.interaction.clientToScene(event.clientX, event.clientY);
    if (plot === void 0 || at === null)
      return null;
    let x = at.x - plot.margin.left, y = at.y - plot.margin.top;
    if (x < 0 || x > plot.innerWidth || y < 0 || y > plot.innerHeight)
      return null;
    let time = plot.domains.x[0].getTime() + x / plot.innerWidth * (plot.domains.x[1].getTime() - plot.domains.x[0].getTime()), index = 0, distance = 1 / 0;
    for (let [candidate, value] of plot.hover.times.entries())
      if (Math.abs(value - time) < distance)
        distance = Math.abs(value - time), index = candidate;
    let row = plot.rows[index];
    return { x, index: row === void 0 ? 0 : data().indexOf(row) };
  }, down = (event) => {
    if (activePointerId !== null || event.pointerType === "touch" || event.button !== 0 || state()?.revealReady !== !0)
      return;
    let at = point(event);
    if (at !== null)
      activePointerId = event.pointerId, event.stopPropagation(), observe.drag("start", at.x, at.index);
  }, move = (event) => {
    if (event.pointerId !== activePointerId || event.pointerType === "touch" || (event.buttons & 1) === 0)
      return;
    let at = point(event);
    if (at !== null)
      event.stopPropagation(), observe.drag("move", at.x, at.index);
  }, end = (event) => {
    if (event.pointerId !== activePointerId)
      return;
    activePointerId = null, observe.drag("end", 0, 0);
  }, mouse = (event) => {
    if (event.button === 0 && state()?.revealReady === !0 && point(event) !== null)
      event.preventDefault();
  };
  return element.addEventListener("pointerdown", down, !0), element.addEventListener("pointermove", move, !0), element.addEventListener("mousedown", mouse, !0), element.addEventListener("pointerleave", end), window.addEventListener("pointerup", end), window.addEventListener("pointercancel", end), () => {
    activePointerId = null, element.removeEventListener("pointerdown", down, !0), element.removeEventListener("pointermove", move, !0), element.removeEventListener("mousedown", mouse, !0), element.removeEventListener("pointerleave", end), window.removeEventListener("pointerup", end), window.removeEventListener("pointercancel", end);
  };
};

// effect-ui/chart-core/cartesian/band-spring.ts
function bandSpring(rect, clock) {
  let x = { target: 0, x0: 0, v0: 0, t0: 0 }, width = { target: 0, x0: 0, v0: 0, t0: 0 }, frame = 0, initialized = !1, read = (axis, now) => {
    let sample = springOf(HIGHLIGHT_SPRING, restOf(axis.x0)).sample(now - axis.t0, {
      from: axis.x0,
      to: 0,
      velocity: axis.v0
    });
    return { rest: sample.done, value: axis.target + sample.value, velocity: sample.velocity };
  }, retarget = (axis, target, now, jump) => {
    let live = jump ? { value: target, velocity: 0 } : read(axis, now);
    axis.x0 = live.value - target, axis.v0 = live.velocity, axis.target = target, axis.t0 = now;
  }, write = (left, right) => {
    rect.setAttribute("x", left.toFixed(2)), rect.setAttribute("width", (right - left).toFixed(2));
  }, tick = (now) => {
    if (frame = 0, !rect.isConnected)
      return;
    let a = read(x, now), b = read(width, now);
    if (a.rest && b.rest) {
      write(x.target, x.target + width.target);
      return;
    }
    write(a.value, a.value + b.value), frame = requestAnimationFrame(tick);
  };
  return {
    set: (lo, hi, jumpRequested) => {
      let jump = jumpRequested || !initialized;
      if (initialized = !0, !jump && x.target === lo && width.target === hi - lo)
        return;
      let now = clock();
      if (retarget(x, lo, now, jump), retarget(width, hi - lo, now, jump), jump)
        cancelAnimationFrame(frame), frame = 0, write(lo, hi);
      else if (frame === 0)
        frame = requestAnimationFrame(tick);
    },
    destroy: () => {
      cancelAnimationFrame(frame), frame = 0;
    }
  };
}

// effect-ui/chart-core/cartesian/time-series-resource.ts
var mountTimeSeriesResource = function(target, observe, initialProps, id, clock, phases) {
  let { drawingHost: element, visualRoot } = target, guideMotion = guideMotionResource(element), releaseCssScope = mountCartesianCssScope(element, id), props = initialProps, releaseMarkers = mountEventMarkerResource(element, () => props.children, clock), originalStyle = element.getAttribute("style"), hadRelativeClass = element.classList.contains("relative"), hadSelectionClass = element.classList.contains("select-none"), hadWidthClass = element.classList.contains("[width:var(--bkm-native-width)]"), hadHeightClass = element.classList.contains("[height:var(--bkm-native-height)]"), originalAttributes = new Map(element.getAttributeNames().filter((name) => name.startsWith("data-bkm-")).map((name) => [name, element.getAttribute(name) ?? ""])), overlay = new HoverOverlay(id, clock), stylesheet = document.createElement("style"), bandSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), drawGuides = guidePaintResource(bandSvg), gridMasks = gridMaskResource(bandSvg), drawScatterPaint = scatterPaintResource(bandSvg);
  bandSvg.setAttribute("width", "0"), bandSvg.setAttribute("height", "0"), bandSvg.classList.add("absolute");
  let clip = document.createElementNS("http://www.w3.org/2000/svg", "clipPath");
  clip.id = `${id}-hlband`, clip.setAttribute("clipPathUnits", "userSpaceOnUse");
  let rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  rect.setAttribute("y", "-1000"), rect.setAttribute("height", "10000");
  let band = bandSpring(rect, clock), bandActive = !1;
  clip.append(rect), bandSvg.append(clip);
  let labelView = loadingLabel(props.loadingLabel ?? ""), label = labelView.element;
  if (props.status !== "loading" && (props.animationDuration ?? 1100) > 0)
    element.dataset.bkmWipeIn = "";
  let legend = document.createElement("div");
  if (legend.className = "bkm-native-legend", element.dataset.bkmKit = id, visualRoot === void 0) {
    if (element.classList.add("select-none"), element.classList.add("relative"), element.classList.add("[width:var(--bkm-native-width)]"), element.style.setProperty("--bkm-native-width", props.width === void 0 ? "100%" : `${props.width}px`), element.classList.toggle("[height:var(--bkm-native-height)]", props.height !== void 0), props.height !== void 0)
      element.style.setProperty("--bkm-native-height", `${props.height}px`);
    applyChartStyle(element, { ...bklitSurfaceStyle, ...props.style });
  }
  element.append(stylesheet, bandSvg, overlay.root, label, legend);
  let sweeps = loadingSweeps(element, id, observe), pulses = phases.compile === void 0 ? void 0 : loadingPulses(element, id, observe), reveal = phases.compile === void 0 ? void 0 : revealClipResource(element, id, () => props, observe), markers = phases.compile === void 0 ? void 0 : markerEnterResource(element, id, () => props), candles = initialProps.children.some((child) => child.kind === "candlestick") ? candleEntranceResource(element, () => props) : void 0, scatter = initialProps.children.some((child) => child.kind === "scatter") ? scatterEntranceResource(element) : void 0, snapshot, current, domain = phases.compile === void 0 ? void 0 : timeSeriesDomainResource({
    clock,
    props: () => props,
    state: () => current,
    completed: observe.deadline,
    compile: phases.compile
  }), releasePointer = constVoid2, markerEpoch = !1, clockGeneration = -1, timer = 0, frame = 0, revealTimer = 0, pulseStart, scheduledGeneration = -1, cancelled = !1, latestData = [], candidateKey, notifiedStatus, notifiedCallback, pillFonts = pillFontMeasurement(visualRoot ?? element), textWidth = pillFonts.measure, publication = timeSeriesPublication(observe, () => current, () => snapshot, () => phases.modelViewport === "Always" || props.renderContext !== void 0), animate = (event) => {
    if (event.animationName === "bkm-loading-pulse")
      pulseStart = event.timeStamp;
    if (event.animationName === "bkm-wipe-o" && event.type === "animationend")
      delete element.dataset.bkmWipeIn;
    if (event.type === "animationiteration" && event.animationName === "bkm-loading-pulse") {
      for (let item of props.children)
        if (item.kind === "line" && item.props.onLoadingPulseCycleComplete !== void 0) {
          item.props.onLoadingPulseCycleComplete();
          break;
        }
    }
  };
  element.addEventListener("animationstart", animate), element.addEventListener("animationiteration", animate), element.addEventListener("animationend", animate);
  let clear = () => {
    window.clearTimeout(timer), window.cancelAnimationFrame(frame), window.clearTimeout(revealTimer), timer = 0, frame = 0, revealTimer = 0, delete element.dataset.bkmExit;
  }, tooltip = mergeTooltipCarriers(props.children), draw = (next) => {
    pillFonts.begin(), snapshot = next, gridMasks.draw(next.sourceGrid), drawScatterPaint(next.scatterPaint), drawGuides(next.guideResources), domain?.draw(), sweeps.draw(next), pulses?.draw(next), reveal?.draw(next), markers?.draw(next), candles?.draw(next), scatter?.draw(next), queueMicrotask(() => {
      if (cancelled)
        return;
      candles?.refresh(), scatter?.refresh();
      let indices = next.rowIndices ?? next.rows.map((row) => latestData.indexOf(row)).filter((index) => index >= 0), key = indices.join(",");
      if (candidateKey !== key)
        candidateKey = key, observe.candidates(indices);
    }), publication.draw(next);
    let margin = paintTimeSeriesGeometry(element, next, current?.configuration.animationDuration ?? props.animationDuration ?? 1100), css = timeSeriesResourceCss(id, next, props, tooltip, phases.compile !== void 0);
    if (stylesheet.textContent !== css)
      stylesheet.textContent = css;
    if (props.xDomain !== void 0 || current !== void 0 && Option8.isSome(current.brush))
      element.dataset.bkmClip = "";
    else
      delete element.dataset.bkmClip;
    let customOverlay = next.overlayModel;
    overlay.update(customOverlay === void 0 ? timeSeriesHoverModel(next, props, tooltip, textWidth, phases.compile !== void 0) : measuredOverlayPill(customOverlay, textWidth), overlayPlotOf(next), margin), pillFonts.commit();
  }, reportPhase = (state) => {
    let reportedPhase = phases.phaseOf === void 0 ? state.configuration.status : phases.phaseOf(state);
    if (reportedPhase !== null && (notifiedStatus !== reportedPhase || phases.notifyOnCallbackChange !== !1 && notifiedCallback !== props.onPhaseChange))
      notifiedStatus = reportedPhase, notifiedCallback = props.onPhaseChange, props.onPhaseChange?.(reportedPhase);
  }, beginGeneration = (state) => {
    if (clockGeneration !== state.generation) {
      let acquired = clockGeneration === -1;
      if (clear(), clockGeneration = state.generation, scheduledGeneration = -1, state.phase === "ready" && !state.revealReady && state.configuration.animationDuration > 0) {
        if (!acquired && phases.compile !== void 0)
          markerEpoch = !markerEpoch;
        element.dataset.bkmWipeIn = "";
      }
      if (state.phase === "concealing" || state.phase === "tweenLoading" || state.phase === "swap")
        pulseStart = void 0;
      if (!state.phaseClockReady) {
        let { generation } = state;
        queueMicrotask(() => {
          if (!cancelled && current?.generation === generation)
            observe.timing(generation, pulseStart === void 0 ? null : clock() - pulseStart, clock());
        });
      }
    }
  }, schedulePhase = (state) => {
    if (state.phaseClockReady && scheduledGeneration !== state.generation) {
      scheduledGeneration = state.generation;
      let plan = domain?.schedule(state) === !0 || pulses?.schedule(state) === !0 || reveal?.schedule(state) === !0 ? null : phasePlan(state, props.children.some((item) => (item.kind === "line" || item.kind === "area") && item.props.loadingStyle === "sweep"));
      if (plan !== null) {
        if (plan.exit !== void 0) {
          for (let [key, value] of Object.entries({
            from: plan.exit.from,
            mid: plan.exit.mid,
            grow: `${plan.exit.growMs}ms`,
            shrink: `${plan.exit.shrinkMs}ms`
          }))
            element.style.setProperty(`--bkm-x-${key}`, String(value));
          element.dataset.bkmExit = "";
        }
        if (plan.onFrame)
          frame = window.requestAnimationFrame(() => {
            observe.deadline(state.generation);
          });
        else
          timer = window.setTimeout(() => {
            observe.deadline(state.generation);
          }, plan.delay);
      }
      if (state.phase === "ready" && !state.revealReady)
        revealTimer = window.setTimeout(() => {
          observe.revealed(state.generation);
        }, Math.max(0, state.configuration.animationDuration));
    }
  }, updateFocus = (state, data, focusedIndex) => {
    bandActive = paintTimeSeriesFocus({
      element,
      state,
      data,
      focusedIndex,
      props,
      snapshot,
      overlay,
      band,
      bandActive
    });
  }, resource = {
    get fontMetricsChanged() {
      return props.renderContext === void 0 ? pillFonts.changed : void 0;
    },
    prepare: (state, data) => {
      current = state, latestData = data, sweeps.prepare(state), pulses?.prepare(state), reveal?.prepare(state);
    },
    configure: (next) => {
      if (visualRoot === void 0) {
        if (replaceChartStyle(element, { ...bklitSurfaceStyle, ...props.style }, { ...bklitSurfaceStyle, ...next.style }), next.style?.width === void 0)
          element.style.setProperty("--bkm-native-width", next.width === void 0 ? "100%" : `${next.width}px`);
        if (next.style?.height === void 0)
          if (element.classList.toggle("[height:var(--bkm-native-height)]", next.height !== void 0), next.height === void 0)
            element.style.removeProperty("--bkm-native-height");
          else
            element.style.setProperty("--bkm-native-height", `${next.height}px`);
      }
      if (props.loadingLabel !== next.loadingLabel) {
        labelView = loadingLabel(next.loadingLabel ?? "");
        let replacement = labelView.element;
        label.replaceWith(replacement), label = replacement;
      }
      props = next, publication.configure(), tooltip = mergeTooltipCarriers(props.children);
    },
    draw,
    update: (state, data, focusedIndex) => {
      current = state, reveal?.update(state), sweeps.update(state), pulses?.update(state), latestData = data;
      let flags = loadingFlags(state.phase);
      if (labelView.update(flags.chartLoading, state.phase === "exiting"), state.phase !== "ready" || state.revealReady)
        delete element.dataset.bkmWipeIn;
      reportPhase(state), paintTimeSeriesStatus(element, state, props.children, flags), beginGeneration(state), guideMotion.update(state), markers?.update(state, markerEpoch), candles?.update(state), scatter?.update(state), schedulePhase(state), updateFocus(state, data, focusedIndex);
    },
    attach: (renderer, redrawHost) => {
      domain?.attach(redrawHost), releasePointer(), releasePointer = pointerObservations(element, renderer, () => snapshot, () => current, observe, () => latestData);
    },
    destroy: () => {
      releaseMarkers(), cancelled = !0, publication.destroy(), domain?.destroy(), releasePointer(), clear(), overlay.destroy(), sweeps.destroy(), pulses?.destroy(), reveal?.destroy(), markers?.destroy(), candles?.destroy(), scatter?.destroy(), band.destroy(), gridMasks.draw(), drawScatterPaint(), guideMotion.destroy(), element.removeEventListener("animationstart", animate), element.removeEventListener("animationiteration", animate), element.removeEventListener("animationend", animate), stylesheet.remove(), releaseCssScope(), bandSvg.remove(), label.remove(), legend.remove();
      for (let name of element.getAttributeNames())
        if (name.startsWith("data-bkm-"))
          element.removeAttribute(name);
      for (let [name, value] of originalAttributes)
        element.setAttribute(name, value);
      if (visualRoot === void 0)
        element.classList.toggle("relative", hadRelativeClass), element.classList.toggle("select-none", hadSelectionClass), element.classList.toggle("[width:var(--bkm-native-width)]", hadWidthClass), element.classList.toggle("[height:var(--bkm-native-height)]", hadHeightClass);
      if (originalStyle === null)
        element.removeAttribute("style");
      else
        element.setAttribute("style", originalStyle);
    }
  };
  return domain === void 0 ? resource : Object.assign(resource, { definition: domain.definition });
};

// effect-ui/charts/bar-composed-engine-entry.ts
import { Option as Option9 } from "effect";

// effect-ui/chart-core/cartesian/native-tooltip.ts
import { orderChartTooltipPoints, resolveChartTooltipAnchor } from "@tanstack/charts/tooltip/model";

// effect-ui/chart-core/cartesian/tooltip-box-resource.ts
import { attachSpring as attachSpring2, cancelFrame as cancelFrame2, frame as frame2, motionValue as motionValue7 } from "motion-dom-effect-ui-charts";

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
  let reducedMotion = capabilities.reducedMotion ?? "never", size = { width: 180, height: 80 }, measured = !1, disposed = !1, pendingFlipReconciliation = !0, observesSize = typeof ResizeObserver < "u", props = first, target = tooltipBoxTarget(props, size), flip = target.flipped, left = motionValue7(target.left), top = motionValue7(target.top), spring = props.springConfig ?? { stiffness: 100, damping: 20 }, releaseLeft = attachSpring2(left, target.left, spring), releaseTop = attachSpring2(top, target.top, spring), staticPosition = { left: props.x, top: props.y }, position = () => {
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
      frame2.render(paintPosition);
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
      releaseLeft(), releaseTop(), spring = nextSpring, releaseLeft = attachSpring2(left, left.get(), spring), releaseTop = attachSpring2(top, top.get(), spring);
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
    frame2.read(acceptObservedSize, !0);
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
      disposed = !0, sizeObserver?.disconnect(), cancelFrame2(acceptObservedSize), releaseSourceLeft?.(), releaseSourceTop?.(), releaseLeftPaint(), releaseTopPaint(), cancelFrame2(paintPosition), releaseLeft(), releaseTop(), outer?.destroy(), inner?.destroy(), left.destroy(), top.destroy();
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

// effect-ui/chart-core/composed/tooltip.ts
var composedTooltipRows = function(children) {
  let order = [
    ...new Set(children.flatMap((child) => child.kind === "line" || child.kind === "area" || child.kind === "seriesBar" ? [child.props.dataKey] : []))
  ], colors = new Map(resolveSeries(children.filter((child) => child.kind !== "seriesBar")).map((series) => [
    series.dataKey,
    series.stroke
  ]));
  for (let child of children)
    if (child.kind === "seriesBar")
      colors.set(child.props.dataKey, child.props.stroke ?? child.props.fill ?? "var(--chart-line-primary)");
  return (row) => order.map((key) => ({
    color: colors.get(key) ?? "var(--chart-line-primary)",
    label: key,
    value: toNumber(row[key])
  }));
};

// effect-ui/charts/time-series-format.ts
import { DateTime as DateTime10 } from "effect";
var resolvedSeries = (props) => props.series ?? [
  { dataKey: "value", kind: props.kind, color: props.color ?? "var(--chart-1, #6366f1)" }
], number = new Intl.NumberFormat("en", { maximumFractionDigits: 2 }), currency = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2
}), formatTimeSeriesValue = (value, unit = "number") => typeof value !== "number" || !Number.isFinite(value) ? "Unknown" : unit === "currency" ? currency.format(value) : `${number.format(value)}${unit === "percent" ? "%" : ""}`, seriesUnit = (props, series) => {
  let axis = String(series.yAxisId ?? "left");
  return series.unit ?? props.yAxes?.find((item) => String(item.yAxisId ?? "left") === axis)?.unit ?? (axis === "right" ? props.secondaryUnit : props.unit);
};
function timeSeriesTooltipRows(props, row) {
  let detailKey = props.tooltip?.detailDataKey ?? "detail", detail = row[detailKey];
  if (props.tooltip?.rows !== void 0)
    return props.tooltip.rows.flatMap((item) => {
      let raw = item.value ?? (item.dataKey === void 0 ? "" : row[item.dataKey]), series = item.dataKey === void 0 ? void 0 : resolvedSeries(props).find((series) => series.dataKey === item.dataKey), label = item.labelDataKey === void 0 ? item.label ?? series?.label ?? item.dataKey ?? "" : String(row[item.labelDataKey] ?? "");
      if (item.hideIfMissing && (raw === void 0 || raw === null || item.labelDataKey !== void 0 && label === ""))
        return [];
      return [
        {
          label,
          color: item.colorDataKey === void 0 ? item.color ?? series?.color ?? "" : String(row[item.colorDataKey] ?? ""),
          value: typeof raw === "string" ? raw : formatTimeSeriesValue(raw, item.unit ?? (series === void 0 ? props.unit : seriesUnit(props, series)))
        }
      ];
    });
  return [
    ...resolvedSeries(props).map((item) => ({
      label: item.label ?? item.dataKey,
      color: item.color ?? props.color ?? "var(--chart-1, #6366f1)",
      value: formatTimeSeriesValue(row[item.dataKey], seriesUnit(props, item))
    })),
    ...(props.bands ?? []).flatMap((band) => {
      if (band.showInTooltip === !1)
        return [];
      let low = row[band.lowerKey], high = row[band.upperKey];
      if (typeof low !== "number" || !Number.isFinite(low) || typeof high !== "number" || !Number.isFinite(high))
        return [];
      let unit = props.yAxes?.find((axis) => String(axis.yAxisId ?? "left") === String(band.yAxisId ?? "left"))?.unit ?? props.unit;
      return [
        {
          label: band.label ?? (band.upperKey === band.lowerKey ? band.upperKey : `${band.lowerKey} – ${band.upperKey}`),
          color: band.fill ?? "var(--chart-line-primary)",
          value: `${formatTimeSeriesValue(low, unit)} – ${formatTimeSeriesValue(high, unit)}`
        }
      ];
    }),
    ...props.tooltip?.includeDetail !== !1 && typeof detail === "string" ? [{ label: detail, color: "", value: "" }] : []
  ];
}

// effect-ui/charts/bar-composed-reference.ts
function barReferenceAreas(props) {
  return props.layers.flatMap((layer, index) => {
    if (layer.kind !== "referenceArea")
      return [];
    let area = layer.props, horizontal = props.orientation === "horizontal", axis = String(area.yAxisId ?? "left"), id = `${props.id}:reference-area:${index}`;
    return [{
      id,
      resolve: ({ chart, scales }) => {
        let scale = horizontal ? axis === "left" ? scales.x : void 0 : scales[axis === "left" ? "y" : `y:${axis}`];
        if (!scale)
          return {};
        let farEdge = horizontal ? chart.x + chart.width : chart.y, nearEdge = horizontal ? chart.x : chart.y + chart.height, start = area.y1 === void 0 ? nearEdge : scale.map(area.y1), end = area.y2 === void 0 ? farEdge : scale.map(area.y2);
        if (!Number.isFinite(start) || !Number.isFinite(end))
          return {};
        let lower = Math.min(start, end), span = Math.abs(start - end), dash = area.strokeStyle === "solid" ? void 0 : (area.strokeDasharray ?? "4,4").replace(",", " "), edges = start === end ? [start] : [start, end], nodes = [
          {
            kind: "rect",
            key: `${id}:fill`,
            x: horizontal ? lower : chart.x,
            y: horizontal ? chart.y : lower,
            width: horizontal ? span : chart.width,
            height: horizontal ? chart.height : span,
            style: {
              fill: area.fill ?? "color-mix(in oklch, var(--chart-foreground-muted) 12%, transparent)",
              fillOpacity: area.fillOpacity ?? 1
            }
          },
          ...edges.map((point, edge) => ({
            kind: "rule",
            key: `${id}:edge:${edge}`,
            x1: horizontal ? point : chart.x,
            x2: horizontal ? point : chart.x + chart.width,
            y1: horizontal ? chart.y : point,
            y2: horizontal ? chart.y + chart.height : point,
            style: {
              stroke: area.stroke ?? "var(--chart-foreground-muted)",
              strokeWidth: area.strokeWidth ?? 1,
              ...dash === void 0 ? {} : { strokeDasharray: dash }
            }
          }))
        ];
        return {
          nodes: [{ kind: "group", key: id, ariaHidden: !0, clip: chart, children: nodes }]
        };
      }
    }];
  });
}

// effect-ui/charts/bar-composed-engine-entry.ts
var options = (props, resourceId = props.id) => ({
  ...props,
  children: props.layers.map((layer, index) => {
    if (layer.kind === "barSquares" && layer.props.patternPreset === "diagonal") {
      let fill = `url(#${squarePatternId(resourceId, index)})`;
      return {
        ...layer,
        props: { ...layer.props, fill, stroke: layer.props.fill }
      };
    }
    if ((layer.kind === "area" || layer.kind === "line") && layer.props.catmullRomAlpha !== void 0) {
      let { catmullRomAlpha, ...presentation } = layer.props;
      return { ...layer, props: { ...presentation, curve: curveCatmullRom.alpha(catmullRomAlpha) } };
    }
    if (layer.kind === "tooltip") {
      let {
        rows: _rows,
        titleDataKey: _title,
        detailDataKey: _detail,
        includeDetail: _include,
        ...visual
      } = layer.props;
      return { kind: "tooltip", props: visual };
    }
    if (layer.kind !== "yAxis" && !(layer.kind === "barXAxis" && layer.props.type === "number"))
      return layer;
    let axis = String(layer.props.yAxisId ?? "left"), unit = layer.props.unit ?? (axis === "right" ? props.secondaryUnit : props.unit);
    return unit === void 0 ? layer : {
      ...layer,
      props: { ...layer.props, formatValue: (value) => formatTimeSeriesValue(value, unit) }
    };
  }),
  ...props.xDomain ? { xDomain: props.xDomain.map((x) => new Date(x)) } : {}
}), configuration = (kind, props, server = !1) => ({
  status: props.status ?? "ready",
  animationDuration: server ? 0 : props.animationDuration ?? 1100,
  yDomainTween: kind === "composed" && props.yDomainTween !== !1,
  yDomainTweenDuration: props.yDomainTweenDuration ?? 500,
  revealSignature: props.revealSignature ?? ""
}), interaction = (kind, props, server = !1) => ({
  ...initialInteraction(configuration(kind, props, server)),
  ...server ? { phaseClockReady: !0, revealReady: props.status !== "loading" } : {}
}), compile = (kind, props, state, draw, clock, tooltipExtension, resourceId) => {
  if (kind === "composed")
    return composedDefinition(props.id, options(props))(props.data, state, draw, clock, tooltipExtension);
  let definition = buildBarDefinition(props.data, {
    id: props.id,
    props: options(props, resourceId),
    state,
    onBuilt: draw,
    clock,
    ...tooltipExtension === void 0 ? {} : { tooltipExtension }
  }), references = barReferenceAreas(props);
  return references.length === 0 ? definition : { ...definition, controls: [...references, ...definition.controls ?? []] };
};
function cartesianFrame(kind, props) {
  let runtime = createChartRuntime2(), snapshot;
  try {
    return {
      scene: runtime.render(compile(kind, props, interaction(kind, props, !0), (value) => {
        snapshot = value;
      }, () => 0), plotServerSize(props, 320)),
      guideResources: snapshot?.guideResources ?? { nodes: [], css: [] },
      scope: cartesianCssScope(props.id).className,
      frontCss: snapshot?.frontCss ?? "",
      pulseCss: pulseClipCss(props.id, snapshot?.pulseClips ?? []),
      pulseClips: snapshot?.pulseClips ?? [],
      categories: snapshot?.categories ?? [],
      labelXs: snapshot?.labelXs ?? [],
      categoryStarts: snapshot?.categoryStarts ?? [],
      bandWidth: snapshot?.bandWidth ?? 0,
      margin: snapshot?.margin ?? { top: 40, right: 40, bottom: 40, left: 40 }
    };
  } finally {
    runtime.destroy();
  }
}
function cartesianScene(kind, props) {
  return cartesianFrame(kind, props).scene;
}
function mountCartesian(kind, element, initial, panel, notify = () => {}) {
  let props = initial, state = interaction(kind, props), snapshot, focused = null, disposed = !1, frame = 0, clock = () => performance.now(), surface = element.ownerDocument.createElement("div");
  surface.className = "ts-chart-host", surface.style.width = "100%", surface.style.height = "100%";
  let size = () => {
    element.style.position = "relative", Object.assign(element.style, plotStyle(props, 320));
    let legend = props.legendHoveredIndex, key = kind === "bar" ? "legend" : "bkmLegend";
    if (legend === null || legend === void 0)
      delete element.dataset[key];
    else
      element.dataset[key] = String(legend);
  };
  size(), element.append(surface);
  let schedule = () => {
    if (!disposed && !frame)
      frame = requestAnimationFrame(() => {
        frame = 0, redraw();
      });
  }, publishedPhase, publish = () => {
    let phase = timeSeriesChartPhase(state);
    if (element.dataset.chartPhase = phase, phase !== publishedPhase)
      publishedPhase = phase, notify({ index: focused, phase });
  }, observe = {
    sweep: (event) => {
      state = observeSweep(state, event), schedule();
    },
    drag: (kind, x, index) => {
      let {
        focusedIndex,
        focusSource: _source,
        ...changes
      } = observeDrag(state, { kind, x, index });
      if (state = { ...state, ...changes }, focusedIndex !== void 0)
        focused = Option9.getOrNull(focusedIndex), notify({ index: focused, phase: timeSeriesChartPhase(state) });
      schedule();
    },
    domains: (current, target, viewport) => {
      let tween = yDomainsTween(current, target), nextViewport = viewport === void 0 ? state.viewport : Option9.some(viewport);
      if (state.updateStep !== "snap" && JSON.stringify(state.domains) === JSON.stringify(current) && state.yTweens === tween && JSON.stringify(state.viewport) === JSON.stringify(nextViewport))
        return;
      state = {
        ...state,
        domains: current,
        viewport: nextViewport,
        yTweens: tween,
        ...state.updateStep === "snap" ? { updateStep: tween ? "glide" : "none", yDomainFrom: {} } : {}
      }, schedule();
    },
    deadline: (generation) => {
      let plan = phasePlan(state, !1);
      if (generation === state.generation && plan !== null)
        state = advanceInteraction(state, plan.next), schedule();
    },
    candidates: (indices) => {
      state = {
        ...state,
        focusCandidates: Option9.some(indices.filter((index) => index >= 0 && index < props.data.length))
      };
    },
    timing: (generation, elapsed, at) => {
      state = observePhaseTiming(state, { generation, elapsed, at }), schedule();
    },
    revealed: (generation) => {
      if (generation === state.generation)
        state = { ...state, revealReady: !0 }, schedule();
    }
  }, resource = kind === "bar" ? mountBarResource(element, observe, options(props), `${props.id}-live`, clock) : mountTimeSeriesResource({ drawingHost: element, visualRoot: void 0 }, observe, options(props), `${props.id}-live`, clock, { modelViewport: "RenderContext" }), attachment = panel === void 0 ? void 0 : acquireTooltipAttachment(surface, panel), tooltipExtension = panel === void 0 ? void 0 : nativeTooltip(panel, () => kind === "bar" && props.orientation === "horizontal", attachment?.park), renderer = new CartesianMotionRenderer, drawing = () => compile(kind, { ...props, id: `${props.id}-live` }, state, (next) => {
    snapshot = next;
  }, clock, tooltipExtension, props.id), paint = () => {
    if (publish(), snapshot)
      resource.draw(snapshot);
    resource.update(state, props.data, focused);
  }, hostOptions = () => ({
    definition: drawing(),
    renderer: renderer.get(void 0, props.animationDuration ?? 1100),
    idPrefix: `${props.id}-live`,
    ariaLabel: props.ariaLabel,
    ariaDescription: props.ariaDescription,
    ...plotHostSize(props, 320),
    onRender: paint,
    onFocusChange: (focus) => {
      let at = focus == null ? -1 : props.data.indexOf(focus.datum?.source ?? focus.datum);
      focused = at < 0 ? null : at, notify({ index: focused, phase: timeSeriesChartPhase(state) }), resource.update(state, props.data, focused);
    }
  }), host, redraw = () => {
    if (disposed || !host)
      return;
    resource.prepare?.(state, props.data), host.update(hostOptions());
  };
  try {
    resource.prepare?.(state, props.data), host = mountCartesianRenderer(surface, hostOptions(), () => resource), resource.attach(host, schedule);
  } catch (error) {
    try {
      resource.destroy();
    } finally {
      try {
        host?.destroy();
      } finally {
        attachment?.release(), surface.remove();
      }
    }
    throw error;
  }
  return {
    update(next) {
      if (next.id !== initial.id)
        throw TypeError("Chart id must remain stable while mounted");
      let replay = props.revealSignature !== next.revealSignature;
      if (props = next, size(), state = configureInteraction(state, configuration(kind, props)), kind === "bar")
        state = { ...state, phase: state.configuration.status };
      if (replay)
        focused = null, notify({ index: null, phase: timeSeriesChartPhase(state) });
      resource.configure?.(options(props)), redraw();
    },
    destroy() {
      disposed = !0, cancelAnimationFrame(frame);
      try {
        resource.destroy();
      } finally {
        try {
          host.destroy();
        } finally {
          attachment?.release(), surface.remove();
        }
      }
    }
  };
}
function cartesianTooltipRows(kind, props, row, includeMissing = !1) {
  if (kind === "composed")
    return composedTooltipRows(props.layers)(row);
  return resolveBarSeries(props.layers).filter((item) => includeMissing || props.missingValues !== "gap" || row[item.key] !== null && row[item.key] !== void 0).map((item) => {
    let stroke = (item.bar ?? item.squares)?.stroke, color = stroke === void 0 || stroke === "" ? item.fill : stroke;
    return {
      color: color === "" ? "var(--chart-line-primary)" : color,
      label: item.key,
      value: toNumber(row[item.key])
    };
  }).filter((item) => includeMissing || props.missingValues !== "gap" || Number.isFinite(item.value));
}
function cartesianSquareGradients(props) {
  if (props.orientation === "horizontal" || props.stacked === !0)
    return [];
  let config = options(props), series = resolveBarSeries(config.children), categories = props.data.map((row) => String(row[props.xDataKey ?? "name"])), datums = buildBarData(props.data, props.xDataKey ?? "name", series, props.missingValues), domains = configuredBarDomains(datums, categories, series, config), domain = domains.left ?? [0, 100], margin = { top: 40, right: 40, bottom: 40, left: 40, ...props.margin }, viewport = plotServerSize(props, 320), innerWidth = viewport.width - margin.left - margin.right, innerHeight = viewport.height - margin.top - margin.bottom;
  if (innerHeight <= 0)
    return [];
  let valueScales = barValueScales(domains, innerWidth, innerHeight, !1), plot = barPlot(categories, domain, innerWidth, innerHeight, config);
  return series.flatMap((item) => {
    let square = item.squares, valueScale = valueScales[item.yAxisId];
    if (square?.useGradient !== !0 || valueScale === void 0)
      return [];
    return datums.filter((value) => value.series === item.key).flatMap((datum) => {
      let frame = squareColumnFrame({
        centre: (plot.categoryBand(datum.category) ?? Number.NaN) + plot.bandWidth / 2,
        bandwidth: plot.bandWidth,
        baseline: valueScale(0),
        top: valueScale(datum.value),
        value: datum.value,
        slot: item.index,
        slots: series.length,
        groupGap: square.groupGap ?? 4,
        squareGap: square.squareGap ?? 3,
        fit: square.squareFit ?? !1
      });
      if (frame === null)
        return [];
      return [props.id, `${props.id}-live`].map((uid) => ({
        id: squarePaintIds(uid, item.index, datum.index).gradient,
        baseline: margin.top + frame.baseline,
        top: margin.top + frame.columnTop,
        stops: square.gradientStops !== void 0 && square.gradientStops.length >= 2 ? square.gradientStops : [
          { offset: 0, color: item.fill },
          { offset: 100, color: item.fill }
        ]
      }));
    });
  });
}
export {
  cartesianFrame,
  cartesianScene,
  cartesianSquareGradients,
  cartesianTooltipRows,
  mountCartesian
};
