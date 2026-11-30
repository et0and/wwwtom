// Built from shared Bklit TypeScript geometry, drawing and scoped lifecycles. MIT; see NOTICE.
// effect-ui/charts/radar-engine-entry.ts
import { createChartRuntime } from "@tanstack/charts/runtime";

// effect-ui/chart-core/radar/host.ts
import { motion } from "@tanstack/charts/motion";
import { mountChartRenderer } from "@tanstack/charts/renderer";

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

// effect-ui/chart-core/kit/entrance/entrance-origin.ts
var resolveEntranceOrigins = (createdAt, onResolved, resolveOnFrame, now) => {
  let id = requestAnimationFrame((frameTime) => {
    let resolvedAt = resolveOnFrame ? frameTime : now(), created = createdAt === "frame" ? frameTime : createdAt, stamp = resolvedAt - created > 40 ? resolvedAt : created;
    onResolved({ frame: stamp, motion: stamp + 16.666666666666668 });
  });
  return () => {
    cancelAnimationFrame(id);
  };
}, alignEntranceStart = (host, origins, createdAt, resolveOnFrame, now) => {
  let second = 0, cancelFirst = resolveEntranceOrigins(createdAt, (clocks) => {
    second = requestAnimationFrame(() => {
      for (let animation of (typeof host === "function" ? host() : host)?.getAnimations({
        subtree: !0
      }) ?? []) {
        let origin = animation instanceof CSSAnimation ? origins[animation.animationName] : void 0;
        if (origin !== void 0) {
          let fill = animation.effect?.getTiming().fill;
          if (fill !== "backwards" && fill !== "both")
            animation.effect?.updateTiming({ fill: fill === "forwards" ? "both" : "backwards" });
          animation.startTime = clocks[origin];
        }
      }
    });
  }, resolveOnFrame, now);
  return () => {
    cancelFirst(), cancelAnimationFrame(second);
  };
};

// effect-ui/chart-core/kit/interaction/keyboard-hold.ts
function createKeyboardHold(el, getInteraction) {
  let held = null, current = null, keyboardInput = !1, restoredByUs = !1, NAVIGATION_KEYS = /* @__PURE__ */ new Set([
    "ArrowRight",
    "ArrowLeft",
    "ArrowUp",
    "ArrowDown",
    "Home",
    "End"
  ]), samePoint = (a, b) => a === b || a !== null && b !== null && a.key === b.key && a.markId === b.markId && a.datumIndex === b.datumIndex, onFocus = (point) => {
    if (current = point, point !== null && keyboardInput)
      held = point, restoredByUs = !1;
  }, pointerTook = !1, pointer = null, keyboardOwns = !1, handedToPointer = !1, restore = () => {
    let point = held;
    if (point === null || samePoint(current, point) && !pointerTook)
      return;
    pointerTook = !1, restoredByUs = !0, getInteraction()?.setControlledFocus(point, { source: "programmatic" });
  }, key = (event) => {
    keyboardInput = NAVIGATION_KEYS.has(event.key), keyboardOwns ||= keyboardInput;
  }, move = (event) => {
    if (keyboardInput = !1, event.pointerType === "touch")
      return;
    pointer = { x: event.clientX, y: event.clientY }, handedToPointer = !1;
    let interaction = getInteraction();
    if (held === null && !keyboardOwns)
      return;
    let resolved = interaction ? interaction.resolvePointer(event.clientX, event.clientY) : null;
    if (resolved !== null)
      keyboardOwns = !1;
    if (held === null)
      return;
    if (interaction && resolved === null) {
      event.stopPropagation(), restore();
      return;
    }
    pointerTook = !0;
  }, down = (event) => {
    if (keyboardInput = !1, event.pointerType !== "touch")
      held = null, restoredByUs = !1, pointerTook = !1;
  }, leave = (event) => {
    let { target } = event;
    if (target === el && !(("pointerType" in event) && event.pointerType === "touch")) {
      if (pointer = null, handedToPointer)
        handedToPointer = !1, getInteraction()?.setControlledFocus(null, { source: "pointer" });
    }
    if (held === null || "pointerType" in event && event.pointerType === "touch" || !(target instanceof Element))
      return;
    if (target === el || target.classList.contains("ts-chart-surface"))
      restore();
  }, enter = (event) => {
    if (event.pointerType !== "touch")
      pointer = { x: event.clientX, y: event.clientY };
  }, blur = (event) => {
    if (event.relatedTarget instanceof Node && el.contains(event.relatedTarget))
      return;
    let wasHeld = held !== null;
    if (held = null, keyboardInput = !1, restoredByUs)
      restoredByUs = !1, getInteraction()?.setControlledFocus(null, { source: "pointer" });
    if (!(keyboardOwns || wasHeld) || pointer === null)
      return;
    keyboardOwns = !1;
    let interaction = getInteraction(), resolved = interaction?.resolvePointer(pointer.x, pointer.y) ?? null;
    if (interaction && resolved !== null)
      handedToPointer = !0, interaction.setControlledFocus(resolved, { source: "pointer" });
  };
  return el.addEventListener("keydown", key, !0), el.addEventListener("pointermove", move, !0), el.addEventListener("pointerdown", down, !0), el.addEventListener("pointerleave", leave, !0), el.addEventListener("pointerenter", enter), el.addEventListener("mouseleave", leave, !0), el.addEventListener("focusout", blur), {
    onFocus,
    destroy: () => {
      el.removeEventListener("keydown", key, !0), el.removeEventListener("pointermove", move, !0), el.removeEventListener("pointerdown", down, !0), el.removeEventListener("pointerleave", leave, !0), el.removeEventListener("pointerenter", enter), el.removeEventListener("mouseleave", leave, !0), el.removeEventListener("focusout", blur);
    },
    isHeld: () => held !== null,
    markKeyboard: () => {
      keyboardInput = !0;
    },
    setKeyboardFocus: (point) => {
      held = point, current = point, restoredByUs = !0, getInteraction()?.setControlledFocus(point, { source: "programmatic" });
    }
  };
}

// effect-ui/chart-core/kit/interaction/tap-focus.ts
var mountTapFocus = function(el, getInteraction, mode = "tap") {
  let down = /* @__PURE__ */ new Map, tapOk = !1, inside = (event) => event.target instanceof Node && el.contains(event.target), focusAt = (x, y) => {
    let interaction = getInteraction();
    interaction?.setControlledFocus(interaction.resolvePointer(x, y), { source: "pointer" });
  }, clear = () => getInteraction()?.setControlledFocus(null, { source: "pointer" }), onDown = (event) => {
    if (event.pointerType !== "touch")
      return;
    let within = inside(event);
    if (within)
      event.stopPropagation(), event.preventDefault();
    if (tapOk = down.size === 0, down.set(event.pointerId, { x: event.clientX, y: event.clientY }), mode === "press" && within)
      focusAt(event.clientX, event.clientY);
  }, onMove = (event) => {
    if (event.pointerType !== "touch")
      return;
    if (inside(event))
      event.stopPropagation();
    let origin = down.get(event.pointerId);
    if (origin && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 10) {
      if (tapOk = !1, mode === "press")
        clear();
    }
  }, onUp = (event) => {
    if (event.pointerType !== "touch" || !down.has(event.pointerId))
      return;
    let within = inside(event);
    if (within)
      event.stopPropagation();
    let wasTap = tapOk && down.size === 1;
    if (down.delete(event.pointerId), tapOk = !1, mode === "press")
      clear();
    else if (wasTap)
      if (within)
        focusAt(event.clientX, event.clientY);
      else
        clear();
  }, onCancel = (event) => {
    if (event.pointerType === "touch" && down.delete(event.pointerId)) {
      if (tapOk = !1, mode === "press")
        clear();
    }
  }, swallowClick = (event) => {
    if (mode === "tap" && event instanceof PointerEvent && event.pointerType === "touch")
      event.stopPropagation();
  }, mouseDown = (event) => {
    event.preventDefault();
  };
  return window.addEventListener("pointerdown", onDown, !0), window.addEventListener("pointermove", onMove, !0), window.addEventListener("pointerup", onUp, !0), window.addEventListener("pointercancel", onCancel, !0), el.addEventListener("click", swallowClick, !0), el.addEventListener("mousedown", mouseDown, !0), () => {
    window.removeEventListener("pointerdown", onDown, !0), window.removeEventListener("pointermove", onMove, !0), window.removeEventListener("pointerup", onUp, !0), window.removeEventListener("pointercancel", onCancel, !0), el.removeEventListener("click", swallowClick, !0), el.removeEventListener("mousedown", mouseDown, !0);
  };
};

// effect-ui/chart-core/radar/definition.ts
import { curveLinearClosed } from "d3-shape";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { defineChart } from "@tanstack/charts/scene";
import { polar, radialArea, radialDot, radialLine, radialText } from "@tanstack/charts/polar";

// effect-ui/chart-core/radar/focus.ts
var distanceToSegment = (a, b, x, y) => {
  let dx = b[0] - a[0], dy = b[1] - a[1], length = dx * dx + dy * dy, t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / length));
  return Math.hypot(x - (a[0] + t * dx), y - (a[1] + t * dy));
}, onSegment = (a, b, p) => Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) <= 0.000001 && (p[0] - a[0]) * (p[0] - b[0]) + (p[1] - a[1]) * (p[1] - b[1]) <= 0.000001, inside = (polygon, x, y) => {
  let hit = !1, prev = polygon.at(-1);
  for (let next of polygon) {
    if (prev) {
      if (onSegment(prev, next, [x, y]))
        return !0;
      if (prev[1] > y !== next[1] > y && x < (next[0] - prev[0]) * (y - prev[1]) / (next[1] - prev[1]) + prev[0])
        hit = !hit;
    }
    prev = next;
  }
  return hit;
}, createRadarFocus = (metricKeys, shapes) => {
  let order = new Map(metricKeys.map((key, index) => [key, index])), cache = /* @__PURE__ */ new WeakMap, polygonsOf = (points) => {
    let hit = cache.get(points);
    if (hit)
      return hit;
    let byMetric = /* @__PURE__ */ new Map;
    for (let point of points) {
      let { metric, series } = point.datum;
      if (series >= 0) {
        let bucket = byMetric.get(series) ?? /* @__PURE__ */ new Map;
        bucket.set(metric, [point.x, point.y]), byMetric.set(series, bucket);
      }
    }
    let out = /* @__PURE__ */ new Map;
    for (let [series, bucket] of byMetric)
      out.set(series, [...bucket.entries()].sort((l, r) => (order.get(l[0]) ?? 0) - (order.get(r[0]) ?? 0)).map(([, v]) => v));
    return cache.set(points, out), out;
  }, current = null, scaled = (polygon) => {
    let xs = polygon.map((v) => v[0]), ys = polygon.map((v) => v[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    return polygon.map(([vx, vy]) => [cx + (vx - cx) * 1.05, cy + (vy - cy) * 1.05]);
  }, hits = (series, polygon, x, y) => {
    let hot = series === current, shape = shapes.get(series), region = hot ? scaled(polygon) : polygon;
    if (inside(region, x, y))
      return !0;
    let scale = hot ? 1.05 : 1;
    if (shape?.showStroke !== !1) {
      let reach = (hot ? 3 : 2) / 2 * scale, prev = region.at(-1);
      for (let next of region) {
        if (prev && distanceToSegment(prev, next, x, y) <= reach)
          return !0;
        prev = next;
      }
    }
    if (shape?.showPoints !== !1) {
      let reach = ((hot ? 6 : 4) + 1) * scale;
      return region.some((vertex) => Math.hypot(vertex[0] - x, vertex[1] - y) <= reach);
    }
    return !1;
  }, ofSeries = (points, series) => points.filter((p) => p.datum.series === series);
  return {
    group: (points, { point }) => ofSeries(points, point.datum.series),
    navigation: (points) => {
      let first = /* @__PURE__ */ new Map;
      for (let point of points) {
        let { metric, series } = point.datum;
        if (series >= 0 && point.markId.includes("radar:area-")) {
          let held = first.get(series);
          if (!held || (order.get(metric) ?? 0) < (order.get(held.datum.metric) ?? 0))
            first.set(series, point);
        }
      }
      return [...first.values()].toSorted((l, r) => l.datum.series - r.datum.series);
    },
    resolve: (points, { x, y }) => {
      let polygons = polygonsOf(points);
      for (let series of [...polygons.keys()].reverse()) {
        let polygon = polygons.get(series);
        if (polygon && hits(series, polygon, x, y))
          return current = series, ofSeries(points, series);
      }
      current = null;
      let best = void 0, bestDistance = 22;
      for (let point of points) {
        let distance = point.markId === "radar:axis-labels" ? Math.hypot(point.x - x, point.y - y) : Number.POSITIVE_INFINITY;
        if (distance <= bestDistance)
          best = point, bestDistance = distance;
      }
      return best ? [best] : [];
    }
  };
};

// effect-ui/chart-core/radar/rows.ts
var RADAR_VALUE_MAX = 100, seriesRows = (datum, index, metrics) => metrics.map((metric) => ({
  label: metric.label,
  metric: metric.key,
  series: index,
  value: datum.values[metric.key] ?? 0
})), ringRows = (level, levels, metrics) => metrics.map((metric, i) => ({
  angle: 360 - (i * 360 / metrics.length + 180 / metrics.length),
  label: metric.label,
  metric: metric.key,
  series: -1,
  value: (level + 1) * 100 / levels
})), metricRows = (metrics, value) => metrics.map((metric) => ({ label: metric.label, metric: metric.key, series: -1, value }));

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

// effect-ui/chart-core/kit/motion/enter-transition.ts
var DEFAULT_ENTER_SPRING = { damping: 15, mass: 1, stiffness: 100 }, DEFAULT_ENTER_MS = 1100, KEYWORD_EASES = /* @__PURE__ */ new Set([
  "linear",
  "ease",
  "ease-in",
  "ease-out",
  "ease-in-out"
]), isKeywordEase = (ease) => isString(ease) && KEYWORD_EASES.has(ease), isEaseFn = (ease) => isFunction(ease), isBezier = (ease) => Array.isArray(ease) && ease.length === 4, toEaseFn = (ease) => {
  if (isEaseFn(ease))
    return ease;
  return isBezier(ease) ? cubicBezier(...ease) : REVEAL_EASING;
}, toCssEase = (ease, fallback = REVEAL_CSS_EASE) => isBezier(ease) ? `cubic-bezier(${ease.join(",")})` : fallback, toMotionTransition = (transition, options = {}) => {
  let {
    spring = DEFAULT_ENTER_SPRING,
    durationMs = DEFAULT_ENTER_MS,
    keywordEases = !1
  } = options;
  if (transition?.type === "spring")
    return {
      damping: transition.damping ?? spring.damping,
      mass: transition.mass ?? spring.mass,
      stiffness: transition.stiffness ?? spring.stiffness,
      type: "spring"
    };
  let duration = transition?.duration === void 0 ? durationMs : transition.duration * 1000, ease = transition?.ease;
  if (keywordEases && isKeywordEase(ease))
    return { duration, easing: ease, type: "tween" };
  return { duration, easing: toEaseFn(ease), type: "tween" };
};

// effect-ui/chart-core/radar/transition.ts
var RADAR_ENTER_SPRING = { damping: 20, mass: 1, stiffness: 60 }, toChartTransition = (transition) => toMotionTransition(transition, { spring: RADAR_ENTER_SPRING });

// effect-ui/chart-core/radar/definition.ts
var joinClasses = (...names) => names.filter(Boolean).join(" "), MS_BASE_DURATION = 1100, GRID_STAGGER_MS = 80, SPOKE_STAGGER_MS = 50, SERIES_STAGGER_MS = 150, SERIES_BASE_MS = 200, LEVEL_LABEL_STAGGER_MS = 60, GRID_SPRING = { damping: 15, mass: 1, stiffness: 100, type: "spring" }, MOTION_REST_PX = { delta: 0.5, speed: 2 }, spokeSpring = (radius) => ({
  damping: 15,
  mass: 1,
  restDelta: MOTION_REST_PX.delta / radius,
  restSpeed: MOTION_REST_PX.speed / radius,
  stiffness: 80,
  type: "spring"
}), LABEL_TWEEN = { duration: 500, type: "tween" }, INSTANT = { duration: 0, type: "tween" }, LABEL_FILL = "var(--chart-label, oklch(0.65 0.01 260))", LABEL_MARK_ID = "radar:axis-labels", FILL_REST = 0.15, STROKE_REST = 2, DOT_REST = 4, LABEL_OFFSET = 24, LABEL_FONT = 11, LEVEL_FONT = 9, enterMotion = (animate, delayMs, transition, perDatumMs = 0) => {
  if (!animate)
    return !1;
  return (ctx) => ctx.phase === "enter" ? { delay: delayMs + ctx.datumIndex * perDatumMs, transition } : { transition: INSTANT };
}, seriesEnter = (animate, delay, transition) => {
  if (!animate)
    return !1;
  return (ctx) => ctx.phase === "enter" ? { delay, transition } : !1;
}, gridMarks = (o, keys, df, gridStagger, gridTransition) => {
  let marks = [];
  if (o.grid) {
    for (let level = 0;level < o.levels; level += 1)
      marks.push(radialLine(ringRows(level, o.levels, o.metrics), {
        angle: "angle",
        angleScale: "ring",
        className: o.grid.className ?? "",
        curve: curveLinearClosed,
        id: `radar:ring-${level}-${o.motionReplayKey}`,
        key: "metric",
        motion: enterMotion(o.animate, level * gridStagger, gridTransition),
        radius: "value",
        states: [],
        stroke: o.grid.stroke ?? "var(--bkm-border)",
        strokeOpacity: o.grid.strokeOpacity ?? 0.6,
        strokeWidth: 1,
        z: "series"
      }));
    if (o.grid.showLabels ?? !0) {
      let levelRows = Array.from({ length: o.levels }, (_, level) => ({
        label: String((level + 1) * RADAR_VALUE_MAX / o.levels),
        metric: keys[0] ?? "",
        series: -1,
        value: (level + 1) * RADAR_VALUE_MAX / o.levels
      }));
      marks.push(radialText(levelRows, {
        angle: "metric",
        anchor: "start",
        baseline: "middle",
        className: "bkm-radar-levels",
        dx: 4,
        fill: "var(--chart-foreground-muted)",
        fontSize: LEVEL_FONT,
        id: `radar:level-labels-${o.motionReplayKey}`,
        key: "value",
        motion: enterMotion(o.animate, o.levels * gridStagger * 0.5, LABEL_TWEEN, LEVEL_LABEL_STAGGER_MS * df),
        radius: "value",
        states: [],
        text: "label"
      }));
    }
  }
  return marks;
}, axisMarks = (o, keys) => {
  let marks = [];
  if (o.axis) {
    let spoke = spokeSpring(o.radius);
    for (let [i, key] of keys.entries())
      marks.push(radialLine([
        { label: "", metric: key, series: -1, value: 0 },
        { label: "", metric: key, series: -1, value: RADAR_VALUE_MAX }
      ], {
        angle: "metric",
        className: o.axis.className ?? "",
        id: `radar:spoke-${i}`,
        key: "value",
        motion: enterMotion(o.animate, i * SPOKE_STAGGER_MS, spoke),
        radius: "value",
        states: [],
        stroke: o.axis.stroke ?? "var(--bkm-border)",
        strokeOpacity: o.axis.strokeOpacity ?? 0.6,
        strokeWidth: 1,
        z: "series"
      }));
  }
  return marks;
}, labelMarks = (o) => {
  if (o.labels === void 0)
    return [];
  let options = {
    angle: "metric",
    anchor: "middle",
    baseline: "middle",
    className: joinClasses("bkm-radar-axis-labels", o.labels.interactive === !0 && "bkm-radar-label-i", o.labels.className),
    fill: LABEL_FILL,
    fontSize: o.labels.fontSize ?? LABEL_FONT,
    fontWeight: 500,
    id: LABEL_MARK_ID,
    key: "metric",
    motion: !1,
    radius: RADAR_VALUE_MAX,
    radiusOffset: o.labels.offset ?? LABEL_OFFSET,
    states: [],
    text: "label"
  };
  return [
    radialText(metricRows(o.metrics, RADAR_VALUE_MAX), o.areaRenderer === void 0 ? options : { ...options, renderer: o.areaRenderer })
  ];
}, buildDefinition = (o) => {
  let keys = o.metrics.map((m) => m.key), df = o.enterDurationMs / MS_BASE_DURATION, gridStagger = GRID_STAGGER_MS * o.staggerScale * df, seriesBase = (o.levels * gridStagger + SERIES_BASE_MS) * df, seriesTransition = toChartTransition(o.enterTransition), gridTransition = o.enterTransition === void 0 ? GRID_SPRING : toMotionTransition(o.enterTransition, {
    spring: { stiffness: 100, damping: 10, mass: 1 },
    keywordEases: !0
  }), marks = [
    ...gridMarks(o, keys, df, gridStagger, gridTransition),
    ...axisMarks(o, keys),
    ...labelMarks(o)
  ], drawn = o.areas.flatMap((area) => {
    let datum = o.data.at(area.index);
    return datum === void 0 ? [] : [{ area, datum }];
  });
  for (let { area, datum } of drawn) {
    let rows = seriesRows(datum, area.index, o.metrics), delay = seriesBase + area.index * SERIES_STAGGER_MS * o.staggerScale * df, seriesMotion = seriesEnter(o.animate, delay, seriesTransition), areaOptions = {
      angle: "metric",
      className: joinClasses(`bkm-radar-area bkm-radar-s${area.index} bkm-radar-role${area.role}`, area.className),
      color: "series",
      curve: curveLinearClosed,
      fill: area.color,
      fillOpacity: FILL_REST,
      id: `radar:area-${area.index}-role-${area.role}`,
      key: "metric",
      motion: o.areaRenderer === void 0 ? seriesMotion : !1,
      radius: "value",
      stroke: area.showStroke ? area.color : "none",
      strokeWidth: STROKE_REST,
      z: "series"
    };
    if (marks.push(radialArea(rows, o.areaRenderer === void 0 ? areaOptions : { ...areaOptions, renderer: o.areaRenderer })), area.showPoints) {
      let dotOptions = {
        angle: "metric",
        className: `bkm-radar-dot bkm-radar-s${area.index} bkm-radar-role${area.role}`,
        color: "series",
        fill: area.color,
        id: `radar:dot-${area.index}-role-${area.role}`,
        key: "metric",
        motion: o.areaRenderer === void 0 ? seriesMotion : !1,
        r: DOT_REST,
        radius: "value",
        stroke: "var(--chart-background)",
        strokeWidth: 2
      };
      marks.push(radialDot(rows, o.areaRenderer === void 0 ? dotOptions : { ...dotOptions, renderer: o.areaRenderer }));
    }
  }
  let shapes = /* @__PURE__ */ new Map;
  for (let area of o.areas) {
    let held = shapes.get(area.index);
    shapes.set(area.index, {
      showPoints: area.showPoints || held?.showPoints === !0,
      showStroke: area.showStroke || held?.showStroke === !0
    });
  }
  let spec = {
    focus: createRadarFocus(keys, shapes),
    focusRing: !1,
    margin: o.margin,
    motion: (ctx) => ctx.phase === "update" ? !1 : void 0,
    marks: [
      polar({
        id: "radar",
        marks,
        scales: {
          angle: { scale: scalePoint().domain(keys) },
          radius: { scale: scaleLinear().domain([0, RADAR_VALUE_MAX]) },
          ring: { channel: "angle", scale: scaleLinear().domain([0, 360]) }
        }
      })
    ],
    scales: { x: null, y: null },
    tooltip: !1
  };
  return defineChart(spec, { focus: spec.focus });
}, isAreaPoint = (point) => point.datum.series >= 0 && /^radar:(?:area|glow|dot)-/u.test(point.markId);

// effect-ui/chart-core/radar/extract.ts
function extract(children) {
  let grid, axis, labels, areas = [];
  for (let child of children)
    switch (child.kind) {
      case "grid":
        grid = child.props;
        break;
      case "axis":
        axis = child.props;
        break;
      case "labels":
        labels = child.props;
        break;
      case "area":
        areas.push(child.props);
        break;
    }
  return { grid, axis, labels, areas };
}

// effect-ui/chart-core/radar/area.ts
var CHART_PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)"
];
var DEFAULT_RADAR_COLORS = [...CHART_PALETTE], radarAreaColor = (a, data) => a.color ?? data.at(a.index)?.color ?? DEFAULT_RADAR_COLORS.at(a.index % DEFAULT_RADAR_COLORS.length) ?? "var(--chart-1)";

// effect-ui/chart-core/radar/build.ts
function radarDefinition(props, areaRenderer) {
  let { areas, ...parts } = extract(props.children);
  return buildDefinition({
    ...areaRenderer === void 0 ? {} : { areaRenderer },
    ...parts.grid === void 0 ? {} : { grid: parts.grid },
    ...parts.axis === void 0 ? {} : { axis: parts.axis },
    ...parts.labels === void 0 ? {} : { labels: parts.labels },
    motionReplayKey: props.motionReplayKey ?? "",
    data: props.data,
    metrics: props.metrics,
    areas: areas.map((area, role) => ({ ...area, role })).filter((a) => Number.isInteger(a.index) && a.index >= 0 && a.index < props.data.length).map((a) => ({
      ...a,
      color: radarAreaColor(a, props.data),
      showGlow: a.showGlow ?? !0,
      showPoints: a.showPoints ?? !0,
      showStroke: a.showStroke ?? !0
    })),
    levels: props.levels ?? 5,
    margin: props.margin ?? 60,
    radius: Math.max(1, ((props.size ?? 400) - (props.margin ?? 60) * 2) / 2),
    animate: props.animate ?? !0,
    enterDurationMs: props.enterDurationMs ?? 1100,
    staggerScale: props.staggerScale ?? 1,
    ...props.enterTransition === void 0 ? {} : { enterTransition: props.enterTransition }
  });
}

// effect-ui/chart-core/ring/compose-layers.ts
var escapeAttribute = (value) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"), splitLayers = (nodes, defaultRenderer, customRenderer) => {
  let layers = [], custom = !1, append = (renderer, next) => {
    let previous = layers.at(-1);
    if (previous?.renderer === renderer)
      previous.nodes.push(...next);
    else
      layers.push({ nodes: next, renderer });
  };
  for (let node of nodes)
    if (node.renderer !== void 0) {
      let renderer = node.renderer === customRenderer ? customRenderer : defaultRenderer;
      custom ||= renderer !== defaultRenderer;
      let { renderer: _renderer, ...clean } = node;
      append(renderer, [clean]);
    } else if (node.kind === "group") {
      let inner = splitLayers(node.children, defaultRenderer, customRenderer);
      if (inner.custom) {
        custom = !0;
        for (let layer of inner.layers)
          append(layer.renderer, [{ ...node, children: layer.nodes }]);
      } else
        append(defaultRenderer, [node]);
    } else
      append(defaultRenderer, [node]);
  return { custom, layers };
}, renderLayers = (scene, defaultRenderer, customRenderer) => {
  let layers = splitLayers(scene.nodes, defaultRenderer, customRenderer).layers;
  if (layers[0]?.renderer !== defaultRenderer)
    layers.unshift({ nodes: [], renderer: defaultRenderer });
  if (layers.at(-1)?.renderer !== defaultRenderer)
    layers.push({ nodes: [], renderer: defaultRenderer });
  let top = layers.at(-1);
  if (top !== void 0 && scene.focusGuides !== void 0 && scene.focusGuides.length > 0)
    top.guides = scene.focusGuides;
  return layers;
}, layerScene = (scene, layer, index) => {
  let { focusGuides: _guides, ...base } = scene;
  return {
    ...base,
    ...layer.guides === void 0 ? {} : { focusGuides: layer.guides },
    nodes: layer.nodes,
    theme: index === 0 ? scene.theme : { ...scene.theme, background: "transparent" }
  };
}, layerOptions = (options, index, animate) => {
  let { animation, className: _className, ...base } = options;
  return {
    ...base,
    ...animate && animation !== void 0 ? { animation } : {},
    idPrefix: `${options.idPrefix ?? "ts-chart"}-layer-${index}`,
    tabIndex: -1
  };
};
var composeLayers = (defaultRenderer, customRenderer) => {
  let renderer = {
    ...defaultRenderer.capabilities === void 0 ? {} : { capabilities: defaultRenderer.capabilities },
    id: `layers:${defaultRenderer.id}`,
    mount: (container, requestRender) => {
      let root = container.querySelector(":scope > .ts-chart-layers") ?? container.ownerDocument.createElement("div");
      if (root.parentElement !== container)
        container.replaceChildren(root);
      let listeners = /* @__PURE__ */ new Set, mounted = [], rendered = [], unsubscribe, current, destroyed = !1, defaultSurface = () => mounted.findLast((layer) => layer.renderer === defaultRenderer)?.surface, mountAll = (layers, adopt) => {
        let existing = [...root.querySelectorAll(":scope > .ts-chart-layer")], canAdopt = adopt && existing.length === layers.length;
        if (!canAdopt)
          root.replaceChildren();
        mounted = layers.map((layer, index) => {
          let host = existing[index];
          if (!canAdopt || host === void 0)
            host = container.ownerDocument.createElement("div"), host.className = "ts-chart-layer absolute inset-0 w-full h-full pointer-events-none", host.dataset.tsChartLayer = String(index), host.setAttribute("aria-hidden", "true"), root.append(host);
          return { renderer: layer.renderer, surface: layer.renderer.mount(host, requestRender) };
        });
      };
      return {
        clientToScene: (scene, clientX, clientY) => {
          let bounds = root.getBoundingClientRect();
          return bounds.width === 0 || bounds.height === 0 ? null : {
            x: (clientX - bounds.left) / bounds.width * scene.width,
            y: (clientY - bounds.top) / bounds.height * scene.height
          };
        },
        destroy: () => {
          if (destroyed)
            return;
          destroyed = !0, unsubscribe?.(), listeners.clear();
          for (let layer of mounted)
            layer.surface.destroy();
          mounted = [];
        },
        get defaultElement() {
          return defaultSurface()?.defaultElement ?? defaultSurface()?.element ?? root;
        },
        element: root,
        getPresentationPoints: () => defaultSurface()?.getPresentationPoints?.(),
        get layers() {
          return mounted.map((layer) => layer.surface);
        },
        paintFocus: (focus, pointer, cursor, options) => {
          if (current === void 0 || destroyed)
            return;
          let nodes = [], presented = !1;
          return mounted.forEach((layer, index) => {
            let result = layer.surface.paintFocus(focus, pointer, cursor, options);
            presented ||= result !== void 0, nodes.push(...result?.nodes ?? rendered[index]?.nodes ?? []);
          }), presented ? { ...current, nodes } : void 0;
        },
        render: (scene, options) => {
          if (destroyed)
            return;
          if (root.className = options.className === void 0 ? "ts-chart ts-chart-layers block relative w-full h-full overflow-visible" : `ts-chart ts-chart-layers block relative w-full h-full overflow-visible ${options.className}`, root.setAttribute("role", "img"), root.setAttribute("aria-roledescription", "chart"), root.setAttribute("aria-label", options.ariaLabel), options.ariaDescription)
            root.setAttribute("aria-description", options.ariaDescription);
          else
            root.removeAttribute("aria-description");
          root.tabIndex = options.tabIndex ?? 0, root.dataset.tsChartWidth = String(scene.width), root.dataset.tsChartHeight = String(scene.height);
          let next = renderLayers(scene, defaultRenderer, customRenderer), reused = mounted.length === next.length && mounted.every((layer, index) => layer.renderer === next[index]?.renderer);
          if (!reused) {
            let adopt = mounted.length === 0;
            unsubscribe?.();
            for (let layer of mounted)
              layer.surface.destroy();
            mountAll(next, adopt), unsubscribe = defaultSurface()?.subscribePresentationPoints?.((points) => {
              for (let listener of listeners)
                listener(points);
            });
          }
          mounted.forEach((layer, index) => {
            let nextLayer = next[index];
            if (nextLayer !== void 0)
              layer.surface.render(layerScene(scene, nextLayer, index), layerOptions(options, index, reused));
          }), rendered = next, current = scene;
        },
        renderer,
        subscribePresentationPoints: (listener) => (listeners.add(listener), () => {
          listeners.delete(listener);
        }),
        supportsStateFocus: !0
      };
    },
    prerender: (scene, options) => {
      let className = options.className ? `ts-chart ts-chart-layers block relative w-full h-full overflow-visible ${options.className}` : "ts-chart ts-chart-layers block relative w-full h-full overflow-visible", description = options.ariaDescription ? ` aria-description="${escapeAttribute(options.ariaDescription)}"` : "", layers = renderLayers(scene, defaultRenderer, customRenderer).map((layer, index) => {
        let { className: _className, ...baseOptions } = options, inner = layer.renderer.prerender(layerScene(scene, layer, index), {
          ...baseOptions,
          idPrefix: `${options.idPrefix ?? "ts-chart"}-layer-${index}`,
          tabIndex: -1
        });
        return `<div class="ts-chart-layer absolute inset-0 w-full h-full pointer-events-none" data-ts-chart-layer="${index}" aria-hidden="true">${inner}</div>`;
      });
      return `<div class="${escapeAttribute(className)}" role="img" aria-roledescription="chart" aria-label="${escapeAttribute(options.ariaLabel)}"${description} tabindex="${options.tabIndex ?? 0}" data-ts-chart-width="${Math.round(scene.width)}" data-ts-chart-height="${Math.round(scene.height)}">${layers.join("")}</div>`;
    }
  };
  return renderer;
};

// effect-ui/chart-core/ring/svg-layer.ts
var SVG_NS = "http://www.w3.org/2000/svg";
var setOrRemove = (element, name, value) => {
  if (value === void 0)
    element.removeAttribute(name);
  else
    element.setAttribute(name, String(value));
};
var createSvgLayer = (id, mount) => {
  let layer = {
    compose: (renderer) => composeLayers(renderer, layer),
    id,
    kind: "chart-layer-renderer",
    mount: (container) => {
      let svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("class", "block overflow-visible absolute inset-0 w-full h-full"), container.replaceChildren(svg);
      let { destroy, render } = mount(svg, layer);
      return {
        destroy,
        element: svg,
        paintFocus: () => {
          return;
        },
        render: (scene, ...rest) => {
          svg.setAttribute("viewBox", `0 0 ${scene.width} ${scene.height}`), render(scene, ...rest);
        },
        renderer: layer,
        supportsStateFocus: !0
      };
    },
    prerender: () => ""
  };
  return layer;
};

// effect-ui/chart-core/radar/area-visual.ts
import { animateSingleValue, motionValue } from "motion-dom-effect-ui-charts";

// effect-ui/chart-core/radar/motion-node.ts
import { createAnimationState, SVGVisualElement } from "motion-dom-effect-ui-charts";
function mountRadarVisual(element, latestValues, props, animate = !0) {
  let visual = new SVGVisualElement({
    visualState: {
      latestValues,
      renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {}, attrs: {} }
    },
    props,
    presenceContext: null,
    reducedMotionConfig: "user"
  }), animation = createAnimationState(visual);
  visual.animationState = animation, visual.mount(element);
  let apply = (next, shouldAnimate) => {
    if (visual.update(next, null), shouldAnimate)
      animation.animateChanges();
    else if (typeof next.animate === "object" && next.animate !== null && !Array.isArray(next.animate)) {
      for (let [name, value] of Object.entries(next.animate))
        if (typeof value === "number" || typeof value === "string")
          visual.getValue(name, value)?.jump(value);
    }
    visual.render();
  };
  return apply(props, animate), {
    update(next, shouldAnimate = !0) {
      apply(next, shouldAnimate);
    },
    destroy() {
      for (let value of visual.values.values())
        value.stop();
      visual.unmount();
    }
  };
}

// effect-ui/chart-core/kit/motion/transition-options.ts
import { Predicate } from "effect";

// effect-ui/chart-core/kit/motion/phase.ts
var DEFAULT_ANIMATION_DURATION_MS = 1100, DEFAULT_ANIMATION_EASING = `cubic-bezier(${REVEAL_BEZIER.join(", ")})`, DEFAULT_CHART_ENTER_TRANSITION = {
  duration: DEFAULT_ANIMATION_DURATION_MS / 1000,
  ease: REVEAL_BEZIER,
  type: "tween"
};

// effect-ui/chart-core/kit/motion/transition-options.ts
var isGenerator = (value) => Predicate.isFunction(value), singleEase = (value) => {
  if (Predicate.isFunction(value))
    return value;
  if (Predicate.isString(value))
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
  if (value.length === 4 && Predicate.isNumber(a) && Predicate.isNumber(b) && Predicate.isNumber(c) && Predicate.isNumber(d))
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
    options.ease = !Predicate.isString(ease) && !Predicate.isFunction(ease) && ease.some((value) => !Predicate.isNumber(value)) ? ease.map((value) => {
      if (Predicate.isNumber(value))
        throw TypeError("Mixed Motion easing list");
      return singleEase(value);
    }) : singleEase(ease);
  return options;
};

// effect-ui/chart-core/radar/area-visual.ts
var SVG_NS2 = "http://www.w3.org/2000/svg", hoverStrokeWidth = (hovered) => hovered ? 3 : 2, areaClasses = "cursor-pointer [&[data-static]]:[opacity:1] [&[data-static][data-muted]]:[opacity:0.3] [&[data-static]]:[transform:none] [&[data-static][data-hovered]]:[transform:scale(1.05)]";
function createRadarAreaVisual(initialProps, initialArea, publish) {
  let element = document.createElementNS(SVG_NS2, "g"), path = document.createElementNS(SVG_NS2, "path"), progress = motionValue(0), props = initialProps, area = initialArea, hovered = null, complete = initialProps.animate === !1, lastDelay, lastKey, pathVisual, circles = /* @__PURE__ */ new Map;
  element.setAttribute("class", areaClasses), path.setAttribute("class", "[stroke-linejoin:round] [fill:var(--bkm-radar-area-color)] [stroke:var(--bkm-radar-area-color)] [&[data-no-stroke]]:stroke-none [filter:none] [&[data-glow]]:[filter:drop-shadow(0_0_12px_var(--bkm-radar-area-color))] [&[data-complete]]:[fill-opacity:0.15] [&[data-complete][data-hovered]]:[fill-opacity:0.35] [&[data-complete]]:[stroke-width:2] [&[data-complete][data-hovered]:not([data-no-stroke])]:[stroke-width:3] [&[data-complete][data-no-stroke]]:[stroke-width:0]"), element.append(path);
  let groupProps = () => ({
    animate: {
      opacity: hovered !== null && hovered !== area.index ? 0.3 : 1,
      scale: hovered === area.index ? 1.05 : 1
    },
    transition: {
      opacity: { duration: 0.15 },
      scale: { type: "spring", stiffness: 400, damping: 25 }
    }
  }), groupVisual, createGroupVisual = () => mountRadarVisual(element, { opacity: props.animate === !1 ? 1 : 0, scale: 1 }, groupProps()), pathProps = () => ({
    animate: {
      fillOpacity: hovered === area.index ? 0.35 : 0.15,
      strokeWidth: area.showStroke === !1 ? 0 : hoverStrokeWidth(hovered === area.index)
    },
    transition: { fillOpacity: { duration: 0.2 }, strokeWidth: { duration: 0.2 } }
  }), paint = () => {
    let datum = props.data[area.index], radius = ((props.size ?? 400) - (props.margin ?? 60) * 2) / 2, current = complete ? 1 : progress.get(), points = props.metrics.map((metric, index) => {
      let angle = index * Math.PI * 2 / props.metrics.length - Math.PI / 2, distance = (datum?.values[metric.key] ?? 0) / 100 * radius * current;
      return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
    });
    path.setAttribute("d", points.length === 0 ? "" : `M ${points.map((point) => `${point.x},${point.y}`).join(" L ")} Z`);
    let color = radarAreaColor(area, props.data);
    path.style.setProperty("--bkm-radar-area-color", color), path.toggleAttribute("data-no-stroke", area.showStroke === !1), path.toggleAttribute("data-glow", area.showGlow !== !1 && hovered === area.index), path.toggleAttribute("data-complete", complete), path.toggleAttribute("data-hovered", hovered === area.index);
    let seen = /* @__PURE__ */ new Set;
    for (let [index, metric] of props.metrics.entries()) {
      if (datum === void 0 || area.showPoints === !1)
        break;
      let target = points[index];
      if (target === void 0)
        continue;
      let key = `${metric.key.length}:${metric.key}:${index}`;
      seen.add(key);
      let circle = circles.get(key);
      if (circle === void 0)
        circle = document.createElementNS(SVG_NS2, "circle"), circles.set(key, circle);
      circle.setAttribute("cx", String(target.x)), circle.setAttribute("cy", String(target.y)), circle.setAttribute("class", "[r:4px] [&[data-hovered]]:[r:6px] [fill:var(--bkm-radar-point-color)] [stroke:var(--chart-background)] [stroke-width:2]"), circle.toggleAttribute("data-hovered", hovered === area.index), circle.style.setProperty("--bkm-radar-point-color", color), element.append(circle);
    }
    for (let [key, circle] of circles)
      if (!seen.has(key))
        circle.remove(), circles.delete(key);
  }, release = progress.on("change", (value) => {
    if (!complete && value >= 1)
      complete = !0, pathVisual?.destroy(), pathVisual = void 0;
    paint(), publish();
  }), configure = (nextProps, nextArea) => {
    if (props = nextProps, area = nextArea, element.setAttribute("class", [areaClasses, area.className ?? ""].filter(Boolean).join(" ")), element.toggleAttribute("data-static", props.animate === !1), element.toggleAttribute("data-muted", hovered !== null && hovered !== area.index), element.toggleAttribute("data-hovered", hovered === area.index), props.animate === !1)
      progress.stop(), complete = !0, progress.set(1), groupVisual?.destroy(), groupVisual = void 0, pathVisual?.destroy(), pathVisual = void 0, element.style.removeProperty("opacity"), element.style.removeProperty("transform");
    if (paint(), props.data[area.index] === void 0)
      groupVisual?.destroy(), groupVisual = void 0, pathVisual?.destroy(), pathVisual = void 0, path.removeAttribute("fill-opacity"), path.removeAttribute("stroke-width"), element.remove();
    else if (props.animate !== !1) {
      if (groupVisual ??= createGroupVisual(), groupVisual?.update(groupProps()), !complete)
        pathVisual ??= mountRadarVisual(path, {}, pathProps()), pathVisual.update(pathProps());
    }
    let factor = (props.enterDurationMs ?? 1100) / 1100, gridStagger = 0.08 * (props.staggerScale ?? 1) * factor, delay = ((props.levels ?? 5) * gridStagger + 0.2) * factor + area.index * 0.15 * (props.staggerScale ?? 1) * factor, key = `${props.motionReplayKey ?? ""}-${area.index}`;
    if (lastDelay !== delay || lastKey !== key) {
      if (lastDelay = delay, lastKey = key, props.animate === !1)
        return;
      complete = !1, progress.stop(), progress.set(0), animateSingleValue(progress, 1, {
        ...mountProgressOptions(props.enterTransition),
        delay
      });
    }
  };
  return configure(props, area), {
    element,
    configure,
    progress: () => complete ? 1 : progress.get(),
    hover(index) {
      if (hovered = index, element.toggleAttribute("data-muted", hovered !== null && hovered !== area.index), element.toggleAttribute("data-hovered", hovered === area.index), groupVisual?.update(groupProps()), !complete)
        pathVisual?.update(pathProps());
      paint();
    },
    destroy() {
      release(), progress.destroy(), pathVisual?.destroy(), groupVisual?.destroy(), element.remove();
    }
  };
}

// effect-ui/chart-core/radar/label-visual.ts
import { motionValue as motionValue2 } from "motion-dom-effect-ui-charts";
function createRadarLabelVisual(parent, initial, interactive, animate, delay, observe) {
  let element = document.createElementNS(SVG_NS, "g"), text = document.createElementNS(SVG_NS, "text"), x = motionValue2(animate ? 0 : initial.x), y = motionValue2(animate ? 0 : initial.y);
  element.dataset.tsKey = initial.key, element.append(text), parent.append(element), text.setAttribute("x", "0"), text.setAttribute("y", "0"), text.classList.add("pointer-events-auto");
  let position = () => {
    observe({ x: x.get(), y: y.get() });
  }, releaseX = x.on("change", position), releaseY = y.on("change", position), options = (node) => ({
    style: { x, y },
    animate: { opacity: 1, x: node.x, y: node.y },
    transition: animate ? {
      opacity: { duration: 0.5, delay },
      x: { type: "spring", stiffness: 80, damping: 15 },
      y: { type: "spring", stiffness: 80, damping: 15 }
    } : { duration: 0 }
  }), paint = (node, isInteractive) => {
    text.setAttribute("opacity", isInteractive ? "0.8" : "1"), text.textContent = node.text, setOrRemove(text, "text-anchor", node.anchor), setOrRemove(text, "dominant-baseline", node.baseline), setOrRemove(text, "font-size", node.fontSize), setOrRemove(text, "font-weight", node.fontWeight), setOrRemove(text, "fill", node.style?.fill);
  };
  paint(initial, interactive), position();
  let visual = mountRadarVisual(element, { opacity: animate ? 0 : 1, x: x.get(), y: y.get() }, options(initial), animate);
  return {
    element,
    update(node, isInteractive, shouldAnimate) {
      animate = shouldAnimate, paint(node, isInteractive), visual.update(options(node), animate);
    },
    destroy() {
      releaseX(), releaseY(), visual.destroy(), x.destroy(), y.destroy(), element.remove();
    }
  };
}

// effect-ui/chart-core/radar/label-layer.ts
var labelGroup = (nodes) => {
  for (let node of nodes) {
    if (node.kind !== "group")
      continue;
    if (node.className?.split(/\s+/u).includes("bkm-radar-axis-labels") === !0)
      return node;
    let nested = labelGroup(node.children);
    if (nested !== void 0)
      return nested;
  }
  return;
};
function mountRadarLabels(parent, positions, publish) {
  let root = document.createElementNS(SVG_NS, "g"), visuals = /* @__PURE__ */ new Map;
  return parent.append(root), {
    render(nodes, points, props) {
      let group = labelGroup(nodes), seen = /* @__PURE__ */ new Set, indices = new Map(points.map((point) => [point.key, point.datumIndex]));
      root.setAttribute("class", group?.className ?? "");
      let interactive = group?.className?.split(/\s+/u).includes("bkm-radar-label-i") ?? !1, cursor = root.firstChild;
      for (let node of group?.children ?? []) {
        if (node.kind !== "label")
          continue;
        seen.add(node.key);
        let visual = visuals.get(node.key);
        if (visual === void 0) {
          let index = indices.get(node.key);
          if (index === void 0)
            throw TypeError("Radar label requires its public Scene point");
          let animate = props.animate ?? !0;
          visual = createRadarLabelVisual(root, node, interactive, animate, animate ? (props.levels ?? 5) * 0.04 + index * 0.08 : 0, (position) => {
            positions.set(node.key, position), publish();
          }), visuals.set(node.key, visual);
        } else
          visual.update(node, interactive, props.animate ?? !0);
        if (visual.element !== cursor)
          if (cursor === null) {
            if (visual.element !== root.lastChild)
              root.append(visual.element);
          } else
            cursor.before(visual.element);
        cursor = visual.element.nextSibling;
      }
      for (let [key, visual] of visuals)
        if (!seen.has(key))
          visual.destroy(), visuals.delete(key), positions.delete(key);
    },
    destroy() {
      for (let [key, visual] of visuals)
        visual.destroy(), positions.delete(key);
      visuals.clear(), root.remove();
    }
  };
}

// effect-ui/chart-core/radar/area-layer.ts
var activeRoles = (nodes, roles) => {
  let found = /* @__PURE__ */ new Set;
  for (let node of nodes) {
    if (node.kind !== "group")
      continue;
    let classes = node.className?.split(/\s+/u) ?? [];
    for (let role of roles)
      if (classes.includes(`bkm-radar-role${role}`))
        found.add(role);
    for (let role of activeRoles(node.children, roles))
      found.add(role);
  }
  return found;
};
function createRadarAreaLayer() {
  let props, hovered = null, composed = /* @__PURE__ */ new WeakMap, listeners = /* @__PURE__ */ new Set, visuals = /* @__PURE__ */ new Map, labelPositions = /* @__PURE__ */ new Map, publish = () => {
    for (let listener of listeners)
      listener();
  }, progressOf = (series) => {
    if (props === void 0)
      return 1;
    let { areas } = extract(props.children);
    for (let [role, visual] of visuals)
      if (areas[role]?.index === series)
        return visual.progress();
    return 1;
  }, raw = createSvgLayer("radar-source-areas", (svg) => {
    let root = document.createElementNS("http://www.w3.org/2000/svg", "g");
    svg.append(root);
    let labels = mountRadarLabels(root, labelPositions, publish);
    return {
      destroy() {
        labels.destroy(), root.remove();
      },
      render(scene) {
        if (props === void 0)
          return;
        root.setAttribute("transform", `translate(${scene.width / 2} ${scene.height / 2})`), labels.render(scene.nodes, scene.points, props);
        let { areas } = extract(props.children), active = activeRoles(scene.nodes, areas.map((_, role) => role));
        for (let [role] of areas.entries()) {
          if (!active.has(role))
            continue;
          let visual = visuals.get(role);
          if (visual !== void 0)
            root.append(visual.element);
        }
        for (let [role, visual] of visuals)
          if (!active.has(role) && visual.element.parentNode === root)
            visual.element.remove();
      }
    };
  }), layer = {
    ...raw,
    mount(container, requestRender) {
      let surface = raw.mount(container, requestRender);
      return {
        renderer: layer,
        get element() {
          return surface.element;
        },
        supportsStateFocus: !0,
        render: surface.render,
        paintFocus: (...args) => surface.paintFocus(...args),
        destroy: surface.destroy
      };
    },
    compose(defaultRenderer) {
      let existing = composed.get(defaultRenderer);
      if (existing !== void 0)
        return existing;
      let base = composeLayers(defaultRenderer, layer), renderer = {
        ...base,
        mount(container, requestRender) {
          let surface = base.mount(container, requestRender), scene, presentationListeners = /* @__PURE__ */ new Set, points = () => {
            if (scene === void 0)
              return;
            let current = surface.getPresentationPoints?.() ?? scene.points, cx = scene.width / 2, cy = scene.height / 2;
            return current.map((point) => {
              if (point.datum.series < 0) {
                let label = labelPositions.get(point.key);
                return label === void 0 ? point : { ...point, x: cx + label.x, y: cy + label.y };
              }
              let progress = progressOf(point.datum.series);
              return {
                ...point,
                x: cx + (point.x - cx) * progress,
                y: cy + (point.y - cy) * progress
              };
            });
          }, notify = () => {
            let current = points();
            if (current === void 0)
              return;
            for (let listener of presentationListeners)
              listener(current);
          };
          listeners.add(notify);
          let release = surface.subscribePresentationPoints?.(notify);
          return {
            renderer,
            get element() {
              return surface.element;
            },
            get defaultElement() {
              return surface.defaultElement ?? surface.element;
            },
            get layers() {
              return surface.layers ?? [];
            },
            supportsStateFocus: !0,
            getPresentationPoints: points,
            subscribePresentationPoints(listener) {
              return presentationListeners.add(listener), () => {
                presentationListeners.delete(listener);
              };
            },
            clientToScene: (current, x, y) => surface.clientToScene?.(current, x, y) ?? null,
            paintFocus: (...args) => surface.paintFocus(...args),
            render(current, options) {
              scene = current, surface.render(current, options), notify();
            },
            destroy() {
              listeners.delete(notify), release?.(), presentationListeners.clear(), surface.destroy();
            }
          };
        }
      };
      return composed.set(defaultRenderer, renderer), renderer;
    }
  };
  return {
    layer,
    configure(next) {
      props = next;
      let { areas } = extract(next.children);
      for (let [role, area] of areas.entries()) {
        let visual = visuals.get(role);
        if (visual === void 0)
          visual = createRadarAreaVisual(next, area, publish), visuals.set(role, visual);
        else
          visual.configure(next, area);
        visual.hover(hovered);
      }
      for (let [role, visual] of visuals)
        if (role >= areas.length)
          visual.destroy(), visuals.delete(role);
    },
    destroy() {
      for (let visual of visuals.values())
        visual.destroy();
      visuals.clear(), listeners.clear();
    },
    hover(index) {
      hovered = index;
      for (let visual of visuals.values())
        visual.hover(index);
    }
  };
}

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

// effect-ui/chart-core/radar/entrance.ts
var SAMPLES = 48, SPRING_STEP_MS = 8, SPRING_LIMIT_MS = 4000, UNIT_REST = { delta: 0.003125, speed: 0.0125 }, MAX_SERIES = 12, LEVEL_LABEL_STEP_MS = 60, round = (n) => Math.round(n * 1e4) / 1e4, springEase = (stiffness, damping, mass) => springCurve({ damping, mass, stiffness }, {
  decimals: 4,
  limitMs: SPRING_LIMIT_MS,
  rest: UNIT_REST,
  samples: SAMPLES,
  stepMs: SPRING_STEP_MS
}), enterCurve = (transition) => {
  if (transition?.type === "spring")
    return springEase(transition.stiffness ?? RADAR_ENTER_SPRING.stiffness, transition.damping ?? RADAR_ENTER_SPRING.damping, transition.mass ?? RADAR_ENTER_SPRING.mass);
  return { durationMs: (transition?.duration ?? 1.1) * 1000, ease: toCssEase(transition?.ease) };
}, radarEntranceKey = (id) => {
  let codepoints = Array.from(id, (character) => (character.codePointAt(0) ?? 0).toString(16));
  return codepoints.length === 0 ? "empty" : codepoints.join("_");
}, radarEntranceResource = (id, levels) => {
  let key = radarEntranceKey(id), root = `[data-bkm-radar-scope="${key}"][data-bkm-enter]`, progress = `bk-radar-p-${key}`, fade = `bk-radar-fade-${key}`, css = `@keyframes ${progress}{from{--bkm-rp:0}to{--bkm-rp:1}}`;
  css += `@keyframes ${fade}{from{opacity:0}}`;
  for (let i = 0;i < levels; i += 1)
    css += `${root} g.bkm-radar-levels text:nth-child(${i + 1}){--bkm-r-label-animation:${fade} var(--bkm-r-dur) var(--bkm-r-ease) calc(var(--bkm-r-lvl0) + ${i} * var(--bkm-r-lvlstep)) backwards}`;
  for (let i = 0;i < MAX_SERIES; i += 1) {
    let delay = `calc(var(--bkm-r-sbase) + ${i} * var(--bkm-r-sstep))`;
    css += `${root} g.bkm-radar-dot.bkm-radar-s${i}{--bkm-r-dot-animation:${progress} var(--bkm-r-dur) var(--bkm-r-ease) ${delay} backwards,${fade} 150ms ease-out backwards}`;
  }
  let origins = { [fade]: "frame", [progress]: "frame" };
  return { css, origins };
}, radarEntranceVars = (o) => {
  let df = o.enterDurationMs / 1100, gridStagger = 0.08 * o.staggerScale * df * 1000, curve = enterCurve(o.enterTransition);
  return Object.fromEntries([
    ["--bkm-r-dur", `${round(curve.durationMs)}ms`],
    ["--bkm-r-ease", curve.ease],
    ["--bkm-r-lvl0", `${round(o.levels * gridStagger * 0.5)}ms`],
    ["--bkm-r-lvlstep", `${round(LEVEL_LABEL_STEP_MS * df)}ms`],
    ["--bkm-r-sbase", `${round(o.seriesBaseMs)}ms`],
    ["--bkm-r-sstep", `${round(o.seriesStepMs)}ms`]
  ]);
};

// effect-ui/chart-core/radar/host-style.ts
function radarEntranceProperties(p) {
  let df = (p.enterDurationMs ?? 1100) / 1100;
  return radarEntranceVars({
    enterDurationMs: p.enterDurationMs ?? 1100,
    enterTransition: p.enterTransition,
    levels: p.levels ?? 5,
    seriesBaseMs: ((p.levels ?? 5) * 80 * (p.staggerScale ?? 1) * df + 200) * df,
    seriesStepMs: 150 * (p.staggerScale ?? 1) * df,
    staggerScale: p.staggerScale ?? 1
  });
}

// effect-ui/chart-core/radar/host.ts
var renderer = motion({ initial: "always", respectReducedMotion: !0 });

class RadarHost {
  #id;
  #motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  #onMotionPreference = () => this.#paint();
  #entranceStyle = document.createElement("style");
  #entranceOrigins = {};
  #props;
  #data;
  #focus;
  #previous = null;
  #lastReported = null;
  #chart;
  #interaction;
  #points = [];
  #root = document.createElement("div");
  #surface = document.createElement("div");
  #areas = createRadarAreaLayer();
  #observer;
  #hold;
  #releaseTap;
  #releaseEntrance;
  #size = 0;
  #frame = 0;
  #destroyed = !1;
  #clock;
  #observe;
  #observeSize;
  constructor(element, id, props, data, focus, observe, clock, observeSize) {
    this.#id = id, this.#props = props, this.#data = data, this.#focus = focus, this.#clock = clock, this.#observe = observe, this.#observeSize = observeSize, this.#root.dataset.bkmRadar = "", this.#root.dataset.bkmRadarScope = radarEntranceKey(id), this.#surface.className = "relative w-[var(--bkm-radar-surface-size,100%)] h-[var(--bkm-radar-surface-size,100%)]", this.#root.append(this.#entranceStyle, this.#surface), element.append(this.#root), this.#hold = createKeyboardHold(this.#root, () => this.#interaction), this.#releaseTap = mountTapFocus(this.#root, () => this.#interaction), this.#observer = new ResizeObserver(() => {
      let fixedSize = this.#props.size;
      if (fixedSize !== void 0 && fixedSize !== 0 && !Number.isNaN(fixedSize))
        return;
      cancelAnimationFrame(this.#frame), this.#frame = requestAnimationFrame(() => {
        let bounds = this.#root.getBoundingClientRect(), size = Math.min(bounds.width, bounds.height);
        if (Math.abs(size - this.#size) >= 0.5)
          this.#paint();
      });
    }), this.#observer.observe(this.#root), this.#motionPreference.addEventListener("change", this.#onMotionPreference), this.#paint();
  }
  #hover() {
    let next = this.#focus, prior = this.#previous;
    if (this.#previous = next, next === null)
      delete this.#root.dataset.hover, delete this.#root.dataset.bkmGlow;
    else {
      this.#root.dataset.hover = String(next);
      let area = extract(this.#props.children).areas.find((a) => a.index === next);
      if (area?.showGlow ?? !0)
        this.#root.dataset.bkmGlow = "";
      else
        delete this.#root.dataset.bkmGlow;
      if (area !== void 0)
        this.#root.style.setProperty("--bkm-radar-glow", radarAreaColor(area, this.#data));
    }
    if (prior !== next)
      this.#areas.hover(next);
  }
  #controlled() {
    if (this.#props.hoveredIndex === void 0)
      return;
    let target = this.#props.hoveredIndex;
    this.#interaction?.setControlledFocus(target === null ? null : this.#points.find((p) => p !== null && isAreaPoint(p) && p.datum.series === target) ?? null, { source: "pointer" });
  }
  #fixed() {
    let { size } = this.#props;
    return size !== void 0 && size !== 0 && !Number.isNaN(size);
  }
  #presentation(p, fixed) {
    if (this.#root.className = [
      "bk-radar",
      fixed ? "bk-radar-fixed w-[var(--bkm-radar-fixed-size)] h-[var(--bkm-radar-fixed-size)]" : "bk-radar-fluid",
      p.className ?? ""
    ].filter(Boolean).join(" "), this.#root.removeAttribute("style"), fixed)
      this.#root.style.setProperty("--bkm-radar-fixed-size", `${p.size}px`);
    let entrance = radarEntranceResource(this.#id, p.levels ?? 5), css = entrance.css;
    if (this.#entranceStyle.textContent !== css)
      this.#entranceStyle.textContent = css;
    this.#entranceOrigins = entrance.origins;
    let vars = radarEntranceProperties(p);
    if (p.animate ?? !0)
      this.#root.dataset.bkmEnter = "", applyChartStyle(this.#root, vars);
    else
      delete this.#root.dataset.bkmEnter, this.#releaseEntrance?.(), this.#releaseEntrance = void 0;
    applyChartStyle(this.#root, p.style);
  }
  #paint() {
    if (this.#destroyed)
      return;
    let p = {
      ...this.#props,
      animate: (this.#props.animate ?? !0) && !this.#motionPreference.matches
    }, fixedSize = p.size, fixed = this.#fixed();
    this.#presentation(p, fixed);
    let bounds = this.#root.getBoundingClientRect(), size = fixed && fixedSize !== void 0 ? fixedSize : Math.min(bounds.width, bounds.height);
    if (this.#size = size, this.#observeSize(size), p.metrics.length === 0 || size < 10) {
      this.#chart?.destroy(), this.#chart = void 0, this.#surface.hidden = !0;
      return;
    }
    this.#surface.hidden = !1, this.#surface.style.setProperty("--bkm-radar-surface-size", `${size}px`), this.#areas.configure({ ...p, data: this.#data, size });
    let options = {
      definition: radarDefinition({ ...p, data: this.#data, size }, this.#areas.layer),
      width: size,
      height: size,
      renderer,
      ariaLabel: p.ariaLabel ?? "Radar chart",
      onFocusChange: (point) => {
        this.#hold.onFocus(point);
        let next = point !== null && isAreaPoint(point) ? point.datum.series : null;
        if (next === this.#lastReported)
          return;
        this.#lastReported = next, this.#observe(next), p.onHoverChange?.(next);
      },
      onRender: (ctx) => {
        this.#interaction = ctx.interaction, this.#points = [...ctx.scene.points], this.#controlled();
      }
    }, hostOptions = p.ariaDescription === void 0 ? options : { ...options, ariaDescription: p.ariaDescription }, fresh = this.#chart === void 0;
    if (fresh)
      this.#chart = mountChartRenderer(this.#surface, hostOptions);
    else
      this.#chart?.update(hostOptions);
    if (fresh && (p.animate ?? !0))
      this.#releaseEntrance?.(), this.#releaseEntrance = alignEntranceStart(this.#root, this.#entranceOrigins, this.#clock(), !1, this.#clock);
    this.#hover();
  }
  configure(props) {
    if (props === this.#props)
      return;
    this.#props = props, this.#paint();
  }
  update(data, focus) {
    let changed = data !== this.#data;
    if (this.#data = data, this.#focus = focus, changed)
      this.#paint();
    else
      this.#hover();
  }
  destroy() {
    if (this.#destroyed)
      return;
    this.#destroyed = !0, this.#motionPreference.removeEventListener("change", this.#onMotionPreference), this.#observer.disconnect(), cancelAnimationFrame(this.#frame), this.#releaseEntrance?.(), this.#hold.destroy(), this.#releaseTap(), this.#chart?.destroy(), this.#areas.destroy(), this.#root.remove();
  }
}

// effect-ui/charts/radar-engine-entry.ts
var radarScene = (props) => {
  let runtime = createChartRuntime(), size = props.size === void 0 || props.size === 0 ? 400 : props.size;
  try {
    return runtime.render(radarDefinition({ ...props, animate: !1, size }), {
      width: size,
      height: size
    });
  } finally {
    runtime.destroy();
  }
}, mountRadar = (element, initial, observe) => {
  let props = initial, focused = props.hoveredIndex ?? null, host, focus = (index) => {
    if (props.hoveredIndex === void 0)
      focused = index, host?.update(props.data, focused);
    observe(index);
  };
  return host = new RadarHost(element, `${props.id}-live`, props, props.data, focused, focus, () => performance.now(), () => {}), {
    update(next) {
      if (next.id !== initial.id)
        throw TypeError("Radar id must remain stable");
      if (props = next, props.hoveredIndex !== void 0)
        focused = props.hoveredIndex;
      host?.configure(props), host?.update(props.data, focused);
    },
    destroy() {
      host?.destroy(), host = void 0;
    }
  };
};
export {
  mountRadar,
  radarScene
};
