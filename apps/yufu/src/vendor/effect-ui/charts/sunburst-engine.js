// Built from shared Bklit TypeScript geometry, drawing and scoped lifecycles. MIT; see NOTICE.
// effect-ui/chart-core/sunburst/stage-fade.ts
import { animateTarget, HTMLVisualElement } from "motion-dom-effect-ui-charts";
function mountStageFade(element) {
  let visual = new HTMLVisualElement({
    visualState: {
      latestValues: { opacity: 0 },
      renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {} }
    },
    props: {},
    presenceContext: null,
    reducedMotionConfig: "never"
  });
  visual.mount(element), visual.render();
  let controls = animateTarget(visual, {
    opacity: 1,
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] }
  });
  return () => {
    for (let control of controls)
      control.stop();
    visual.unmount();
  };
}

// effect-ui/chart-core/sunburst/private/reduced-motion.ts
var prefersReducedMotion = () => typeof matchMedia < "u" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// effect-ui/chart-core/sunburst/host.ts
import { mountChartRenderer } from "@tanstack/charts/renderer";
import { motion } from "@tanstack/charts/motion";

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

// effect-ui/chart-core/sunburst/build.ts
import { createChartCursor } from "@tanstack/charts/cursor";

// effect-ui/chart-core/sunburst/definition.ts
import { defineChart } from "@tanstack/charts/scene";
import { cursorHost } from "@tanstack/charts/cursor";
import { polar } from "@tanstack/charts/polar";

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

// effect-ui/chart-core/sunburst/private/tau.ts
var TAU = 2 * Math.PI;

// effect-ui/chart-core/sunburst/arcs.ts
var TOP = -Math.PI / 2, ID_SEP = " / ", nodeId = (parentId, name) => parentId === null ? name : `${parentId}${ID_SEP}${name}`, sumValues = (node) => {
  if (node.children !== void 0 && node.children.length > 0)
    return node.children.reduce((sum, child) => sum + sumValues(child), 0);
  return isFiniteNumber(node.value) && node.value > 0 ? node.value : 0;
}, layoutNode = (params, ctx) => {
  let { node, id, depth, a0, a1, parentId, categoryIndex, trail } = params, value = sumValues(node), children = node.children ?? [], hasChildren = children.length > 0;
  if (depth > 0)
    ctx.arcs.push({
      a0,
      a1,
      arcIndex: ctx.arcIndex,
      categoryIndex,
      color: node.color,
      depth,
      fill: node.fill,
      hasChildren,
      id,
      name: node.name,
      parentId,
      trail: [...trail, node.name],
      value
    }), ctx.arcIndex += 1;
  ctx.focusById.set(id, { a0, a1, categoryIndex, depth, id, name: node.name, parentId }), ctx.maxDepth = Math.max(ctx.maxDepth, depth);
  let span = a1 - a0, cursor = a0;
  for (let [index, child] of children.entries()) {
    let childSpan = value > 0 ? sumValues(child) / value * span : 0;
    layoutNode({
      a0: cursor,
      a1: cursor + childSpan,
      categoryIndex: depth === 0 ? index : categoryIndex,
      depth: depth + 1,
      id: nodeId(id, child.name),
      node: child,
      parentId: id,
      trail: depth === 0 ? [node.name] : trail
    }, ctx), cursor += childSpan;
  }
}, toRadians = (normalized) => TOP + normalized * TAU, buildArcs = (data) => {
  let ctx = { arcIndex: 0, arcs: [], focusById: /* @__PURE__ */ new Map, maxDepth: 0 };
  layoutNode({
    a0: 0,
    a1: 1,
    categoryIndex: 0,
    depth: 0,
    id: data.name,
    node: data,
    parentId: null,
    trail: []
  }, ctx);
  for (let arc of ctx.arcs)
    arc.a0 = toRadians(arc.a0), arc.a1 = toRadians(arc.a1);
  for (let focus of ctx.focusById.values())
    focus.a0 = toRadians(focus.a0), focus.a1 = toRadians(focus.a1);
  return {
    arcs: ctx.arcs,
    focusById: ctx.focusById,
    maxDepth: ctx.maxDepth,
    rootId: data.name,
    total: sumValues(data)
  };
}, clockwiseFraction = (angle) => {
  let normalized = angle - TOP;
  if (normalized < 0)
    normalized += TAU;
  return normalized / TAU;
}, DRILL_CENTER_SCALE = 0.65, DRILL_CENTER_DEPTH_SHRINK = 0.08, DRILL_CENTER_MIN_SCALE = 0.45, hubScale = (focusDepth) => {
  if (focusDepth === 0)
    return 0;
  return Math.max(DRILL_CENTER_MIN_SCALE, DRILL_CENTER_SCALE - Math.max(0, focusDepth - 1) * DRILL_CENTER_DEPTH_SHRINK);
}, ringOptions = (focusDepth, maxDepth, radius) => {
  let centerR = radius / Math.max(1, maxDepth) * hubScale(focusDepth), visibleRings = Math.max(1, maxDepth - focusDepth);
  return { centerR, ringWidth: (radius - centerR) / visibleRings };
}, HOVER_GROW_RING_BUDGET = 0.28, HOVER_GROW_SEGMENT_CAP = 0.1, hoverGrowForPathSegment = (hoverPop, ringWidth, pathLength) => Math.min(hoverPop, ringWidth * HOVER_GROW_SEGMENT_CAP, ringWidth * HOVER_GROW_RING_BUDGET / pathLength), defaultSunburstGrowPadding = (maxDepth = 1, size = 440, hoverPop = 8) => {
  let rootRingWidth = size / 2 / Math.max(1, maxDepth), pathLength = Math.max(1, maxDepth - 1), segmentGrow = hoverGrowForPathSegment(hoverPop, rootRingWidth, pathLength);
  return Math.ceil(segmentGrow * pathLength + segmentGrow);
}, ENTER_RING_STEP_MS = 120, ENTER_SEGMENT_STEP_MS = 80, MIN_STAGGER_SCALE = 0.25, buildEnterDelays = (arcs, staggerScale) => {
  let scale = Math.max(MIN_STAGGER_SCALE, staggerScale), byDepth = /* @__PURE__ */ new Map;
  for (let arc of arcs)
    byDepth.set(arc.depth, [...byDepth.get(arc.depth) ?? [], arc]);
  let delays = /* @__PURE__ */ new Map, maxDelay = 0;
  for (let [depth, ring] of byDepth) {
    let sorted = [...ring].toSorted((a, b) => clockwiseFraction(a.a0) - clockwiseFraction(b.a0));
    for (let [index, arc] of sorted.entries()) {
      let delay = ((depth - 1) * ENTER_RING_STEP_MS + index * ENTER_SEGMENT_STEP_MS) * scale;
      delays.set(arc.id, delay), maxDelay = Math.max(maxDelay, delay);
    }
  }
  return { delays, maxDelay };
}, buildRows = (model) => {
  let rows = [{ id: model.rootId, parentId: null, value: 0 }];
  for (let arc of model.arcs)
    rows.push({ id: arc.id, parentId: arc.parentId, value: arc.hasChildren ? 0 : arc.value });
  return rows;
};

// effect-ui/chart-core/sunburst/colors.ts
var sunburstCssVars = {
  background: "var(--chart-background)",
  foreground: "var(--chart-foreground)",
  foregroundMuted: "var(--chart-foreground-muted)",
  label: "var(--chart-label)",
  ring: "var(--chart-background)",
  slice1: "var(--chart-1)",
  slice2: "var(--chart-2)",
  slice3: "var(--chart-3)",
  slice4: "var(--chart-4)",
  slice5: "var(--chart-5)"
}, defaultSunburstColors = [
  sunburstCssVars.slice1,
  sunburstCssVars.slice2,
  sunburstCssVars.slice3,
  sunburstCssVars.slice4,
  sunburstCssVars.slice5
];
var opacityForRelativeDepth = (relativeDepth) => {
  if (relativeDepth <= 1)
    return 1;
  return Math.max(0.45, 1 - (relativeDepth - 1) * 0.15);
};
var withAlpha = (color, alpha) => {
  if (alpha >= 1 || color.startsWith("url("))
    return color;
  return `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;
};

// effect-ui/chart-core/sunburst/easing.ts
var ZOOM_EASING = cubicBezier(0.22, 1, 0.36, 1), ZOOM_MS = 750;

// effect-ui/chart-core/sunburst/focus.ts
import { findNearestPoint } from "@tanstack/charts";
var createSunburstFocus = (options) => {
  let hittable = /* @__PURE__ */ new WeakMap;
  return {
    group: (_points, context) => [context.point],
    navigation: (points) => points.flatMap((point) => {
      let rank = options.orderOf(point.datum);
      return rank === void 0 ? [] : [{ point, rank }];
    }).toSorted((left, right) => left.rank - right.rank).map(({ point }) => point),
    resolve: (_points, { x, y, maxDistance }) => {
      let scene = options.scene();
      if (scene === null)
        return [];
      let held = options.heldAt(x, y);
      if (held !== void 0)
        return held === null ? [] : [held];
      let allowed = hittable.get(scene);
      if (allowed === void 0)
        allowed = scene.points.filter((point) => options.orderOf(point.datum) !== void 0), hittable.set(scene, allowed);
      let point = options.exactAt(x, y) ?? findNearestPoint(scene, x, y, maxDistance, allowed);
      return point === null || !options.swept(point.datum, x, y) ? [] : [point];
    }
  };
};

// effect-ui/chart-core/sunburst/hub.ts
import { radialArc } from "@tanstack/charts/polar";
var START_ANGLE = -Math.PI / 2, END_ANGLE = 3 * Math.PI / 2, HUB_GAP_PX = 2, HUB_REST_RADIUS = 0.000001, isHub = (datum) => typeof datum === "object" && datum !== null && ("kind" in datum), hubMark = (hubRadius, fill) => radialArc([
  { endAngle: END_ANGLE, id: "hub", kind: "hub", startAngle: START_ANGLE }
], {
  endAngle: "endAngle",
  className: "bk-sunburst-hub",
  fill,
  id: "sunburst-hub",
  innerRadius: 0,
  key: "id",
  outerRadius: ({ radius }) => Math.max(hubRadius(radius) - HUB_GAP_PX, HUB_REST_RADIUS),
  startAngle: "startAngle",
  stroke: sunburstCssVars.ring,
  strokeWidth: 1
});

// effect-ui/chart-core/sunburst/labels.ts
var DEFAULT_LABEL_FONT_SIZE = 11, LABEL_FONT_WEIGHT = 600, DEFAULT_LABEL_HALO = 2.5, labelsOption = (labels, arcById) => labels === null ? void 0 : {
  fill: labels.fill ?? sunburstCssVars.label,
  fontSize: labels.fontSize ?? DEFAULT_LABEL_FONT_SIZE,
  fontWeight: LABEL_FONT_WEIGHT,
  stroke: labels.stroke ?? sunburstCssVars.background,
  strokeWidth: labels.strokeWidth ?? DEFAULT_LABEL_HALO,
  nameOf: (node) => arcById.get(node.id)?.name ?? node.name,
  classOf: (node) => `bk-sb-l-${arcById.get(node.id)?.arcIndex ?? -1}`
};

// effect-ui/chart-core/sunburst/geometry.ts
import { arc as d3Arc } from "d3-shape";
var TURN = 2 * Math.PI, DEG = 180 / Math.PI, QUARTER_TURN_DEG = 90, PIN_RATIO = 0.12, MIN_ARC_LENGTH_PX = 26, MIN_RING_THICKNESS_PX = 16, sectorArc = (layout, a0, a1, depth) => {
  let span = layout.endAngle - layout.startAngle, rootSpan = layout.rootEnd - layout.rootStart, ring = (layout.outer - layout.inner) / layout.rings, inner = layout.inner + (depth - 1) * ring;
  return [
    layout.startAngle + (a0 - layout.rootStart) / rootSpan * span,
    layout.startAngle + (a1 - layout.rootStart) / rootSpan * span,
    inner,
    inner + ring
  ];
}, collapsedArc = ([
  start,
  end,
  inner,
  outer
]) => {
  let mid = (start + end) / 2, pin = Math.max(0, Math.min((inner + outer) / 2 * PIN_RATIO, inner));
  return [mid, mid, pin, pin];
}, lerpArc = (from, to, t) => [
  from[0] + (to[0] - from[0]) * t,
  from[1] + (to[1] - from[1]) * t,
  from[2] + (to[2] - from[2]) * t,
  from[3] + (to[3] - from[3]) * t
], sameArc = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3], unwrapArc = (to, from) => {
  let turns = Math.round(((from[0] + from[1]) / 2 - (to[0] + to[1]) / 2) / TURN);
  return turns === 0 ? to : [to[0] + turns * TURN, to[1] + turns * TURN, to[2], to[3]];
}, labelFits = ([start, end, inner, outer], scale) => (end - start) * ((inner + outer) / 2) / scale >= MIN_ARC_LENGTH_PX && (outer - inner) / scale >= MIN_RING_THICKNESS_PX, poseOf = ([
  start,
  end,
  inner,
  outer
]) => {
  let mid = (start + end) / 2, radius = (inner + outer) / 2, rotate = (mid % TURN + TURN) % TURN * DEG - QUARTER_TURN_DEG;
  if (rotate > QUARTER_TURN_DEG)
    rotate -= 2 * QUARTER_TURN_DEG;
  if (rotate < -QUARTER_TURN_DEG)
    rotate += 2 * QUARTER_TURN_DEG;
  return { rotate, x: Math.sin(mid) * radius, y: -Math.cos(mid) * radius };
}, generator = d3Arc().startAngle((values) => values[0]).endAngle((values) => values[1]).innerRadius((values) => values[2]).outerRadius((values) => values[3]).cornerRadius(0), sectorPath = (values) => generator(values) ?? "", hoverArc = (arc, id, growth) => {
  if (id === void 0 || growth.size === 0)
    return arc;
  let parts = id.split(" / "), push = 0;
  for (let i = 1;i < parts.length; i += 1)
    push += growth.get(parts.slice(0, i).join(" / ")) ?? 0;
  return [arc[0], arc[1], arc[2] + push, arc[3] + push + (growth.get(id) ?? 0)];
}, middle = (values) => (Math.min(...values) + Math.max(...values)) / 2, sweptArcBox = (lead, span, inner, outer) => {
  let angles = [lead, lead + span];
  for (let k = Math.ceil(lead / (Math.PI / 2));k * (Math.PI / 2) <= lead + span; k += 1)
    angles.push(k * (Math.PI / 2));
  let xs = angles.flatMap((a) => [inner * Math.sin(a), outer * Math.sin(a)]), ys = angles.flatMap((a) => [-inner * Math.cos(a), -outer * Math.cos(a)]);
  return { x: middle(xs), y: middle(ys) };
};

// effect-ui/chart-core/sunburst/sunburst-mark.ts
import { Schema } from "effect";

// effect-ui/chart-core/sunburst/private/cn.ts
var joinClasses = (...names) => names.filter(Boolean).join(" ");

// effect-ui/chart-core/sunburst/sunburst-mark.ts
import { sunburst } from "@tanstack/charts/hierarchy/sunburst";

// effect-ui/chart-core/sunburst/private/compose-layers.ts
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
        getPresentationPoints: () => mounted.find((layer) => layer.renderer === customRenderer)?.surface.getPresentationPoints?.() ?? defaultSurface()?.getPresentationPoints?.(),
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
            mountAll(next, adopt);
            let releases = mounted.flatMap((layer) => {
              let release = layer.surface.subscribePresentationPoints?.((points) => {
                let presented = mounted.find((candidate) => candidate.renderer === customRenderer)?.surface.getPresentationPoints?.() ?? points;
                for (let listener of listeners)
                  listener(presented);
              });
              return release === void 0 ? [] : [release];
            });
            unsubscribe = () => {
              for (let release of releases)
                release();
            };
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

// effect-ui/chart-core/sunburst/private/svg-layer.ts
var SVG_NS = "http://www.w3.org/2000/svg", STYLE_PROPERTIES = [
  ["fill", "fill"],
  ["fillOpacity", "fill-opacity"],
  ["stroke", "stroke"],
  ["strokeOpacity", "stroke-opacity"],
  ["strokeWidth", "stroke-width"],
  ["opacity", "opacity"],
  ["lineJoin", "stroke-linejoin"]
], setOrRemove = (element, name, value) => {
  if (value === void 0)
    element.removeAttribute(name);
  else
    element.setAttribute(name, String(value));
}, place = (parent, element, cursor) => {
  if (element === cursor)
    return cursor.nextSibling;
  if (cursor === null)
    parent.append(element);
  else
    cursor.before(element);
  return cursor;
}, translateOf = (group) => {
  let { translateX = 0, translateY = 0 } = group;
  return translateX === 0 && translateY === 0 ? void 0 : `translate(${translateX} ${translateY})`;
}, paintKeyed = (nodes, parent, path, seen, paint) => {
  let cursor = parent.firstChild;
  for (let node of nodes) {
    let id = `${path}/${node.key}`, element = paint(node, id, path);
    if (element !== null)
      seen.add(id), cursor = place(parent, element, cursor);
  }
}, createSvgLayer = (id, mount) => {
  let compositions = /* @__PURE__ */ new WeakMap, layer = {
    compose: (defaultRenderer) => {
      let existing = compositions.get(defaultRenderer);
      if (existing !== void 0)
        return existing;
      let composed = composeLayers(defaultRenderer, layer);
      return compositions.set(defaultRenderer, composed), composed;
    },
    id,
    kind: "chart-layer-renderer",
    mount: (container) => {
      let svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("class", "block overflow-visible absolute inset-0 w-full h-full"), container.replaceChildren(svg);
      let { destroy, render, getPresentationPoints, subscribePresentationPoints } = mount(svg, layer);
      return {
        destroy,
        ...getPresentationPoints === void 0 ? {} : { getPresentationPoints },
        ...subscribePresentationPoints === void 0 ? {} : { subscribePresentationPoints },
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

// effect-ui/chart-core/sunburst/paint.ts
var applyStyle = (element, style, scale) => {
  for (let [key, property] of STYLE_PROPERTIES) {
    let value = style?.[key];
    if (value === void 0)
      element.removeAttribute(property);
    else
      element.setAttribute(property, String(key === "strokeWidth" ? Number(value) * scale : value));
  }
}, paintLabel = (element, node, scale) => {
  if (setOrRemove(element, "class", node.className), setOrRemove(element, "x", node.x), setOrRemove(element, "y", node.y), setOrRemove(element, "text-anchor", node.anchor), setOrRemove(element, "dominant-baseline", node.baseline), setOrRemove(element, "font-size", node.fontSize === void 0 ? void 0 : node.fontSize * scale), setOrRemove(element, "font-weight", node.fontWeight), element.setAttribute("font-family", "inherit"), applyStyle(element, node.style, scale), element.textContent !== node.text)
    element.textContent = node.text;
};

// effect-ui/chart-core/sunburst/sunburst-layer.ts
import { renderChartSvg } from "@tanstack/charts/svg";

// effect-ui/chart-core/sunburst/presentation.ts
import { frame, cancelFrame } from "motion-dom-effect-ui-charts";
function createSectorPresentation(feed) {
  let remembered = /* @__PURE__ */ new Map, listeners = /* @__PURE__ */ new Set, scene, points = [], pending = !1, publish = () => {
    if (pending = !1, scene === void 0)
      return;
    let x = scene.chart.x + scene.chart.width / 2, y = scene.chart.y + scene.chart.height / 2, next = scene.points.filter((point) => point.markId !== "sunburst");
    for (let [id, entry] of feed.presented) {
      let point = remembered.get(id);
      if (point === void 0 || entry.progress <= 0 || entry.arc[3] - entry.arc[2] < 0.5)
        continue;
      let [start, end, inner, outer] = entry.arc, progress = entry.progress, span = (end - start) * progress;
      if (span < 0.001)
        continue;
      let pose = poseOf([start, start + span, inner, outer]), visual = entry.visual, origin = sweptArcBox(visual[0], (visual[1] - visual[0]) * progress, visual[2], visual[3]);
      next.push({
        ...point,
        x: x + origin.x + (pose.x - origin.x) * progress,
        y: y + origin.y + (pose.y - origin.y) * progress
      });
    }
    points = next;
    for (let listener of listeners)
      listener(points);
  };
  return {
    setScene(next, liveIds) {
      for (let id of feed.presented.keys())
        if (!liveIds.has(id))
          feed.presented.delete(id);
      scene = next;
      for (let point of scene.points)
        if (point.markId === "sunburst" && isRecord(point.datum) && typeof point.datum.id === "string")
          remembered.set(point.datum.id, point);
      publish();
    },
    request() {
      if (!pending)
        pending = !0, frame.postRender(publish);
    },
    getPresentationPoints: () => points,
    subscribePresentationPoints(listener) {
      return listeners.add(listener), () => {
        listeners.delete(listener);
      };
    },
    destroy() {
      cancelFrame(publish), listeners.clear(), remembered.clear(), scene = void 0;
    }
  };
}

// effect-ui/chart-core/sunburst/intro-progress.ts
import { animateSingleValue, motionValue } from "motion-dom-effect-ui-charts";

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

// effect-ui/chart-core/sunburst/intro-progress.ts
function createIntroProgress(transition, delayMs, paint) {
  let value = motionValue(0), complete = !1, release = value.on("change", (next) => {
    if (complete)
      return;
    complete = next >= 1, paint();
  });
  return animateSingleValue(value, 1, {
    ...mountProgressOptions(transition),
    delay: delayMs / 1000
  }), {
    get progress() {
      return complete ? 1 : Math.max(0, Math.min(1, value.get()));
    },
    destroy() {
      release(), value.destroy();
    }
  };
}

// effect-ui/chart-core/sunburst/sunburst-layer.ts
var LABEL_BOX_CLASS = "bk-sb-lbox", createSectorFeed = (size) => ({
  geometry: /* @__PURE__ */ new Map,
  presented: /* @__PURE__ */ new Map,
  enterTransition: void 0,
  labelsDelayMs: 0,
  growth: /* @__PURE__ */ new Map,
  paintHover: null,
  onPainted: null,
  size,
  sweepMs: 1100,
  view: ""
}), createSectorLayer = (feed, _renderStart, now) => {
  let layer = createSvgLayer("bkm-sunburst-sectors", (svg) => {
    let presentation = createSectorPresentation(feed), states = /* @__PURE__ */ new Map, elements = /* @__PURE__ */ new Map, seen = /* @__PURE__ */ new Set, reduced = !1, first = !0, view = null, labelIntro = null, frame = 0, scale = 1, arcNow = (state, now) => {
      let { track } = state;
      if (track === null || state.cur === null)
        return state.cur ?? track?.to ?? [0, 0, 0, 0];
      let progress = Math.min(1, Math.max(0, (now - track.start) / track.duration));
      return progress >= 1 ? track.to : lerpArc(track.from, track.to, track.ease(progress));
    }, paintState = (state, arc) => {
      let entry = feed.geometry.get(state.key), visual = hoverArc(arc, entry?.arcId, feed.growth), progress = state.intro?.progress ?? 1;
      if (state.isArea) {
        if (state.element.classList.add("[animation:none]"), state.element.classList.add("[transform-box:fill-box]"), state.element.classList.add("[transform-origin:50%_50%]"), state.element.style.scale = String(progress), state.apply([
          visual[0],
          visual[0] + (visual[1] - visual[0]) * progress,
          visual[2],
          visual[3]
        ]), entry?.arcId !== void 0)
          feed.presented.set(entry.arcId, { arc, visual, progress });
      } else if (state.apply(visual), state.element.localName === "text")
        state.element.classList.add("[animation:none]"), state.element.style.opacity = String(labelIntro?.progress ?? 1), state.element.style.visibility = state.element.closest("[data-bk-hov]") !== null && !state.element.hasAttribute("data-bk-r") ? "hidden" : "";
      presentation.request();
    };
    feed.paintHover = () => {
      let current = now();
      for (let state of states.values())
        paintState(state, arcNow(state, current));
    };
    let tick = (now) => {
      let running = !1;
      for (let state of states.values()) {
        let { track } = state;
        if (track !== null)
          if (paintState(state, arcNow(state, now)), now - track.start >= track.duration)
            state.cur = track.to, state.track = null;
          else
            running = !0;
      }
      frame = running ? requestAnimationFrame(tick) : 0;
    }, wake = () => {
      if (frame === 0)
        frame = requestAnimationFrame(tick);
    }, sync = (state, id, introPending, current) => {
      let geometry = feed.geometry.get(id);
      if (geometry === void 0)
        return;
      let { arc } = geometry;
      if (state.cur === null || state.target === null) {
        if (state.cur = arc, state.target = arc, state.track = null, introPending && state.isArea)
          state.intro = createIntroProgress(feed.enterTransition, geometry.delayMs, () => paintState(state, arcNow(state, now())));
        paintState(state, state.cur);
        return;
      }
      if (sameArc(arc, state.target))
        return;
      if (state.target = arc, view !== null && feed.view !== view && !reduced) {
        let from = arcNow(state, current);
        state.cur = from, state.track = {
          duration: ZOOM_MS,
          ease: ZOOM_EASING,
          from,
          start: current,
          to: unwrapArc(arc, from)
        };
      } else if (state.track === null)
        state.cur = arc, paintState(state, arc);
      else
        state.track.to = arc;
    }, create = (node) => {
      if (node.kind === "area") {
        let path = document.createElementNS(SVG_NS, "path");
        return {
          apply: (arc) => {
            path.setAttribute("d", arc[3] - arc[2] < 0.5 || arc[1] - arc[0] < 0.001 ? "" : sectorPath(arc));
          },
          key: node.key,
          cur: null,
          element: path,
          isArea: !0,
          target: null,
          track: null,
          intro: null
        };
      }
      if (node.kind === "label") {
        let text = document.createElementNS(SVG_NS, "text");
        return {
          apply: (arc) => {
            let { x, y, rotate } = poseOf(arc);
            text.setAttribute("transform", `translate(${x} ${y}) rotate(${rotate})`);
          },
          key: node.key,
          cur: null,
          element: text,
          isArea: !1,
          target: null,
          track: null,
          intro: null
        };
      }
      if (node.kind === "group" && node.className?.includes(LABEL_BOX_CLASS) === !0) {
        let box = document.createElementNS(SVG_NS, "g");
        return {
          apply: (arc) => {
            box.style.display = labelFits(arc, scale) ? "" : "none";
          },
          key: node.key,
          cur: null,
          element: box,
          isArea: !1,
          target: null,
          track: null,
          intro: null
        };
      }
      return null;
    }, elementOf = (node, id) => {
      let existing = elements.get(id);
      if (existing !== void 0)
        return { element: existing, state: states.get(id) ?? null };
      let state = create(node), element = state?.element ?? document.createElementNS(SVG_NS, "g");
      if (elements.set(id, element), state !== null)
        states.set(id, state);
      return { element, state };
    }, paintNode = (node, id, introPending, now) => {
      if (node.kind !== "area" && node.kind !== "label" && node.kind !== "group")
        return null;
      let { element, state } = elementOf(node, id) ?? {};
      if (element === void 0)
        return null;
      if (node.kind === "label") {
        if (labelIntro === null && !reduced)
          labelIntro = createIntroProgress(feed.enterTransition, feed.labelsDelayMs, () => {
            for (let current of states.values())
              if (current.element.localName === "text")
                current.element.style.opacity = String(labelIntro?.progress ?? 1);
          });
        paintLabel(element, node, scale);
      } else {
        if (node.kind === "area")
          applyStyle(element, node.style, scale);
        if (setOrRemove(element, "class", node.className), setOrRemove(element, "aria-hidden", node.ariaHidden === !0 ? "true" : void 0), node.kind === "group") {
          if (state === null)
            setOrRemove(element, "transform", translateOf(node));
          paintNodes(node.children, element, id, introPending, now);
        }
      }
      if (state !== null && state !== void 0)
        sync(state, node.key, introPending, now);
      return element;
    }, paintNodes = (nodes, parent, path, introPending, now) => {
      paintKeyed(nodes, parent, path, seen, (node, id) => paintNode(node, id, introPending, now));
    };
    return {
      destroy: () => {
        presentation.destroy(), cancelAnimationFrame(frame), frame = 0;
        for (let state of states.values())
          state.intro?.destroy();
        labelIntro?.destroy(), feed.presented.clear(), feed.paintHover = null;
      },
      getPresentationPoints: () => presentation.getPresentationPoints(),
      subscribePresentationPoints: (...args) => presentation.subscribePresentationPoints(...args),
      render: (scene) => {
        let current = now();
        scale = scene.width / feed.size, reduced = prefersReducedMotion();
        let introPending = first && !reduced;
        paintNodes(scene.nodes, svg, "", introPending, current), { view } = feed, first = !1;
        for (let [id, element] of elements)
          if (!seen.has(id))
            states.get(id)?.intro?.destroy(), element.remove(), elements.delete(id), states.delete(id);
        if (![...states.values()].some((state) => state.element.localName === "text"))
          labelIntro?.destroy(), labelIntro = null;
        seen.clear(), feed.onPainted?.(), presentation.setScene(scene, new Set([...states.values()].flatMap((state) => {
          let id = feed.geometry.get(state.key)?.arcId;
          return state.isArea && id !== void 0 ? [id] : [];
        }))), wake();
      }
    };
  });
  return layer.prerender = (scene, options) => {
    let scale = scene.width / feed.size, paint = (node) => {
      let entry = feed.geometry.get(node.key);
      if (node.kind === "group") {
        if (entry !== void 0 && node.className?.includes(LABEL_BOX_CLASS) && !labelFits(entry.arc, scale))
          return [];
        return [{ ...node, children: node.children.flatMap(paint) }];
      }
      if (entry === void 0)
        return [node];
      if (node.kind === "area")
        return [
          {
            ...node,
            path: sectorPath(entry.arc),
            ...node.style === void 0 ? {} : {
              style: {
                ...node.style,
                ...node.style.strokeWidth === void 0 ? {} : { strokeWidth: node.style.strokeWidth * scale }
              }
            }
          }
        ];
      if (node.kind === "label") {
        let pose = poseOf(entry.arc);
        return [
          {
            ...node,
            x: pose.x,
            y: pose.y,
            rotate: pose.rotate,
            ...node.fontSize === void 0 ? {} : { fontSize: node.fontSize * scale },
            ...node.style === void 0 ? {} : {
              style: {
                ...node.style,
                ...node.style.strokeWidth === void 0 ? {} : { strokeWidth: node.style.strokeWidth * scale }
              }
            }
          }
        ];
      }
      return [node];
    };
    return renderChartSvg({ ...scene, nodes: scene.nodes.flatMap(paint) }, options);
  }, layer;
};

// effect-ui/chart-core/sunburst/sunburst-mark.ts
var ghostOf = (area) => {
  let kept = area.className?.split(" ").filter((name) => name !== "bk-sunburst-branch").join(" "), { pointOwner: _pointOwner, className: _className, ...rest } = area;
  return { ...rest, ...kept === void 0 || kept === "" ? {} : { className: kept } };
}, isArea = (node) => node.kind === "area", labelText = (area, node, style) => ({
  anchor: "middle",
  baseline: "middle",
  fontSize: style.fontSize,
  fontWeight: style.fontWeight,
  key: `${area.key}:label`,
  kind: "label",
  className: `bk-sunburst-label ${style.classOf?.(node) ?? ""}`.trim(),
  style: {
    fill: style.fill,
    ...style.strokeWidth > 0 ? { stroke: style.stroke, strokeWidth: style.strokeWidth } : {}
  },
  text: style.nameOf(node),
  x: 0,
  y: 0
}), labelBox = (text) => ({
  ariaHidden: !0,
  children: [text],
  className: LABEL_BOX_CLASS,
  key: `${text.key}-box`,
  kind: "group"
}), rowSchema = Schema.Struct({
  id: Schema.String,
  parentId: Schema.NullOr(Schema.String),
  value: Schema.Finite
}), nativeNodeSchema = Schema.Struct({
  id: Schema.String,
  parentId: Schema.NullOr(Schema.String),
  ancestorIds: Schema.Array(Schema.String),
  branchId: Schema.NullOr(Schema.String),
  name: Schema.String,
  data: Schema.NullOr(rowSchema),
  depth: Schema.Finite,
  height: Schema.Finite,
  internal: Schema.Boolean,
  external: Schema.Boolean,
  value: Schema.Finite,
  source: Schema.Array(rowSchema),
  sourceIndexes: Schema.Array(Schema.Finite)
}), nativeNodeOf = (area) => {
  let datum = area.pointOwner?.datum;
  return Schema.is(nativeNodeSchema)(datum) ? datum : void 0;
}, depthOf = (area) => nativeNodeOf(area)?.ancestorIds.length ?? 0, popFor = (sector, point, className) => ({
  ...sector,
  ariaHidden: !0,
  ...className === void 0 ? {} : { className },
  key: `${sector.key}:pop`,
  ...point === void 0 ? {} : { pointOwner: point },
  style: { ...sector.style, opacity: 0 }
}), sectorClassName = (point, arcIndex, _decorations) => {
  let arcClass = arcIndex === void 0 ? void 0 : `bk-sb-a${arcIndex}`;
  return joinClasses(point.datum.external ? void 0 : "bk-sunburst-branch", arcClass) || void 0;
}, publish = (decorations, keys, arc, delayMs, arcId) => {
  for (let key of keys)
    if (key !== void 0)
      decorations.feed.geometry.set(key, {
        arc,
        delayMs,
        arcId: arcId ?? decorations.feed.geometry.get(key)?.arcId
      });
}, addSector = (build, child, point, decorations) => {
  let arc = decorations.arcOf(point.datum, build.layout);
  if (arc === void 0)
    return;
  decorations.registry?.set(point.datum.id, point);
  let arcIndex = decorations.arcIndexOf?.(point.datum), sector = {
    ...child,
    ...sectorClassName(point, arcIndex, decorations) === void 0 ? {} : { className: sectorClassName(point, arcIndex, decorations) ?? "" }
  }, sectorRank = [
    decorations.depthOf?.(point.datum) ?? point.datum.ancestorIds.length,
    arcIndex ?? build.areas.length + 1
  ];
  build.rank.set(sector, sectorRank), build.areas.push(sector), decorations.pushes?.set(point.datum.id, {
    thickness: arc[3] - arc[2],
    bisector: (arc[0] + arc[1]) / 2,
    halfSweep: (arc[1] - arc[0]) / 2,
    minR: arc[2],
    maxR: arc[3]
  });
  let delayMs = decorations.delayOf(point.datum), popKey = decorations.popOut > 0 ? `${sector.key}:pop` : void 0;
  if (popKey !== void 0)
    build.pops.push(popFor(sector, point, arcIndex === void 0 ? void 0 : `bk-sb-p${arcIndex}`));
  publish(decorations, [sector.key, popKey], arc, delayMs, point.datum.id);
  let label = decorations.labels === void 0 ? void 0 : labelText(child, point.datum, decorations.labels);
  if (label !== void 0) {
    let box = labelBox(label);
    publish(decorations, [label.key, box.key], arc, 0, point.datum.id), build.labels.push([sectorRank, box]);
  }
  build.entries.set(sector.key, {
    arc,
    arcId: point.datum.id,
    area: sector,
    label,
    rank: sectorRank
  });
}, addGhost = (build, trail, [key, previous], decorations) => {
  let ghost = ghostOf(previous.area), arc = previous.ghost ? previous.arc : collapsedArc(previous.arc);
  build.rank.set(ghost, previous.rank), build.areas.push(ghost);
  let box = previous.label === void 0 ? void 0 : labelBox(previous.label), arcIndex = /(?:^| )bk-sb-a(\d+)(?: |$)/u.exec(ghost.className ?? "")?.[1], popKey = decorations.popOut > 0 && arcIndex !== void 0 ? `${ghost.key}:pop` : void 0;
  if (popKey !== void 0)
    build.pops.push(popFor(ghost, void 0, `bk-sb-p${arcIndex}`));
  if (publish(decorations, [ghost.key, popKey, previous.label?.key, box?.key], arc, 0, previous.arcId), trail.set(key, {
    arc,
    arcId: previous.arcId,
    area: ghost,
    ghost: !0,
    label: previous.label,
    rank: previous.rank
  }), box !== void 0)
    build.labels.push([previous.rank, box]);
}, keepTrail = (build, trail, decorations) => {
  let live = new Set(build.areas.map((area) => area.key)), gone = [...trail].filter(([key]) => !live.has(key));
  trail.clear();
  for (let [key, entry] of build.entries)
    trail.set(key, { ...entry, ghost: !1 });
  for (let entry of gone)
    addGhost(build, trail, entry, decorations);
}, paintOrder = ([depthA, indexA], [depthB, indexB]) => depthA === depthB ? indexB - indexA : depthB - depthA, layers = (node, { areas, pops, labels, rank }) => {
  pops.sort((a, b) => depthOf(a) - depthOf(b)), areas.sort((a, b) => paintOrder(rank.get(a) ?? [0, 0], rank.get(b) ?? [0, 0]));
  let out = [{ ...node, children: areas }];
  if (labels.sort(([rankA], [rankB]) => paintOrder(rankA, rankB)), pops.length > 0)
    out.push({
      ariaHidden: !0,
      children: pops,
      className: "bk-sb-pops",
      key: `${node.key}:pop`,
      kind: "group",
      ...node.renderer === void 0 ? {} : { renderer: node.renderer }
    });
  if (labels.length > 0)
    out.push({
      ariaHidden: !0,
      children: labels.map(([, box]) => box),
      key: `${node.key}:labels`,
      kind: "group",
      ...node.renderer === void 0 ? {} : { renderer: node.renderer }
    });
  return out;
}, decorateGroup = (node, pointByKey, layout, decorations) => {
  let build = {
    areas: [],
    entries: /* @__PURE__ */ new Map,
    labels: [],
    layout,
    pops: [],
    rank: /* @__PURE__ */ new Map
  };
  for (let child of node.children) {
    let point = isArea(child) ? pointByKey.get(child.key) : void 0;
    if (point !== void 0 && isArea(child))
      addSector(build, child, point, decorations);
  }
  let baseAreas = [...build.areas];
  build.areas.length = 0, build.pops.length = 0, build.entries.clear();
  for (let [roleIndex, role] of decorations.segmentRoles.entries()) {
    let base = baseAreas.find((area) => area.className?.split(" ").includes(`bk-sb-a${role.index}`) === !0);
    if (base === void 0)
      continue;
    let entry = decorations.feed.geometry.get(base.key);
    if (entry === void 0)
      continue;
    let key = `${base.key}:role:${roleIndex}`, area = { ...base, key, style: { ...base.style, fill: role.fill } }, rank = build.rank.get(base) ?? [0, 0];
    if (build.rank.set(area, rank), build.areas.push(area), decorations.feed.geometry.set(key, entry), build.entries.set(key, { arc: entry.arc, arcId: entry.arcId, area, rank }), decorations.popOut > 0) {
      let pop = popFor(area, pointByKey.get(base.key), `bk-sb-p${role.index}`);
      build.pops.push(pop), decorations.feed.geometry.set(pop.key, entry);
    }
  }
  if (decorations.trail !== void 0) {
    for (let [key] of decorations.trail)
      if (Number(key.split(":role:").at(-1)) >= decorations.segmentRoles.length)
        decorations.trail.delete(key);
    keepTrail(build, decorations.trail, decorations);
  }
  return layers(node, build);
}, nativeSunburst = (rows, options, decorations, renderer) => {
  let base = sunburst(rows, { ...options, ...renderer === void 0 ? {} : { renderer } });
  return {
    ...base,
    initialize: (context) => {
      let initialized = base.initialize(context);
      return {
        ...initialized,
        render: (renderContext) => {
          let scene = initialized.render(renderContext);
          decorations.pushes?.clear(), decorations.feed.geometry.clear(), decorations.feed.view = decorations.view, decorations.feed.sweepMs = decorations.sweepMs, decorations.feed.enterTransition = decorations.enterTransition, decorations.feed.labelsDelayMs = decorations.labelsDelayMs;
          let pointByKey = new Map((scene.points ?? []).map((point) => [point.key, point])), nodes = scene.nodes.flatMap((node) => node.kind === "group" ? decorateGroup(node, pointByKey, renderContext.layout, decorations) : [node]);
          return { ...scene, nodes };
        }
      };
    }
  };
};

// effect-ui/chart-core/sunburst/definition.ts
var EXIT_MS = 320, buildDefinition = (input) => {
  let {
    model,
    focus,
    fillOf,
    segmentRoles,
    hasCenter,
    labels,
    sweepMs,
    enterTransition,
    enterStaggerScale,
    feed,
    sectorRenderer,
    isIntro,
    center,
    controlled,
    hoverPop,
    padding,
    controller,
    registry,
    pushes,
    trail,
    scene,
    noteSource,
    moving,
    hoveredId
  } = input, { maxDepth, arcs } = model, arcById = new Map(arcs.map((arc) => [arc.id, arc])), authored = new Set(segmentRoles.map((role) => role.index)), enter = buildEnterDelays(arcs, enterStaggerScale), hubFraction = hubScale(focus.depth), hubRadius = (radius) => radius / Math.max(1, maxDepth) * hubFraction, subtreeRings = 1;
  for (let arc of arcs)
    if (arc.id.startsWith(`${focus.id} / `))
      subtreeRings = Math.max(subtreeRings, arc.depth - focus.depth);
  let ringWidthOf = (radius) => (radius - hubRadius(radius)) / Math.max(1, maxDepth - focus.depth), hubFill = focus.depth === 0 ? sunburstCssVars.background : defaultSunburstColors[focus.categoryIndex % defaultSunburstColors.length] ?? sunburstCssVars.slice1, sectorMotion = (context) => {
    if (context.phase === "enter")
      return {
        delay: isIntro() ? enter.delays.get(context.datum?.id ?? "") ?? 0 : 0,
        transition: { duration: sweepMs, easing: REVEAL_EASING, type: "tween" }
      };
    if (context.phase === "exit")
      return { transition: { duration: EXIT_MS, easing: "ease-out", type: "tween" } };
    return;
  }, swept = (datum, x, y) => {
    let at = center(), entry = feed.presented.get(datum.id);
    if (entry === void 0 || at === null)
      return isHub(datum);
    let { arc, visual, progress } = entry;
    if (progress <= 0)
      return !1;
    let lead = arc[0], span = (arc[1] - lead) * progress, inner = arc[2] < 1 ? 0 : arc[2], outer = arc[3], box = sweptArcBox(visual[0], (visual[1] - visual[0]) * progress, visual[2], visual[3]), qx = box.x + (x - at.x - box.x) / progress, qy = box.y + (y - at.y - box.y) / progress, sweep = (Math.atan2(qx, -qy) - lead + 4 * Math.PI) % (2 * Math.PI), radius = Math.hypot(qx, qy);
    return sweep <= span && radius >= inner && radius <= outer;
  }, presentedAt = (x, y) => {
    for (let [id] of [...feed.presented].toReversed()) {
      let arc = arcById.get(id), point = registry.get(id);
      if (arc !== void 0 && authored.has(arc.arcIndex) && point !== void 0 && swept(point.datum, x, y))
        return point;
    }
    return null;
  }, rows = buildRows(model), sectorLabels = labelsOption(labels, arcById), sunburstMark = nativeSunburst(rows, {
    className: "bk-sb-mark",
    fill: (node) => fillOf(node.id),
    id: "sunburst",
    innerRadius: ({ radius }) => hubRadius(radius),
    outerRadius: ({ radius }) => hubRadius(radius) + ringWidthOf(radius) * subtreeRings,
    nodeId: "id",
    parentId: "parentId",
    rootId: focus.id,
    stroke: sunburstCssVars.ring,
    strokeWidth: 1,
    value: "value"
  }, {
    segmentRoles,
    arcIndexOf: (node) => arcById.get(node.id)?.arcIndex,
    depthOf: (node) => arcById.get(node.id)?.depth,
    pushes,
    arcOf: (node, layout) => {
      let arc = arcById.get(node.id);
      if (arc === void 0)
        return;
      let outer = hubRadius(layout.radius) + ringWidthOf(layout.radius) * subtreeRings;
      return sectorArc({
        endAngle: layout.endAngle,
        inner: hubRadius(layout.radius),
        outer,
        rings: subtreeRings,
        rootEnd: focus.a1,
        rootStart: focus.a0,
        startAngle: layout.startAngle
      }, arc.a0, arc.a1, arc.depth - focus.depth);
    },
    delayOf: (node) => isIntro() ? enter.delays.get(node.id) ?? 0 : 0,
    feed,
    sweepMs,
    enterTransition,
    labelsDelayMs: enter.maxDelay + sweepMs * 0.85,
    view: focus.id,
    popOut: hoverPop,
    registry,
    trail,
    labels: sectorLabels
  }, sectorRenderer), polarMarks = hasCenter ? [sunburstMark, hubMark(hubRadius, hubFill)] : [sunburstMark], motion = (context) => sectorMotion(context) ?? {
    transition: { duration: ZOOM_MS, easing: ZOOM_EASING, type: "tween" }
  };
  return defineChart({
    focus: createSunburstFocus({
      orderOf: (datum) => {
        if (isHub(datum))
          return focus.depth > 0 ? -1 : void 0;
        let arc = arcById.get(datum.id);
        return arc === void 0 || !authored.has(arc.arcIndex) || !arc.id.startsWith(`${focus.id} / `) ? void 0 : arc.arcIndex;
      },
      scene,
      swept,
      exactAt: (x, y) => presentedAt(x, y),
      heldAt: (x, y) => {
        if (!moving() || presentedAt(x, y) !== null)
          return;
        let id = hoveredId();
        return id === null ? null : registry.get(id) ?? null;
      }
    }),
    selection: {
      change: (_point, source) => {
        noteSource(source);
      },
      type: "keyed"
    },
    focusRing: !1,
    keyboard: !0,
    margin: 0,
    marks: [
      polar({
        endAngle: END_ANGLE,
        inset: padding,
        marks: polarMarks,
        scales: { angle: null, radius: null },
        startAngle: START_ANGLE
      })
    ],
    ...controlled ? { cursor: { controller, match: "xy", mode: "focus", use: cursorHost } } : {},
    motion,
    scales: { x: null, y: null }
  });
};

// effect-ui/chart-core/sunburst/hover-growth.ts
import { animateSingleValue as animateSingleValue2 } from "motion-dom-effect-ui-charts";

// effect-ui/chart-core/sunburst/push.ts
var onPath = (arc, hovered) => arc.id === hovered.id || hovered.id.startsWith(`${arc.id}${ID_SEP}`), growTargets = ({
  arcs,
  sectors,
  hovered,
  focusDepth,
  maxDepth,
  popOut
}) => {
  let targets = /* @__PURE__ */ new Map, ringWidth = sectors.get(hovered.id)?.thickness ?? 0;
  if (ringWidth <= 0)
    return targets;
  let radius = ringWidth * Math.max(1, maxDepth - focusDepth) / (1 - hubScale(focusDepth) / Math.max(1, maxDepth)), reference = ringOptions(1, maxDepth, radius).ringWidth, maxExpanded = reference + hoverGrowForPathSegment(popOut, reference, 1), segmentGrow = hoverGrowForPathSegment(popOut, ringWidth, Math.max(1, hovered.depth - focusDepth));
  for (let arc of arcs) {
    let sector = sectors.get(arc.id);
    if (sector !== void 0 && arc.depth > focusDepth && onPath(arc, hovered))
      targets.set(arc.id, sector.thickness >= maxExpanded ? 0 : Math.min(segmentGrow, maxExpanded - sector.thickness));
  }
  return targets;
}, classOf = (kind, index) => kind === "l" ? `bk-sb-l-${index}` : `bk-sb-${kind}${index}`;
function createPushWriter() {
  let desired = /* @__PURE__ */ new WeakMap, KEY_SEP = " ", writeOn = (element, name, value) => {
    if (value === void 0)
      element.removeAttribute(name);
    else
      element.setAttribute(name, value);
  }, applyOn = (host, cls, name, value) => {
    for (let element of host.querySelectorAll(`.${cls}`))
      writeOn(element, name, value);
  }, reapplyPush = (host) => {
    let wanted = host === null ? void 0 : desired.get(host);
    if (host !== null && wanted !== void 0)
      for (let [key, value] of wanted) {
        let [kind = "a", index = "0", name = ""] = key.split(" ");
        applyOn(host, classOf(kind === "p" || kind === "l" ? kind : "a", Number(index)), name, value);
      }
  }, setOn = (host, kind, index, name, value) => {
    let wanted = desired.get(host) ?? /* @__PURE__ */ new Map;
    desired.set(host, wanted);
    let key = [kind, index, name].join(" ");
    if (wanted.get(key) === (value ?? void 0))
      return;
    if (value === null)
      wanted.delete(key);
    else
      wanted.set(key, value);
    applyOn(host, classOf(kind, index), name, value ?? void 0);
  };
  return { reapplyPush, setFlag: (host, kind, name, indexes) => {
    let wanted = new Set(indexes);
    for (let key of desired.get(host)?.keys() ?? []) {
      let [keyKind, index = "0", keyName] = key.split(" ");
      if (keyKind === kind && keyName === name && !wanted.has(Number(index)))
        setOn(host, kind, Number(index), name, null);
    }
    for (let index of wanted)
      setOn(host, kind, index, name, "");
  } };
}

// effect-ui/chart-core/sunburst/hover-growth.ts
function createHoverGrowth(feed) {
  let targets = /* @__PURE__ */ new Map, controls;
  return {
    clear() {
      controls?.stop(), controls = void 0, targets = /* @__PURE__ */ new Map, feed.growth.clear(), feed.paintHover?.();
    },
    sync(input) {
      let next = input.hovered === null ? /* @__PURE__ */ new Map : growTargets({ ...input, hovered: input.hovered });
      if (next.size === targets.size && [...next].every(([id, value]) => targets.get(id) === value))
        return;
      controls?.stop(), targets = next;
      let starts = new Map(feed.growth), ids = /* @__PURE__ */ new Set([...starts.keys(), ...targets.keys()]), paint = (progress) => {
        feed.growth.clear();
        for (let id of ids) {
          let start = starts.get(id) ?? 0, value = start + ((targets.get(id) ?? 0) - start) * progress;
          if (value > 0.01)
            feed.growth.set(id, value);
        }
        feed.paintHover?.();
      };
      if (prefersReducedMotion())
        paint(1);
      else
        controls = animateSingleValue2(0, 1, {
          duration: 0.42,
          ease: [0.22, 1, 0.36, 1],
          onUpdate: paint
        });
    }
  };
}

// effect-ui/chart-core/sunburst/build.ts
var sameSunburstDrawing = function(a, b) {
  let values = (p) => [
    p.data,
    p.size,
    p.focusId,
    p.hoverPop,
    p.padding,
    p.enterTransition?.duration,
    p.enterStaggerScale,
    p.hoveredIndex === void 0,
    ...p.children.flatMap((child) => child.role === "segment" ? [child.props.index, child.props.color, child.props.fill, child.props.fillOpacity] : child.role === "labels" ? [child.props.fontSize, child.props.fill, child.props.stroke, child.props.strokeWidth] : child.role === "center" ? ["center"] : [])
  ], left = values(a), right = values(b);
  return left.length === right.length && left.every((value, index) => Object.is(value, right[index]));
};
function sunburstPlan(props, state) {
  let model = buildArcs(props.data), focus = model.focusById.get(props.focusId ?? state.focusId ?? model.rootId) ?? model.focusById.get(model.rootId);
  if (focus === void 0)
    throw TypeError("Sunburst root focus missing");
  let segments = /* @__PURE__ */ new Map, labels = null, hasCenter = !1;
  for (let child of props.children)
    switch (child.role) {
      case "segment":
        segments.set(child.props.index, child.props);
        break;
      case "labels":
        labels = child.props;
        break;
      case "center":
        hasCenter = !0;
        break;
    }
  let size = props.size ?? 520, unit = state.width > 0 ? state.width / size : 1, fillOf = (id) => {
    let arc = model.arcs.find((arc) => arc.id === id);
    if (arc === void 0)
      return sunburstCssVars.slice1;
    let override = segments.get(arc.arcIndex), base = override?.fill ?? override?.color ?? arc.fill ?? arc.color ?? defaultSunburstColors.at(arc.categoryIndex % defaultSunburstColors.length) ?? sunburstCssVars.slice1;
    return withAlpha(base, override?.fillOpacity ?? opacityForRelativeDepth(arc.depth - focus.depth));
  };
  return {
    segmentRoles: model.arcs.map((arc) => {
      let role = segments.get(arc.arcIndex), base = role?.fill ?? role?.color ?? arc.fill ?? arc.color ?? defaultSunburstColors.at(arc.categoryIndex % defaultSunburstColors.length) ?? sunburstCssVars.slice1;
      return {
        index: arc.arcIndex,
        fill: withAlpha(base, role?.fillOpacity ?? opacityForRelativeDepth(arc.depth - focus.depth))
      };
    }),
    model,
    focus,
    segments,
    labels,
    hasCenter,
    size,
    unit,
    fillOf,
    padding: (props.padding ?? defaultSunburstGrowPadding(model.maxDepth, size, props.hoverPop ?? 8)) * unit,
    hoverPop: (props.hoverPop ?? 8) * unit,
    sweepMs: props.enterTransition?.duration === void 0 ? 1100 : props.enterTransition.duration * 1000
  };
}
function sunburstResources(size, now) {
  let trail = /* @__PURE__ */ new Map, feed = createSectorFeed(size), renderStart = { current: null };
  return {
    feed,
    hover: createHoverGrowth(feed),
    renderStart,
    sectorRenderer: createSectorLayer(feed, renderStart, now),
    controller: createChartCursor(),
    registry: /* @__PURE__ */ new Map,
    pushes: /* @__PURE__ */ new Map,
    trail
  };
}

// effect-ui/chart-core/sunburst/host.ts
var renderer = motion({ initial: "always", respectReducedMotion: !0 }), SUNBURST_DESCRIPTION = "Use arrow keys to inspect segments and Enter or Space to zoom into a branch. Once zoomed in, press Escape, or arrow to the center disc and press Enter or Space, to zoom out.";

class SunburstHost {
  root = document.createElement("div");
  #stage = document.createElement("div");
  #writer = createPushWriter();
  #observe;
  #clock;
  #props;
  #state;
  #fade;
  #plan;
  #resources;
  #chart;
  #scene = null;
  #interaction;
  #hold;
  #tap;
  #timer = 0;
  #movingTimer = 0;
  #moving = !1;
  #keyZoom = !1;
  #pendingFocus = null;
  #hoverPath = [];
  #center = null;
  #playKey = 0;
  constructor(element, state, props, observe, clock) {
    this.#state = state, this.#props = props, this.#observe = observe, this.#clock = clock, this.#plan = sunburstPlan(props, state), this.#resources = sunburstResources(this.#plan.size, clock), element.replaceChildren(this.root), this.#mount(), this.#fade = mountStageFade(this.#stage);
  }
  #mount() {
    this.#playKey = this.#props.playKey ?? 0, this.root.className = `max-w-full w-[var(--bkm-sb-size)] ${this.#props.className ?? ""}`, this.root.style.setProperty("--bkm-sb-size", `${this.#plan.size}px`), this.#stage.className = "bk-sb-stage [aspect-ratio:1_/_1] max-w-[var(--bkm-sb-size)]", this.root.replaceChildren(this.#stage);
    let delays = buildEnterDelays(this.#plan.model.arcs, this.#props.enterStaggerScale ?? 1), sweep = this.#plan.sweepMs;
    if (this.root.toggleAttribute("data-bk-intro", !prefersReducedMotion()), this.root.style.setProperty("--bkm-sb-label-delay", `${delays.maxDelay + sweep * 0.85}ms`), this.root.style.setProperty("--bkm-sb-label-dur", `${sweep}ms`), this.#resources.renderStart.current = this.#clock(), this.#resources.feed.onPainted = () => this.#writer.reapplyPush(this.root), this.#hold = createKeyboardHold(this.root, () => this.#interaction), this.#tap = mountTapFocus(this.root, () => this.#interaction, "press"), this.root.addEventListener("keydown", this.#escape), this.root.addEventListener("pointermove", this.#markMoving, !0), this.root.addEventListener("click", this.#clickOnlyZoom, !0), this.#plan.model.maxDepth > 0)
      this.#chart = mountChartRenderer(this.#stage, this.#options());
    this.#timer = this.root.ownerDocument.defaultView?.setTimeout(() => this.#observe({ _tag: "ObservedEntered" }), delays.maxDelay + sweep + sweep * 0.85) ?? 0, this.#applyHover();
  }
  #options() {
    let p = this.#plan, r = this.#resources;
    return {
      idPrefix: this.#state.id,
      renderer,
      aspectRatio: 1,
      ariaDescription: SUNBURST_DESCRIPTION,
      ariaLabel: `Sunburst chart of ${this.#props.data.name}`,
      definition: buildDefinition({
        now: this.#clock,
        controller: r.controller,
        enterStaggerScale: this.#props.enterStaggerScale ?? 1,
        fillOf: p.fillOf,
        segmentRoles: p.segmentRoles,
        focus: p.focus,
        feed: r.feed,
        sectorRenderer: r.sectorRenderer,
        isIntro: () => !this.#state.entered,
        center: () => this.#center,
        controlled: this.#props.hoveredIndex !== void 0,
        introAt: () => r.renderStart.current,
        hasCenter: p.hasCenter,
        labels: p.labels,
        hoverPop: p.hoverPop,
        model: p.model,
        padding: p.padding,
        pushes: r.pushes,
        registry: r.registry,
        scene: () => this.#scene,
        noteSource: (source) => {
          this.#keyZoom = source === "keyboard";
        },
        moving: () => this.#moving,
        hoveredId: () => this.#state.hoveredIndex === null ? null : p.model.arcs.at(this.#state.hoveredIndex)?.id ?? null,
        trail: r.trail,
        sweepMs: p.sweepMs,
        enterTransition: this.#props.enterTransition
      }),
      onRender: ({
        scene,
        interaction
      }) => {
        if (this.#scene = scene, this.#interaction = interaction, this.#center = {
          x: scene.chart.x + scene.chart.width / 2,
          y: scene.chart.y + scene.chart.height / 2
        }, scene.width !== this.#state.width || scene.height !== this.#state.height)
          this.#observe({ _tag: "ObservedSize", width: scene.width, height: scene.height });
        if (this.#pendingFocus !== null) {
          let target = scene.points.find((point) => !isHub(point.datum) && point.datum.id === this.#pendingFocus) ?? scene.points.find((point) => isHub(point.datum));
          if (this.#pendingFocus = null, target !== void 0)
            this.#hold?.setKeyboardFocus(target);
        }
        this.#controlledCursor(), this.#applyHover();
      },
      onFocusChange: (point) => {
        this.#hold?.onFocus(point), this.root.toggleAttribute("data-bk-hub", isHub(point?.datum));
        let index = point === null || isHub(point.datum) ? null : p.model.arcs.find((arc) => arc.id === point.datum.id)?.arcIndex ?? null;
        this.#hover(index);
      },
      onSelect: (point) => this.#selectZoom(point)
    };
  }
  #hover(index) {
    if (this.#props.hoveredIndex !== void 0) {
      this.#props.onHoverChange?.(index), this.#observe({ _tag: "ObservedControlledHover", index });
      return;
    }
    if (this.#state.hoveredIndex === index)
      return;
    this.#observe({ _tag: "ObservedHover", index });
  }
  #applyHover() {
    let p = this.#plan, index = this.#props.hoveredIndex === void 0 ? this.#state.hoveredIndex : this.#props.hoveredIndex, arc = index === null ? null : p.model.arcs.at(index) ?? null;
    if (this.#resources.hover.sync({
      arcs: p.model.arcs,
      focusDepth: p.focus.depth,
      hovered: arc,
      maxDepth: p.model.maxDepth,
      popOut: p.hoverPop,
      sectors: this.#resources.pushes
    }), arc === null) {
      this.#writer.setFlag(this.root, "a", "data-bk-d", []), this.#writer.setFlag(this.root, "a", "data-bk-p", []), this.#writer.setFlag(this.root, "p", "data-bk-p", []), this.#writer.setFlag(this.root, "l", "data-bk-r", []);
      for (let name of ["data-bk-pop", "data-bk-path", "data-bk-hov"])
        this.root.removeAttribute(name);
      this.#resources.feed.paintHover?.();
      return;
    }
    let path = [], below = [];
    for (let other of p.model.arcs)
      if (other.id === arc.id || arc.id.startsWith(`${other.id} / `))
        path.push(other.arcIndex);
      else if (other.id.startsWith(`${arc.id} / `))
        below.push(other.arcIndex);
    this.#hoverPath = path, this.root.removeAttribute("data-bk-snap"), this.#writer.setFlag(this.root, "a", "data-bk-s", []), this.#writer.setFlag(this.root, "a", "data-bk-d", below), this.#writer.setFlag(this.root, "a", "data-bk-p", path), this.#writer.setFlag(this.root, "p", "data-bk-p", path), this.#writer.setFlag(this.root, "l", "data-bk-r", [...path, ...below]), this.root.setAttribute("data-bk-pop", String(arc.arcIndex)), this.root.setAttribute("data-bk-path", path.join(" ")), this.root.setAttribute("data-bk-hov", ""), this.#resources.feed.paintHover?.();
  }
  #controlledCursor() {
    if (this.#props.hoveredIndex === void 0)
      return;
    let arc = this.#props.hoveredIndex === null ? void 0 : this.#plan.model.arcs.at(this.#props.hoveredIndex), point = arc === void 0 ? void 0 : this.#resources.registry.get(arc.id);
    this.#resources.controller.setState(point === void 0 ? null : {
      anchor: "value",
      origin: { datumIndex: point.datumIndex, key: point.key, markId: point.markId },
      pinned: !1,
      source: "pointer",
      value: { x: point.xValue, y: point.yValue }
    });
  }
  #zoomable(datum) {
    return isHub(datum) ? this.#plan.focus.parentId !== null : this.#plan.model.arcs.find((arc) => arc.id === datum.id)?.hasChildren === !0;
  }
  #zoomTo(id) {
    if (id === this.#plan.focus.id || !this.#plan.model.focusById.has(id))
      return;
    if (this.root.setAttribute("data-bk-snap", ""), this.#resources.hover.clear(), this.#writer.setFlag(this.root, "a", "data-bk-s", this.#hoverPath), this.#hover(null), this.#props.focusId !== void 0)
      this.#props.onFocusChange?.(id), this.#observe({ _tag: "ObservedControlledFocus", id });
    else
      this.#observe({ _tag: "ObservedFocus", id });
  }
  #selectZoom(point) {
    if (point === null)
      return;
    if (isHub(point.datum)) {
      let parent = this.#plan.focus.parentId;
      if (parent !== null)
        this.#pendingFocus = this.#keyZoom ? this.#plan.focus.id : null, this.#zoomTo(parent);
    } else if (this.#zoomable(point.datum))
      this.#pendingFocus = this.#keyZoom ? this.#plan.model.arcs.find((arc) => arc.parentId === point.datum.id)?.id ?? null : null, this.#zoomTo(point.datum.id);
  }
  #escape = (event) => {
    if (event.key === "Escape" && !(event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) && this.#plan.focus.parentId !== null)
      this.#pendingFocus = this.#plan.focus.id, this.#zoomTo(this.#plan.focus.parentId), event.preventDefault(), event.stopPropagation();
  };
  #markMoving = () => {
    this.#moving = !0;
    let view = this.root.ownerDocument.defaultView;
    view?.clearTimeout(this.#movingTimer), this.#movingTimer = view?.setTimeout(() => {
      this.#moving = !1;
    }, 0) ?? 0;
  };
  #clickOnlyZoom = (event) => {
    this.#moving = !1;
    let datum = this.#interaction?.resolvePointer(event.clientX, event.clientY)?.point.datum;
    if (datum === void 0 || !this.#zoomable(datum))
      event.stopPropagation();
  };
  configure(props) {
    if (this.#props === props)
      return;
    let unchanged = sameSunburstDrawing(this.#props, props);
    if (this.root.className = `max-w-full w-[var(--bkm-sb-size)] ${props.className ?? ""}`, unchanged && this.#playKey === (props.playKey ?? 0)) {
      this.#props = props, this.#controlledCursor(), this.#applyHover();
      return;
    }
    let replay = this.#playKey !== (props.playKey ?? 0) || this.#plan.size !== (props.size ?? 520);
    if (this.#props = props, this.#plan = sunburstPlan(props, this.#state), replay) {
      if (this.#playKey !== (props.playKey ?? 0) && this.#state.entered) {
        this.#observe({ _tag: "ObservedReplay" });
        return;
      }
      this.#release(), this.#resources = sunburstResources(this.#plan.size, this.#clock), this.#mount();
    } else
      this.#chart?.update(this.#options());
  }
  update(state, inputs) {
    let previous = this.#state;
    if (this.#state = state, inputs.configure(this), !state.entered && this.#playKey !== (this.#props.playKey ?? 0))
      this.#release(), this.#resources = sunburstResources(this.#plan.size, this.#clock), this.#mount();
    if (state.focusId !== previous.focusId || state.width !== previous.width)
      this.#plan = sunburstPlan(this.#props, state), this.#chart?.update(this.#options());
    if (state.entered)
      this.root.removeAttribute("data-bk-intro"), this.root.style.removeProperty("--bkm-sb-label-delay"), this.root.style.removeProperty("--bkm-sb-label-dur");
    this.#controlledCursor(), this.#applyHover();
  }
  #release() {
    this.#resources.hover.clear(), this.#chart?.destroy(), this.#hold?.destroy(), this.#tap?.(), this.root.ownerDocument.defaultView?.clearTimeout(this.#timer), this.root.ownerDocument.defaultView?.clearTimeout(this.#movingTimer), this.root.removeEventListener("keydown", this.#escape), this.root.removeEventListener("pointermove", this.#markMoving, !0), this.root.removeEventListener("click", this.#clickOnlyZoom, !0), this.#resources.feed.onPainted = null;
  }
  destroy() {
    this.#fade(), this.#release(), this.root.remove();
  }
}

// effect-ui/chart-core/sunburst/public-geometry.ts
var arcPath = function(geometry, progress, radialProgress = progress) {
  if (progress <= 0 && radialProgress <= 0)
    return null;
  let p = Math.min(1, Math.max(0, progress)), radialP = Math.min(1, Math.max(0, radialProgress)), { a0, a1, innerR, outerR } = geometry;
  if (p >= 1 && radialP >= 1)
    return arcPathFromRadii(a0, a1, innerR, outerR);
  let currentInner = innerR < 1 ? 0 : innerR, currentOuter = innerR < 1 ? outerR * radialP : innerR + (outerR - innerR) * radialP;
  return arcPathFromRadii(a0, a0 + (a1 - a0) * p, currentInner, currentOuter);
}, geometryFor = function(arc, focus, maxDepth, radius) {
  if (arc.depth <= focus.depth)
    return null;
  if (arc.id !== focus.id && !arc.id.startsWith(`${focus.id}${ID_SEP}`))
    return null;
  let { centerR, ringWidth } = ringOptions(focus.depth, maxDepth, radius), relativeDepth = arc.depth - focus.depth, focusSpan = focus.a1 - focus.a0, mapAngle = (angle) => focusSpan <= 0.000000001 ? TOP2 : TOP2 + (angle - focus.a0) / focusSpan * TWO_PI;
  return {
    a0: mapAngle(arc.a0),
    a1: mapAngle(arc.a1),
    innerR: centerR + (relativeDepth - 1) * ringWidth,
    outerR: centerR + relativeDepth * ringWidth
  };
};
var arcPathFromRadii = function(currentA0, currentA1, currentInner, currentOuter) {
  if (currentOuter - currentInner < 0.5 || currentA1 - currentA0 < 0.001)
    return null;
  let largeArc = currentA1 - currentA0 > Math.PI ? 1 : 0, outerX0 = Math.sin(currentA0) * currentOuter, outerY0 = -Math.cos(currentA0) * currentOuter, outerX1 = Math.sin(currentA1) * currentOuter, outerY1 = -Math.cos(currentA1) * currentOuter;
  if (currentInner < 1)
    return `M 0 0 L ${outerX0} ${outerY0} A ${currentOuter} ${currentOuter} 0 ${largeArc} 1 ${outerX1} ${outerY1} Z`;
  let innerX1 = Math.sin(currentA1) * currentInner, innerY1 = -Math.cos(currentA1) * currentInner, innerX0 = Math.sin(currentA0) * currentInner, innerY0 = -Math.cos(currentA0) * currentInner;
  return `M ${outerX0} ${outerY0} A ${currentOuter} ${currentOuter} 0 ${largeArc} 1 ${outerX1} ${outerY1} L ${innerX1} ${innerY1} A ${currentInner} ${currentInner} 0 ${largeArc} 0 ${innerX0} ${innerY0} Z`;
};
var TOP2 = -Math.PI / 2, TWO_PI = 2 * Math.PI;

// effect-ui/charts/sunburst-engine-entry.ts
function node(source) {
  let { children, ...fields } = source;
  return { ...fields, ...children ? { children: children.map(node) } : {} };
}
function sourceProps(props) {
  let children = [
    ...(props.segments ?? []).map((props) => ({ role: "segment", props })),
    ...props.center === !1 ? [] : [{ role: "center", props: {} }],
    ...props.labels ? [{ role: "labels", props: props.labels }] : []
  ];
  return { ...props, data: node(props.data), children };
}
function initialState(props) {
  return {
    id: `${props.id}-live`,
    revision: 0,
    epoch: 1,
    mounted: !0,
    entered: !1,
    width: 0,
    height: 0,
    focusId: props.focusId ?? null,
    hoveredIndex: props.hoveredIndex ?? null
  };
}
function buildSunburstArcs(data) {
  return buildArcs(node(data));
}
function sunburstSnapshot(props, focusId = null, hoveredIndex = null) {
  let model = buildArcs(node(props.data)), focus = model.focusById.get(props.focusId ?? focusId ?? model.rootId) ?? model.focusById.get(model.rootId);
  if (!focus)
    throw TypeError("Sunburst root focus missing");
  let hovered = model.arcs.at(props.hoveredIndex === void 0 ? hoveredIndex ?? -1 : props.hoveredIndex ?? -1);
  return {
    focusId: focus.id,
    hoveredIndex: props.hoveredIndex === void 0 ? hoveredIndex : props.hoveredIndex,
    hint: hovered ? hovered.trail.join("  ›  ") : focus.depth === 0 ? "Click a segment to zoom in · hover to inspect" : "Click the center to zoom out",
    trail: [...model.focusById.values()].filter((item) => focus.id === item.id || focus.id.startsWith(`${item.id} / `)).map(({ id, name }) => ({ id, name }))
  };
}
function sunburstGeometry(props) {
  let plan = sunburstPlan(sourceProps(props), initialState(props)), radius = plan.size / 2 - plan.padding;
  return {
    size: plan.size,
    paths: plan.model.arcs.flatMap((arc) => {
      let geometry = geometryFor(arc, plan.focus, plan.model.maxDepth, radius), path = geometry && arcPath(geometry, 1);
      return path ? [{ id: arc.id, d: path, fill: plan.fillOf(arc.id) }] : [];
    })
  };
}
function mountSunburst(element, initial, observe) {
  let props = initial, source = sourceProps(props), state = initialState(props), host, destroyed = !1, scheduled = !1, inputs = {
    configure: () => host?.configure(source)
  }, label = () => {
    if (props.ariaLabel !== void 0)
      host?.root.querySelectorAll('[role="img"]').forEach((node) => node.setAttribute("aria-label", props.ariaLabel ?? ""));
  }, sync = () => {
    if (scheduled || destroyed)
      return;
    scheduled = !0, queueMicrotask(() => {
      if (scheduled = !1, !destroyed)
        host?.update(state, inputs), label();
    });
  }, observed = (event) => {
    let requestedFocus, requestedHover;
    switch (event._tag) {
      case "ObservedControlledFocus":
        requestedFocus = event.id;
        break;
      case "ObservedControlledHover":
        requestedHover = event.index;
        break;
      case "ObservedFocus":
        state = { ...state, focusId: event.id, hoveredIndex: null }, requestedFocus = event.id ?? props.data.name;
        break;
      case "ObservedHover":
        state = { ...state, hoveredIndex: event.index }, requestedHover = event.index;
        break;
      case "ObservedSize":
        state = { ...state, width: event.width, height: event.height };
        break;
      case "ObservedEntered":
        state = { ...state, entered: !0 };
        break;
      case "ObservedReplay":
        state = { ...state, entered: !1, epoch: state.epoch + 1 };
        break;
    }
    if (observe({
      ...sunburstSnapshot(props, state.focusId, state.hoveredIndex),
      ...requestedFocus === void 0 ? {} : { requestedFocus },
      ...requestedHover === void 0 ? {} : { requestedHover }
    }), event._tag !== "ObservedControlledHover" && event._tag !== "ObservedControlledFocus")
      sync();
  }, labels = new MutationObserver(label);
  labels.observe(element, { childList: !0, subtree: !0 });
  try {
    host = new SunburstHost(element, state, source, observed, () => performance.now());
  } catch (error) {
    throw labels.disconnect(), error;
  }
  return label(), {
    update(next) {
      if (next.id !== initial.id)
        throw TypeError("Sunburst id must remain stable");
      props = next, source = sourceProps(props), sync();
    },
    focus(id) {
      if (props.focusId === void 0)
        state = { ...state, focusId: id, hoveredIndex: null };
      observe({ ...sunburstSnapshot(props, state.focusId, state.hoveredIndex), requestedFocus: id }), sync();
    },
    destroy() {
      destroyed = !0, labels.disconnect(), host?.destroy(), host = void 0;
    }
  };
}
export {
  SUNBURST_DESCRIPTION,
  buildSunburstArcs,
  mountSunburst,
  sunburstGeometry,
  sunburstSnapshot
};
