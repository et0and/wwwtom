// Built from shared Bklit TypeScript geometry, drawing and scoped lifecycles. MIT; see NOTICE.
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

// effect-ui/chart-core/kit/classes.ts
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
var cn = (...inputs) => twMerge(clsx(inputs));

// effect-ui/chart-core/choropleth/context.ts
import { geoPath as geoPath2 } from "d3-geo";

// effect-ui/chart-core/choropleth/projection.ts
import { geoGraticule, geoMercator } from "d3-geo";

// effect-ui/chart-core/choropleth/resources-runtime.ts
var resourceElement = function resourceElement(resource) {
  let element = document.createElementNS("http://www.w3.org/2000/svg", resource.tag);
  for (let [name, value] of Object.entries(resource.attributes))
    element.setAttribute(name, String(value));
  for (let child of resource.children ?? [])
    element.append(typeof child === "string" ? document.createTextNode(child) : resourceElement(child));
  return element;
}, scopePatterns = function(resources, prefix) {
  return resources.map((resource) => ({
    ...resource,
    attributes: {
      ...resource.attributes,
      ...typeof resource.attributes.id === "string" ? { id: prefix + resource.attributes.id } : {}
    },
    children: (resource.children ?? []).map((child) => typeof child === "string" ? child : scopePatterns([child], prefix)[0] ?? child)
  }));
};

// effect-ui/chart-core/choropleth/projection.ts
var FEATURES_ID = "choropleth", GRATICULE_ID = "choropleth-graticule", DEFAULT_COLORS = [
  "var(--chart-scale-01)",
  "var(--chart-scale-02)",
  "var(--chart-scale-03)",
  "var(--chart-scale-04)",
  "var(--chart-scale-05)"
], REFERENCE_WIDTH = 630, BASE_SCALE = 100, TRANSLATE_Y_OFFSET = 50, resolveFill = (feature, index, config, idPrefix = "") => {
  let patternId = config?.getFeaturePattern?.(feature, index);
  if (patternId !== void 0 && patternId !== "")
    return `url(#${idPrefix}${patternId})`;
  if (config?.fill !== void 0 && config.fill !== "")
    return config.fill;
  if (config?.getFeatureColor !== void 0)
    return config.getFeatureColor(feature, index);
  return DEFAULT_COLORS[index % DEFAULT_COLORS.length] ?? "var(--chart-1)";
}, featureKey = (feature) => feature.properties?.name ?? String(feature.id ?? ""), makeProjection = (bounds, o) => {
  let baseScale = o.scale ?? (bounds.width > 0 ? bounds.width / REFERENCE_WIDTH * BASE_SCALE : BASE_SCALE), baseTranslate = o.translate ?? [
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2 + TRANSLATE_Y_OFFSET
  ];
  return geoMercator().center(o.center).scale(baseScale * o.k).translate([o.k * baseTranslate[0] + o.tx, o.k * baseTranslate[1] + o.ty]);
}, graticuleFeature = (step) => ({
  geometry: (step ? geoGraticule().step(step) : geoGraticule())(),
  properties: { name: "graticule" },
  type: "Feature"
});

// effect-ui/chart-core/choropleth/focus.ts
import { geoCentroid, geoClipRectangle, geoPath } from "d3-geo";
var STROKE_HIT_WIDTH = 0.5, centroidOf = (datum) => geoCentroid(datum), westToEast = (left, right) => {
  let [leftLon, leftLat] = centroidOf(left), [rightLon, rightLat] = centroidOf(right);
  return leftLon - rightLon || rightLat - leftLat;
}, MIN_VISIBLE_PX = 2, overlaps = (ring, area, min) => Math.min(ring[2], area[2]) - Math.max(ring[0], area[0]) >= min && Math.min(ring[3], area[3]) - Math.max(ring[1], area[1]) >= min, boxContext = (boxes) => {
  let box = void 0;
  return {
    beginPath: () => {
      return;
    },
    arc: () => {
      return;
    },
    closePath: () => {
      return;
    },
    lineTo: (x, y) => {
      if (box === void 0)
        return;
      box[0] = Math.min(box[0], x), box[1] = Math.min(box[1], y), box[2] = Math.max(box[2], x), box[3] = Math.max(box[3], y);
    },
    moveTo: (x, y) => {
      box = [x, y, x, y], boxes.push(box);
    }
  };
}, projectOnce = (projection, datum) => {
  let boxes = [], path = typeof Path2D > "u" ? null : new Path2D, rings = boxContext(boxes);
  return geoPath(projection, {
    beginPath: () => {
      return;
    },
    arc: (x, y, r, start, end) => {
      path?.arc(x, y, r, start, end);
    },
    closePath: () => {
      path?.closePath();
    },
    lineTo: (x, y) => {
      path?.lineTo(x, y), rings.lineTo(x, y);
    },
    moveTo: (x, y) => {
      path?.moveTo(x, y), rings.moveTo(x, y);
    }
  })(datum), {
    path: boxes.length === 0 ? null : path,
    rings: boxes.filter((ring) => ring.every(Number.isFinite))
  };
}, boundsOf = (rings) => {
  let [x0, y0, x1, y1] = [1 / 0, 1 / 0, -1 / 0, -1 / 0];
  for (let ring of rings)
    x0 = Math.min(x0, ring[0]), y0 = Math.min(y0, ring[1]), x1 = Math.max(x1, ring[2]), y1 = Math.max(y1, ring[3]);
  return [x0, y0, x1, y1];
}, clippedBoxes = (projection, area, datum) => {
  let clip = geoClipRectangle(area[0], area[1], area[2], area[3]), boxes = [];
  return geoPath({ stream: (output) => projection.stream(clip(output)) }, boxContext(boxes))(datum), boxes.filter((ring) => ring.every(Number.isFinite));
}, createGeoGeometry = (holder) => {
  let cachedFor = void 0, cache = /* @__PURE__ */ new Map, of = (datum) => {
    let { projection } = holder;
    if (!projection)
      return;
    if (cachedFor !== projection)
      cache.clear(), cachedFor = projection;
    let found = cache.get(datum);
    if (found === void 0) {
      let { path, rings } = projectOnce(projection, datum);
      found = { bounds: boundsOf(rings), path, rings }, cache.set(datum, found);
    }
    return found;
  }, view = () => {
    let {
      chart,
      transform: { k, x, y }
    } = holder;
    if (!chart)
      return;
    return [
      (chart.x - x) / k,
      (chart.y - y) / k,
      (chart.x + chart.width - x) / k,
      (chart.y + chart.height - y) / k
    ];
  }, piecesFor = "", piecesProjection = void 0, pieceCache = /* @__PURE__ */ new Map, pieces = (datum) => {
    let geometry = of(datum), area = view(), {
      projection,
      transform: { k }
    } = holder;
    if (!geometry || !area || !projection)
      return [];
    let key = area.join(",");
    if (piecesFor !== key || piecesProjection !== projection)
      pieceCache.clear(), piecesFor = key, piecesProjection = projection;
    let found = pieceCache.get(datum);
    if (found === void 0) {
      let min = MIN_VISIBLE_PX / k;
      found = geometry.rings.some((ring) => overlaps(ring, area, min)) ? clippedBoxes(projection, area, datum).filter((piece) => piece[2] - piece[0] >= min && piece[3] - piece[1] >= min) : [], pieceCache.set(datum, found);
    }
    return found;
  };
  return { of, view, visible: (datum) => pieces(datum).length > 0, visibleCenter: (datum) => {
    let best = void 0, bestArea = -1;
    for (let [x0, y0, x1, y1] of pieces(datum)) {
      let size = (x1 - x0) * (y1 - y0);
      if (size > bestArea)
        bestArea = size, best = [(x0 + x1) / 2, (y0 + y1) / 2];
    }
    return best;
  }, warm: (data) => {
    for (let datum of data)
      of(datum);
  } };
}, createGeoContainmentFocus = (markId, holder, geometry) => {
  let probe = typeof document > "u" ? null : document.createElement("canvas").getContext("2d"), owned = /* @__PURE__ */ new WeakMap, own = (points) => {
    let found = owned.get(points);
    if (found === void 0)
      found = points.filter((point) => point.markId === markId), owned.set(points, found);
    return found;
  };
  return {
    group: (_points, context) => [context.point],
    navigation: (points) => own(points).filter((point) => geometry.visible(point.datum)).toSorted((left, right) => westToEast(left.datum, right.datum)),
    resolve: (points, position) => {
      let { projection, transform } = holder, x = (position.x - transform.x) / transform.k, y = (position.y - transform.y) / transform.k, lonLat = projection?.invert?.([x, y]);
      if (!projection || !lonLat || !Number.isFinite(lonLat[0]) || !Number.isFinite(lonLat[1]))
        return [];
      let rendered = () => holder.renderedPoints, hits = (point) => {
        let feature = geometry.of(point.datum);
        if (feature === void 0)
          return !1;
        let [x0, y0, x1, y1] = feature.bounds;
        if (x < x0 || x > x1 || y < y0 || y > y1)
          return !1;
        let { path } = feature;
        if (path === null || probe === null)
          return !1;
        return probe.lineWidth = STROKE_HIT_WIDTH, probe.isPointInPath(path, x, y) || probe.isPointInStroke(path, x, y);
      }, hit = own(rendered() ?? points).findLast(hits);
      return hit === void 0 ? [] : [hit];
    }
  };
};

// effect-ui/chart-core/choropleth/context.ts
var choroplethContext = function(props, state, actions, container) {
  let margin = { top: 0, right: 0, bottom: 0, left: 0, ...props.margin }, bounds = {
    x: margin.left,
    y: margin.top,
    width: state.width - margin.left - margin.right,
    height: state.height - margin.top - margin.bottom
  }, projection = makeProjection(bounds, {
    center: props.center ?? [0, 20],
    scale: props.scale,
    translate: props.translate,
    k: state.scale,
    tx: state.translateX,
    ty: state.translateY
  }), path = geoPath2(projection), raw = (geo) => path(geo), paths, feature = state.hoveredIndex === null ? void 0 : props.data.features.at(state.hoveredIndex), point = feature === void 0 ? void 0 : projection([...centroidOf(feature)]), baseProjection = makeProjection(bounds, {
    center: props.center ?? [0, 20],
    scale: props.scale,
    translate: props.translate,
    k: 1,
    tx: 0,
    ty: 0
  }), base = feature === void 0 ? null : baseProjection([...centroidOf(feature)]), tooltipData = feature === void 0 || point === null || point === void 0 ? null : {
    feature,
    featureIndex: state.hoveredIndex ?? 0,
    x: Math.max(bounds.x + 60, Math.min(bounds.x + bounds.width - 60, base?.[0] ?? point[0])),
    y: Math.max(bounds.y + 60, Math.min(bounds.y + bounds.height - 60, base?.[1] ?? point[1]))
  }, setTooltipData = (next) => {
    let value = typeof next === "function" ? next(tooltipData) : next;
    return actions.hover(value?.featureIndex ?? null);
  };
  return {
    features: props.data.features,
    featureCollection: props.data,
    get featurePaths() {
      return paths ??= props.data.features.map(raw);
    },
    pathGenerator: (feature) => raw(feature) ?? void 0,
    rawPathGenerator: raw,
    projectPoint: (coords) => {
      let point = projection(coords);
      return point && point.every(Number.isFinite) ? point : null;
    },
    unprojectPoint: (point) => {
      let coords = projection.invert?.(point);
      return coords && coords.every(Number.isFinite) ? coords : null;
    },
    width: state.width,
    height: state.height,
    innerWidth: Math.max(0, bounds.width),
    innerHeight: Math.max(0, bounds.height),
    margin,
    containerRef: { current: container },
    isLoaded: state.entered,
    animationDuration: props.animationDuration ?? 800,
    ...props.enterTransition === void 0 ? {} : { enterTransition: props.enterTransition },
    revealEpoch: state.epoch,
    hoveredFeatureIndex: state.hoveredIndex,
    setHoveredFeatureIndex: actions.hover,
    tooltipData,
    setTooltipData
  };
};

// effect-ui/charts/choropleth-engine-entry.ts
import { createChartRuntime as createChartRuntime2 } from "@tanstack/charts/runtime";

// effect-ui/chart-core/choropleth/host.ts
import { mountChartRenderer as mountChartRenderer2 } from "@tanstack/charts/renderer";
import { motion as motion2 } from "@tanstack/charts/motion";

// effect-ui/chart-core/choropleth/highlight.ts
var nodeIndex = (scene, prefix) => {
  let index = /* @__PURE__ */ new Map, walk = (nodes) => {
    for (let node of nodes) {
      let children = node.kind === "group" ? node.children : void 0;
      if (children)
        walk(children);
      if (!children && node.key.startsWith(prefix) && node.path !== void 0)
        index.set(node.key, node);
    }
  };
  return walk(scene.nodes), index;
};

class FeatureHighlight {
  el = null;
  key = null;
  markId;
  constructor(markId) {
    this.markId = markId;
  }
  get root() {
    return this.built().root;
  }
  built() {
    if (this.el)
      return this.el;
    let root = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    root.setAttribute("aria-hidden", "true"), root.setAttribute("class", "bkm-choro-hl");
    let layer = document.createElementNS("http://www.w3.org/2000/svg", "g");
    layer.setAttribute("class", "bkm-choro-hl-layer");
    let path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    return layer.append(path), root.append(layer), root.classList.add("hidden"), this.el = { path, root }, this.el;
  }
  show(scene, key) {
    this.key = key, this.write(scene);
  }
  hide() {
    if (this.key = null, this.el)
      this.el.root.classList.add("hidden");
  }
  refresh(scene) {
    if (this.key !== null)
      this.write(scene);
  }
  write(scene) {
    let node = this.key === null ? void 0 : nodeIndex(scene, `${this.markId}:`).get(this.key), { path, root } = this.built();
    if (!node?.path) {
      root.classList.add("hidden");
      return;
    }
    path.setAttribute("d", node.path);
    let style = node.style ?? {};
    path.style.setProperty("--bkm-choro-highlight-fill", String(style.fill ?? "none")), path.style.setProperty("--bkm-choro-highlight-stroke", String(style.stroke ?? "none")), path.style.setProperty("--bkm-choro-highlight-stroke-width", String(style.strokeWidth ?? 1)), path.setAttribute("class", "[fill:var(--bkm-choro-highlight-fill)] [stroke:var(--bkm-choro-highlight-stroke)] [stroke-width:var(--bkm-choro-highlight-stroke-width)] [stroke-linejoin:round]"), root.classList.remove("hidden");
  }
}

// effect-ui/chart-core/choropleth/feature-entrance.ts
import { animateSingleValue, motionValue } from "motion-dom-effect-ui-charts";

// effect-ui/chart-core/kit/motion/transition-options.ts
import { Predicate } from "effect";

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

// effect-ui/chart-core/choropleth/feature-entrance.ts
function createFeatureEntrance(onStatic) {
  let root, controls, release, progress, complete = !0, paint = () => {
    for (let group of root?.querySelectorAll(".bkm-choro-graticule") ?? [])
      group.classList.add("[animation:none]");
    for (let group of root?.querySelectorAll(".bkm-choro-features") ?? [])
      if (group.classList.add("[animation:none]"), complete)
        group.style.removeProperty("opacity");
      else
        group.style.opacity = String((progress?.get() ?? 0) * 0.85);
  }, stop = () => {
    controls?.stop(), release?.(), progress?.destroy(), controls = void 0, release = void 0, progress = void 0;
  };
  return {
    sync(element) {
      root = element, paint();
    },
    start(props) {
      stop(), complete = !1, onStatic(!1), progress = motionValue(0), release = progress.on("change", (value) => {
        if (value >= 1 && !complete)
          complete = !0, onStatic(!0);
        paint();
      }), controls = animateSingleValue(progress, 1, mountProgressOptions(props.enterTransition)), paint();
    },
    finish() {
      complete = !0, onStatic(!0), stop(), paint();
    },
    clear() {
      stop(), root = void 0;
    }
  };
}

// effect-ui/chart-core/choropleth/definition.ts
import { defineChart } from "@tanstack/charts/scene";
import { geoShape } from "@tanstack/charts/geo";

// effect-ui/chart-core/sankey/private/native-tooltip.ts
import { orderChartTooltipPoints, resolveChartTooltipAnchor } from "@tanstack/charts/tooltip/model";

// effect-ui/chart-core/cartesian/tooltip-box-resource.ts
import { attachSpring, cancelFrame, frame, motionValue as motionValue2 } from "motion-dom-effect-ui-charts";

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
  let reducedMotion = capabilities.reducedMotion ?? "never", size = { width: 180, height: 80 }, measured = !1, disposed = !1, pendingFlipReconciliation = !0, observesSize = typeof ResizeObserver < "u", props = first, target = tooltipBoxTarget(props, size), flip = target.flipped, left = motionValue2(target.left), top = motionValue2(target.top), spring = props.springConfig ?? { stiffness: 100, damping: 20 }, releaseLeft = attachSpring(left, target.left, spring), releaseTop = attachSpring(top, target.top, spring), staticPosition = { left: props.x, top: props.y }, position = () => {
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

// effect-ui/chart-core/sankey/private/native-tooltip.ts
var nativeTooltip = function(id, pointerAnchor = !0, bodyKey, requestedAnchor) {
  return {
    id: "bklit-native-tooltip",
    __chartExtensionType: "tooltip",
    __chartTooltipHost: "dom",
    create(context) {
      let found = context.container.ownerDocument.querySelector(`#${CSS.escape(id)}`);
      if (!(found instanceof HTMLElement))
        throw TypeError("Native tooltip requires its committed native body");
      let element = found, body = element.querySelector(".ts-chart-tooltip__body");
      if (body === null)
        throw TypeError("Native tooltip requires its view-owned body");
      let resource = createTooltipBoxResource(element), options = {}, pointer = null, pending, document2 = element.ownerDocument, trackPointer = (event) => {
        pointer = { x: Math.trunc(event.clientX), y: Math.trunc(event.clientY) };
      };
      if (pointerAnchor)
        document2.addEventListener("pointermove", trackPointer, !0);
      element.classList.add(...nativeTooltipClasses.split(" ")), element.setAttribute("role", "status"), element.setAttribute("aria-live", "polite"), element.hidden = !0;
      let paintCommitted = () => {
        let next = pending;
        if (next === void 0)
          return;
        let expected = bodyKey?.(next.point);
        if (expected !== void 0 && body.dataset.bkmTooltipBodyKey !== expected) {
          if (element.hasAttribute("hidden"))
            element.classList.add("[visibility:hidden]");
          return;
        }
        let points = orderChartTooltipPoints(next.points, next.scene, options.sort), anchor = requestedAnchor?.() ?? resolveChartTooltipAnchor(next.point, points, next.scene, next.pointer, options, next.focus);
        if (pointerAnchor && pointer !== null && next.pointer !== null && next.pointer !== void 0)
          anchor = next.surface.clientToScene?.(next.scene, pointer.x, pointer.y) ?? anchor;
        element.className = options.className !== void 0 && options.className !== "" ? `ts-chart-tooltip ${nativeTooltipClasses} ${options.className}` : `ts-chart-tooltip ${nativeTooltipClasses}`, element.classList.add("[visibility:hidden]"), element.dataset.sticky = String(next.pinned), resource.show(tooltipGeometry(options, next, anchor)), element.classList.remove("[visibility:hidden]");
      }, observer = new MutationObserver(paintCommitted);
      return observer.observe(body, {
        childList: !0,
        subtree: !0,
        attributes: !0,
        attributeFilter: ["data-bkm-tooltip-body-key"]
      }), {
        update(next) {
          options = next;
        },
        paint(next) {
          pending = next, paintCommitted();
        },
        hide() {
          pending = void 0, resource.hide();
        },
        contains: (target) => target instanceof Node && element.contains(target),
        destroy() {
          pending = void 0, observer.disconnect(), document2.removeEventListener("pointermove", trackPointer, !0), resource.destroy();
        }
      };
    }
  };
}, tooltipGeometry = function(options, next, anchor) {
  let { motion } = options;
  return {
    x: anchor.x,
    y: anchor.y,
    containerWidth: next.scene.width,
    containerHeight: next.scene.height,
    offset: options.offset ?? 16,
    animate: motion !== !1 && !(motion?.type === "tween" && motion.duration === 0),
    springConfig: motion !== !1 && motion !== void 0 && motion.type === "spring" ? { stiffness: motion.stiffness ?? 100, damping: motion.damping ?? 20 } : { stiffness: 100, damping: 20 }
  };
}, nativeTooltipClasses = "absolute z-[50] max-w-none p-0 border-none rounded-none bg-transparent text-inherit shadow-none [font:inherit] pointer-events-none [overflow-wrap:anywhere] select-none data-[sticky=true]:pointer-events-auto data-[sticky=true]:select-text";

// effect-ui/chart-core/choropleth/private/native-tooltip.ts
var nativeTooltip2 = (id) => nativeTooltip(id, !1, (point) => `feature:${point.datumIndex}`);

// effect-ui/chart-core/choropleth/tooltip.ts
var TOOLTIP_CLAMP = 60, clamp = (value, min, size) => Math.max(min + TOOLTIP_CLAMP, Math.min(min + size - TOOLTIP_CLAMP, value)), baseTooltipPoint = (holder, feature) => {
  let { chart, projection } = holder, [lon, lat] = centroidOf(feature), base = projection?.([lon, lat]);
  if (!chart || !base || !Number.isFinite(base[0]) || !Number.isFinite(base[1]))
    return;
  return { x: clamp(base[0], chart.x, chart.width), y: clamp(base[1], chart.y, chart.height) };
}, tooltipAnchor = (holder, geometry) => (points, context) => {
  let first = points.at(0);
  if (first === void 0)
    return;
  let { k, x: tx, y: ty } = holder.transform, zoomed = (point) => ({
    x: point.x * k + tx,
    y: point.y * k + ty
  }), base = baseTooltipPoint(holder, first.datum), anchor = base ? zoomed(base) : { x: first.x * k + tx, y: first.y * k + ty };
  if (context.focus.source !== "keyboard")
    return anchor;
  let { plot } = context;
  if (anchor.x >= plot.x && anchor.x <= plot.x + plot.width && anchor.y >= plot.y && anchor.y <= plot.y + plot.height)
    return anchor;
  let piece = geometry.visibleCenter(first.datum);
  return piece ? zoomed({ x: piece[0], y: piece[1] }) : anchor;
};

// effect-ui/chart-core/choropleth/definition.ts
var TOOLTIP_MOTION = {
  type: "spring",
  stiffness: 100,
  damping: 20,
  mass: 1,
  restSpeed: 2,
  restDelta: 0.5
}, TOOLTIP_OFFSET = 16, createDefinition = (input) => {
  let {
    data,
    margin,
    center,
    scale,
    translate,
    holder,
    geometry,
    patternPrefix,
    featureConfig,
    graticuleConfig,
    tooltipConfig
  } = input, projectionOptions = { center, k: 1, scale, translate, tx: 0, ty: 0 }, projection = (context) => {
    let { x, y, width, height } = context.chart, key = [x, y, width, height, center.join(), scale, translate?.join()].join("|");
    if (holder.projection !== void 0 && holder.projectionKey === key)
      return holder.projection;
    return holder.projection = makeProjection(context.chart, projectionOptions), holder.projectionKey = key, holder.chart = context.chart, geometry.warm(data.features), holder.projection;
  }, stroke = featureConfig?.stroke ?? "var(--bkm-background)", features = geoShape(data.features, {
    className: "bkm-choro-features",
    fill: (feature, context) => resolveFill(feature, context.index, featureConfig, patternPrefix),
    id: FEATURES_ID,
    key: featureKey,
    motion: !1,
    projection,
    stroke,
    strokeWidth: featureConfig?.strokeWidth ?? 0.5
  }), graticule = graticuleConfig ? [
    geoShape([graticuleFeature(graticuleConfig.step)], {
      className: "bkm-choro-graticule",
      fill: "none",
      id: GRATICULE_ID,
      key: () => GRATICULE_ID,
      motion: !1,
      projection,
      stroke: graticuleConfig.stroke ?? "rgba(255,255,255,0.1)",
      strokeWidth: graticuleConfig.strokeWidth ?? 0.5
    })
  ] : [];
  return defineChart({
    focus: createGeoContainmentFocus(FEATURES_ID, holder, geometry),
    focusRing: !1,
    guides: !1,
    margin,
    marks: [features, ...graticule],
    maxFocusDistance: 0,
    scales: { x: null, y: null },
    tooltip: tooltipConfig ? {
      anchor: tooltipAnchor(holder, geometry),
      className: "bkm-choro-tooltip",
      motion: TOOLTIP_MOTION,
      offset: TOOLTIP_OFFSET,
      placement: ["right", "left"],
      sticky: !1,
      use: nativeTooltip2(input.tooltipId)
    } : !1
  });
};

// effect-ui/chart-core/choropleth/zoom.ts
var writeVar = (host, name, value) => host.style.setProperty(name, value), identityMatrix = () => ({
  scaleX: 1,
  scaleY: 1,
  skewX: 0,
  skewY: 0,
  translateX: 0,
  translateY: 0
}), toMatrix = (t) => ({
  scaleX: t.k,
  scaleY: t.k,
  skewX: 0,
  skewY: 0,
  translateX: t.x,
  translateY: t.y
}), fromMatrix = (m) => ({
  k: m.scaleX,
  x: m.translateX,
  y: m.translateY
}), invertPoint = (t, p) => ({
  x: (p.x - t.x) / t.k,
  y: (p.y - t.y) / t.k
});
var swallow = (event) => {
  event.preventDefault(), event.stopImmediatePropagation();
}, applyTransform = (host, holder, t) => {
  holder.transform = { k: t.k, x: t.x, y: t.y }, writeVar(host, "--bkm-zk", String(t.k)), writeVar(host, "--bkm-zx", `${t.x}px`), writeVar(host, "--bkm-zy", `${t.y}px`);
}, mountGeoZoom = ({
  enabled,
  min,
  max,
  initial,
  host,
  holder,
  onWheelZoom,
  observe
}) => {
  if (!enabled)
    throw TypeError("Disabled zoom must not mount");
  if (host.ownerDocument.defaultView === null)
    throw TypeError("Zoom requires window");
  let isDragging = !1, clickTimer, clickView = null, dragAnchorPending = !1, current = fromMatrix(initial), releaseDrag = null, commit = (t, afterApply) => {
    current = t, applyTransform(host, holder, t), afterApply?.(), observe(toMatrix(t), isDragging);
  }, clampK = (k) => Math.max(min, Math.min(max, k)), scaleAbout = (t, k, p) => {
    let anchor = invertPoint(t, p);
    return { k, x: p.x - anchor.x * k, y: p.y - anchor.y * k };
  }, local = (clientX, clientY) => {
    let box = host.getBoundingClientRect();
    return { x: clientX - box.left - host.clientLeft, y: clientY - box.top - host.clientTop };
  }, centre = () => ({ x: host.clientWidth / 2, y: host.clientHeight / 2 }), isControl = (target) => target instanceof Element && target.closest("button, a, input, select, textarea") !== null, onWheel = (event) => {
    if (isControl(event.target))
      return;
    event.preventDefault();
    let k = current.k * (event.deltaY > 0 ? 0.95 : 1.05);
    if (k < min || k > max)
      return;
    commit(scaleAbout(current, k, local(event.clientX, event.clientY)), () => {
      onWheelZoom?.(event.clientX, event.clientY);
    });
  }, onMouseDown = (event) => {
    let view = event.view;
    if (view === null || event.ctrlKey || isControl(event.target))
      return;
    event.stopImmediatePropagation(), releaseDrag?.();
    let anchor = invertPoint(current, local(event.clientX, event.clientY)), moved = !1, onMove = (move) => {
      if (swallow(move), moved ||= move.clientX !== event.clientX || move.clientY !== event.clientY, dragAnchorPending) {
        dragAnchorPending = !1, anchor = invertPoint(current, local(move.clientX, move.clientY));
        return;
      }
      let p = local(move.clientX, move.clientY);
      commit({ k: current.k, x: p.x - anchor.x * current.k, y: p.y - anchor.y * current.k });
    }, onUp = (up) => {
      if (release(), swallow(up), moved)
        view.addEventListener("click", swallow, { capture: !0 }), clickView = view, clickTimer = view.setTimeout(() => {
          view.removeEventListener("click", swallow, { capture: !0 }), clickTimer = void 0, clickView = null;
        }, 0);
      isDragging = !1, observe(toMatrix(current), !1);
    }, release = () => {
      view.removeEventListener("mousemove", onMove, { capture: !0 }), view.removeEventListener("mouseup", onUp, { capture: !0 }), view.removeEventListener("dragstart", swallow, { capture: !0 }), view.removeEventListener("selectstart", swallow, { capture: !0 }), releaseDrag = null;
    };
    releaseDrag = release, view.addEventListener("mousemove", onMove, { capture: !0 }), view.addEventListener("mouseup", onUp, { capture: !0 }), view.addEventListener("dragstart", swallow, { capture: !0 }), view.addEventListener("selectstart", swallow, { capture: !0 }), isDragging = !0, observe(toMatrix(current), !0), dragAnchorPending = !0;
  };
  host.addEventListener("wheel", onWheel, { passive: !1 }), host.addEventListener("mousedown", onMouseDown);
  let control = {
    scaleBy: (factor, point = centre()) => {
      commit(scaleAbout(current, clampK(current.k * factor), point));
    },
    set: (t) => {
      commit(t);
    },
    translateBy: (dx, dy) => {
      commit({ k: current.k, x: current.x + current.k * dx, y: current.y + current.k * dy });
    },
    translateTo: ({ x, y }) => {
      let c = centre();
      commit({ k: current.k, x: c.x - x * current.k, y: c.y - y * current.k });
    }
  };
  control.set(fromMatrix(initial));
  let panLast = null, pinchStart = 0, pinchMoves = 0, pinchFactor = 1.1, touchPoint = (touch) => {
    if (touch === null)
      throw TypeError("Pinch requires two touches");
    let box = host.getBoundingClientRect();
    return { x: touch.clientX - box.left, y: touch.clientY - box.top };
  }, spread = (touches) => {
    let a = touchPoint(touches.item(0)), b = touchPoint(touches.item(1));
    return {
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    };
  }, pinchMid = { x: 0, y: 0 }, pinchStep = (steps) => {
    for (let i = 0;i < steps; i += 1) {
      let k = current.k * pinchFactor;
      if (k < min || k > max)
        return;
      control.scaleBy(pinchFactor, pinchMid);
    }
  }, pinchTo = (touches, steps) => {
    let { distance, mid } = spread(touches);
    pinchFactor = distance < pinchStart ? 0.9 : 1.1, pinchMid = mid, pinchStep(steps);
  }, onTouchStart = (event) => {
    if (isControl(event.target))
      return;
    if (event.touches.length === 1) {
      isDragging = !0, observe(toMatrix(current), !0), dragAnchorPending = !0, panLast = touchPoint(event.touches.item(0));
      return;
    }
    if (event.touches.length === 2)
      panLast = null, dragAnchorPending = !1, isDragging = !1, observe(toMatrix(current), !1), pinchStart = spread(event.touches).distance, pinchMoves = 0, pinchTo(event.touches, 1);
  }, onTouchMove = (event) => {
    if (event.cancelable)
      event.preventDefault();
    if (event.touches.length === 2) {
      pinchMoves += 1, pinchTo(event.touches, pinchMoves === 2 ? 2 : 1);
      return;
    }
    if (event.touches.length === 1 && panLast !== null) {
      let point = touchPoint(event.touches.item(0));
      if (dragAnchorPending)
        dragAnchorPending = !1;
      else
        control.translateBy((point.x - panLast.x) / current.k, (point.y - panLast.y) / current.k);
      panLast = point;
    }
  }, onTouchEnd = (event) => {
    if (event.touches.length < 2 && pinchStart > 0)
      pinchStart = 0, pinchStep(1);
    panLast = null, dragAnchorPending = !1, isDragging = !1, observe(toMatrix(current), !1);
  };
  host.addEventListener("touchstart", onTouchStart, { passive: !0 }), host.addEventListener("touchmove", onTouchMove, { passive: !1 }), host.addEventListener("touchend", onTouchEnd), host.addEventListener("touchcancel", onTouchEnd);
  let destroy = () => {
    if (host.removeEventListener("wheel", onWheel), host.removeEventListener("mousedown", onMouseDown), releaseDrag?.(), clickTimer !== void 0)
      clickView?.clearTimeout(clickTimer);
    clickView?.removeEventListener("click", swallow, { capture: !0 }), host.removeEventListener("touchstart", onTouchStart), host.removeEventListener("touchmove", onTouchMove), host.removeEventListener("touchend", onTouchEnd), host.removeEventListener("touchcancel", onTouchEnd);
  };
  return { instance: {
    get transformMatrix() {
      return toMatrix(current);
    },
    initialTransformMatrix: initial,
    get isDragging() {
      return isDragging;
    },
    scale: ({ scaleX, point }) => control.scaleBy(scaleX, point),
    translate: ({ translateX, translateY }) => control.translateBy(translateX / current.k, translateY / current.k),
    translateTo: control.translateTo,
    setTransformMatrix: (matrix) => control.set(fromMatrix(matrix)),
    reset: () => control.set(fromMatrix(initial)),
    center: () => control.set(fromMatrix(identityMatrix())),
    clear: () => control.set(fromMatrix(identityMatrix())),
    applyToPoint: ({ x, y }) => ({ x: x * current.k + current.x, y: y * current.k + current.y }),
    applyInverseToPoint: (point) => invertPoint(current, point),
    toString: () => `matrix(${current.k}, 0, 0, ${current.k}, ${current.x}, ${current.y})`
  }, destroy, set: control.set };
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

// effect-ui/chart-core/sankey/paint-feed.ts
var createPaintFeed = () => ({ gradients: [], linkKeys: /* @__PURE__ */ new Map });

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

// effect-ui/chart-core/sankey/font-measurement.ts
function sankeyFontMeasurement(element, limit = 2048) {
  let document2 = element.ownerDocument, context = document2.createElement("canvas").getContext("2d"), dependencies = /* @__PURE__ */ new Map, unknown = !0, overflow = !1;
  return {
    measure: (text, size, weight, family, fallbackRatio) => {
      if (context === null)
        return unknown = !0, text.length * size * fallbackRatio;
      context.font = `${weight} ${size}px ${family}`;
      let { width } = context.measureText(text), key = JSON.stringify([text, size, weight, family, fallbackRatio]);
      if (!Number.isFinite(width))
        overflow = !0, unknown = !0;
      if (dependencies.size < limit || dependencies.has(key))
        dependencies.set(key, { text, size, weight, family, font: context.font, width });
      else
        overflow = !0, unknown = !0;
      return width;
    },
    beginFontMetrics: () => {
      dependencies = /* @__PURE__ */ new Map, unknown = !0, overflow = !1;
    },
    commitFontMetrics: () => {
      unknown = context === null || overflow;
    },
    fontMetricsChanged: () => {
      if (context === null || unknown)
        return !0;
      let family = document2.defaultView?.getComputedStyle(document2.body).fontFamily ?? "";
      for (let previous of dependencies.values())
        if (context.font = `${previous.weight} ${previous.size}px ${family}`, family !== previous.family || context.font !== previous.font || context.measureText(previous.text).width !== previous.width)
          return !0;
      return !1;
    }
  };
}

// effect-ui/chart-core/sankey/build.ts
import { defineChart as defineChart2 } from "@tanstack/charts/scene";

// effect-ui/chart-core/sankey/callback-graph.ts
function callbackGraph(rows, links, origin) {
  let nodes = rows.map((row) => ({
    ...row.data,
    index: row.key,
    value: row.value,
    depth: row.depth,
    height: row.height,
    layer: row.layer,
    x0: row.x0 - origin.x,
    x1: row.x1 - origin.x,
    y0: row.y0 - origin.y,
    y1: row.y1 - origin.y,
    sourceLinks: [],
    targetLinks: []
  })), nodeByIndex = new Map(nodes.map((node) => [node.index, node])), placed = links.map((row, index) => ({
    ...row.data,
    index: row.sourceIndex ?? index,
    source: nodeByIndex.get(row.sourceKey) ?? row.sourceKey,
    target: nodeByIndex.get(row.targetKey) ?? row.targetKey,
    y0: row.y1 - origin.y,
    y1: row.y2 - origin.y,
    width: row.width
  })), linkByIndex = new Map(placed.map((link) => [link.index, link]));
  for (let row of rows) {
    let node = nodeByIndex.get(row.key);
    if (node === void 0)
      continue;
    for (let link of row.outgoingLinks) {
      let placed = linkByIndex.get(link.sourceIndex);
      if (placed !== void 0)
        node.sourceLinks.push(placed);
    }
    for (let link of row.incomingLinks) {
      let placed = linkByIndex.get(link.sourceIndex);
      if (placed !== void 0)
        node.targetLinks.push(placed);
    }
  }
  return { nodes: nodeByIndex, links: linkByIndex };
}

// effect-ui/chart-core/sankey/marks.ts
import { link } from "@tanstack/charts/link";

// effect-ui/chart-core/sankey/private/text-width.ts
var fontContext = (fontSize, fontWeight, fontFamily) => {
  let canvasContext = typeof document > "u" ? null : document.createElement("canvas").getContext("2d");
  if (canvasContext)
    canvasContext.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  return canvasContext;
}, textWidth = (value, fontSize, fontWeight, fontFamily, fallbackRatio) => fontContext(fontSize, fontWeight, fontFamily)?.measureText(value).width ?? value.length * fontSize * fallbackRatio;

// effect-ui/chart-core/sankey/label-geometry.ts
var NAME_FONT_SIZE = 13, VALUE_FONT_SIZE = 11, LABEL_OFFSET = 12, VALUE_LABEL_GAP = 16, VALUE_LABEL_OPACITY = 0.6, BASELINE_RESIDUAL_EM = 0.0844, ROTATE_CW = 90, intFmt = /* @__PURE__ */ new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }), placeLabels = (nodes, chart, orientation, showValue, formatValue = (value) => `${intFmt.format(value)} sessions`) => nodes.map((node) => {
  let nodeW = Math.max(0, node.x1 - node.x0), centerY = node.y0 + (node.y1 - node.y0) / 2, isLeft = node.x0 - chart.x < chart.width / 2, edge = isLeft ? node.x0 - LABEL_OFFSET : node.x0 + nodeW + LABEL_OFFSET, base = { key: node.key, name: node.data.name, value: formatValue(node.value) };
  if (orientation === "vertical") {
    let half = VALUE_LABEL_GAP / 2, signedHalf = isLeft ? half : -half;
    return {
      ...base,
      anchor: "middle",
      nameX: edge + (showValue ? signedHalf : 0),
      nameY: centerY,
      rotate: isLeft ? -ROTATE_CW : ROTATE_CW,
      valueX: edge + (isLeft ? -half : half),
      valueY: centerY
    };
  }
  return {
    ...base,
    anchor: isLeft ? "end" : "start",
    nameX: edge,
    nameY: centerY,
    rotate: 0,
    valueX: edge,
    valueY: centerY + VALUE_LABEL_GAP
  };
}), baselineShift = (fontSize, rotate) => {
  let shift = fontSize * BASELINE_RESIDUAL_EM;
  if (rotate === -ROTATE_CW)
    return { dx: shift, dy: 0 };
  if (rotate === ROTATE_CW)
    return { dx: -shift, dy: 0 };
  return { dx: 0, dy: shift };
}, LINE_BOX = 1.2, SSR_WIDTH_RATIO = 0.55, leftEdge = (anchor, x, length) => {
  if (anchor === "end")
    return x - length;
  return anchor === "middle" ? x - length / 2 : x;
}, labelHitBoxes = (label, showValue, family, measureTextWidth = textWidth) => {
  let one = (content, fontSize, fontWeight, x, y) => {
    let length = measureTextWidth(content, fontSize, fontWeight, family, SSR_WIDTH_RATIO), thick = fontSize * LINE_BOX;
    if (label.rotate !== 0)
      return { x0: x - thick / 2, x1: x + thick / 2, y0: y - length / 2, y1: y + length / 2 };
    let left = leftEdge(label.anchor, x, length);
    return { x0: left, x1: left + length, y0: y - thick / 2, y1: y + thick / 2 };
  }, boxes = [one(label.name, NAME_FONT_SIZE, 500, label.nameX, label.nameY)];
  if (showValue)
    boxes.push(one(label.value, VALUE_FONT_SIZE, 400, label.valueX, label.valueY));
  return boxes;
};

// effect-ui/chart-core/sankey/marks.ts
import { rect } from "@tanstack/charts/rect";
import { text } from "@tanstack/charts/text";
import { sankeyDiagram } from "@tanstack/charts/network/sankey";

// effect-ui/chart-core/sankey/bump.ts
var bumpPath = (points) => {
  let d = "";
  for (let i = 0;i < points.length; i++) {
    let [x, y] = points[i] ?? [0, 0];
    if (i === 0) {
      d = `M${x},${y}`;
      continue;
    }
    let [px, py] = points[i - 1] ?? [0, 0], mid = (px + x) / 2;
    d += `C${mid},${py},${mid},${y},${x},${y}`;
  }
  return d;
}, BUMP_CURVE = { line: bumpPath, area: (top) => bumpPath(top) };

// effect-ui/chart-core/sankey/marks.ts
var SANKEY_LABEL_FILL = "var(--bkm-foreground)", flowGradientId = (index, occurrence) => `sankey-flow-${index}${occurrence === void 0 ? "" : `-role-${occurrence}`}`, mix = (color, percent) => `color-mix(in srgb, ${color} ${Math.round(percent * 100)}%, transparent)`;
var layoutColumns = (nodes, links, chart, config) => {
  let area = {
    width: chart.width - config.sideMargin.left - config.sideMargin.right,
    x: chart.x + config.sideMargin.left
  }, lastLayer = 0;
  for (let node of nodes)
    lastLayer = Math.max(lastLayer, node.layer);
  let step = lastLayer > 0 ? (area.width - config.nodeWidth) / lastLayer : 0, placed = nodes.map((node) => ({
    ...node,
    x0: area.x + node.layer * step,
    x1: area.x + node.layer * step + config.nodeWidth
  })), byKey = new Map(placed.map((node) => [node.key, node])), joined = links.map((row) => ({
    ...row,
    x1: byKey.get(row.sourceKey)?.x1 ?? row.x1,
    x2: byKey.get(row.targetKey)?.x0 ?? row.x2
  }));
  return { area, links: joined, nodes: placed };
}, createSankeyMark = (config, measureTextWidth) => sankeyDiagram({
  align: "center",
  id: "sankey",
  links: config.data.links,
  marks: (layout) => {
    let { chart: bounds, nodes: laidNodes, links: laidLinks } = layout, columns = layoutColumns(laidNodes.map((row) => ({ ...row, key: row.sourceIndexes[0] ?? 0 })), laidLinks.map((row) => ({
      ...row,
      sourceKey: row.sourceNode.sourceIndexes[0] ?? 0,
      targetKey: row.targetNode.sourceIndexes[0] ?? 0
    })), bounds, config);
    config.beginLayout?.();
    let callbacks = callbackGraph(columns.nodes, columns.links, {
      x: columns.area.x,
      y: bounds.y
    }), labelFamily, build = (config) => {
      let suffix = config.occurrence === void 0 ? "" : `-role-${config.occurrence}`;
      config.onLayout?.(callbacks, columns.links);
      let { area: chart, nodes: fullNodes, links: fullLinks } = columns, labels = config.role !== "link" && config.showLabels ? placeLabels(fullNodes, chart, config.labelOrientation, config.showValueLabels, config.formatValue) : [];
      if (labels.length > 0 && labelFamily === void 0)
        labelFamily = typeof document > "u" ? "sans-serif" : getComputedStyle(document.body).fontFamily;
      let hitBoxesOf = new Map(labels.map((label) => [
        label.key,
        labelHitBoxes(label, config.showValueLabels, labelFamily ?? "sans-serif", measureTextWidth)
      ])), nodeRows = fullNodes.map((row) => ({
        ...row,
        labelBoxes: hitBoxesOf.get(row.key) ?? [],
        radius: config.lineCap
      })), flow = link(fullLinks, {
        curve: BUMP_CURVE,
        id: `flow${suffix}`,
        lineCap: "butt",
        motion: !1,
        stroke: (row, { index }) => {
          let sourceColor = config.nodeColor(row.sourceKey, callbacks.nodes.get(row.sourceKey));
          return config.linkStroke(row, sourceColor, config.useGradient ? flowGradientId(index, config.occurrence) : null, callbacks.links.get(row.sourceIndex ?? index));
        },
        strokeOpacity: config.strokeOpacity,
        strokeWidth: (row) => Math.max(1, row.width),
        x1: "x1",
        x2: "x2",
        y1: "y1",
        y2: "y2"
      }), nodeMarks = nodeRows.map((row, nodeIndex) => rect([row], {
        fill: config.nodeColor(row.key, callbacks.nodes.get(row.key)),
        id: `sankey-node-${nodeIndex}${suffix}`,
        inset: 0,
        key: "key",
        motion: !1,
        radius: config.lineCap,
        x1: "x0",
        x2: "x1",
        y1: "y0",
        y2: "y1"
      }));
      if (config.role === "link")
        return [flow];
      let flows = config.role === "node" ? [] : [flow];
      if (!config.showLabels)
        return [...flows, ...nodeMarks];
      let nameOptions = {
        anchor: (row) => row.anchor,
        dx: (row) => baselineShift(NAME_FONT_SIZE, row.rotate).dx,
        dy: (row) => baselineShift(NAME_FONT_SIZE, row.rotate).dy,
        fill: SANKEY_LABEL_FILL,
        fontSize: NAME_FONT_SIZE,
        fontWeight: 500,
        id: `nlabel${suffix}`,
        key: "key",
        motion: !1,
        rotate: (row) => row.rotate,
        text: "name",
        x: "nameX",
        y: "nameY"
      }, nameMark = text(labels, nameOptions), nodeNames = labels.map((label, index) => text([label], {
        ...nameOptions,
        id: `${nameOptions.id}-node-${index}`
      }));
      if (!config.showValueLabels) {
        if (config.role === "node")
          return nodeMarks.flatMap((node, index) => {
            let name = nodeNames.at(index);
            return name === void 0 ? [node] : [node, name];
          });
        return [...flows, ...nodeMarks, nameMark];
      }
      let valueOptions = {
        anchor: (row) => row.anchor,
        dx: (row) => baselineShift(VALUE_FONT_SIZE, row.rotate).dx,
        dy: (row) => baselineShift(VALUE_FONT_SIZE, row.rotate).dy,
        fill: mix(SANKEY_LABEL_FILL, VALUE_LABEL_OPACITY),
        fontSize: VALUE_FONT_SIZE,
        id: `vlabel${suffix}`,
        key: "key",
        motion: !1,
        rotate: (row) => row.rotate,
        text: "value",
        x: "valueX",
        y: "valueY"
      }, valueMark = text(labels, valueOptions), nodeValues = labels.map((label, index) => text([label], {
        ...valueOptions,
        id: `${valueOptions.id}-node-${index}`
      }));
      if (config.role === "node")
        return nodeMarks.flatMap((node, index) => {
          let name = nodeNames.at(index), value = nodeValues.at(index);
          return [
            node,
            ...name === void 0 ? [] : [name],
            ...value === void 0 ? [] : [value]
          ];
        });
      return [...flows, ...nodeMarks, nameMark, valueMark];
    }, [first, ...rest] = config.roles === void 0 ? build(config) : config.roles.flatMap(build);
    if (first !== void 0)
      return [first, ...rest];
    return [text([], { id: "empty", text: () => "", x: () => 0, y: () => 0 })];
  },
  nodeKey: (_node, { index }) => index,
  nodePadding: config.nodePadding,
  nodeWidth: 1,
  nodes: config.data.nodes,
  source: (row) => row.source,
  target: (row) => row.target,
  value: (row) => row.value
});

// effect-ui/chart-core/sankey/focus.ts
import { Predicate as Predicate2 } from "effect";
var sankeyTooltipKey = function({
  markId,
  datum,
  datumIndex
}) {
  if (!isRecord(datum))
    return "none";
  if (markId.startsWith(SANKEY_NODE_POINT_MARK_ID) && Predicate2.isNumber(datum.key))
    return `node:${datum.key}`;
  if (markId.startsWith(SANKEY_LINK_POINT_MARK_ID))
    return `link:${Predicate2.isNumber(datum.sourceIndex) ? datum.sourceIndex : datumIndex}`;
  return "none";
}, SANKEY_NODE_POINT_MARK_ID = "sankey:sankey-node-", SANKEY_LINK_POINT_MARK_ID = "sankey:flow", num = (value) => typeof value === "number" ? value : Number.NaN, readNode = (datum) => {
  if (!isRecord(datum))
    return null;
  return {
    labelBoxes: Array.isArray(datum.labelBoxes) ? datum.labelBoxes.map(readNode).filter((box) => box !== null) : [],
    radius: Number.isFinite(num(datum.radius)) ? num(datum.radius) : 0,
    x0: num(datum.x0),
    x1: num(datum.x1),
    y0: num(datum.y0),
    y1: num(datum.y1)
  };
}, readFlow = (datum) => {
  if (!isRecord(datum))
    return null;
  return {
    width: num(datum.width),
    x1: num(datum.x1),
    x2: num(datum.x2),
    y1: num(datum.y1),
    y2: num(datum.y2)
  };
}, CURVE_SEGMENTS = 48, centreAt = (flow, t) => ({
  x: flow.x1 + (flow.x2 - flow.x1) * (1.5 * t * (1 - t) + t ** 3),
  y: flow.y1 + (flow.y2 - flow.y1) * (3 * t * t - 2 * t ** 3)
}), distanceToCentre = (flow, px, py) => {
  let best = Number.POSITIVE_INFINITY, prev = centreAt(flow, 0);
  for (let step = 1;step <= CURVE_SEGMENTS; step += 1) {
    let next = centreAt(flow, step / CURVE_SEGMENTS), sx = next.x - prev.x, sy = next.y - prev.y, len2 = sx * sx + sy * sy, u = len2 === 0 ? 0 : ((px - prev.x) * sx + (py - prev.y) * sy) / len2;
    if (!(step === 1 && u < 0 || step === CURVE_SEGMENTS && u > 1)) {
      let k = Math.min(1, Math.max(0, u));
      best = Math.min(best, Math.hypot(px - (prev.x + sx * k), py - (prev.y + sy * k)));
    }
    prev = next;
  }
  return best;
}, inBox = (box, x, y) => x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1, inRoundedRect = (box, x, y) => {
  if (x < box.x0 || x >= box.x1 || y < box.y0 || y > box.y1)
    return !1;
  let r = Math.min(box.radius, (box.x1 - box.x0) / 2, (box.y1 - box.y0) / 2), dx = Math.max(box.x0 + r - x, x - (box.x1 - r), 0), dy = Math.max(box.y0 + r - y, y - (box.y1 - r), 0);
  return dx * dx + dy * dy <= r * r;
}, hitNode = (box, x, y) => box !== null && (inRoundedRect(box, x, y) || box.labelBoxes.some((label) => inBox(label, x, y))), hitFlow = (flow, x, y) => {
  if (flow === null || x < Math.min(flow.x1, flow.x2) || x > Math.max(flow.x1, flow.x2))
    return !1;
  return distanceToCentre(flow, x, y) <= Math.max(1, flow.width) / 2;
}, midY = (box) => (box.y0 + box.y1) / 2, nodeOrder = (left, right) => {
  if (left === null || right === null)
    return 0;
  return left.x0 - right.x0 || midY(left) - midY(right);
}, flowOrder = (left, right) => {
  if (left === null || right === null)
    return 0;
  return left.x1 - right.x1 || left.y1 - right.y1 || left.y2 - right.y2;
}, createSankeyFocus = (presented) => {
  let nodesOf = (points) => points.filter((point) => point.markId.startsWith(SANKEY_NODE_POINT_MARK_ID)), linksOf = (points) => points.filter((point) => point.markId.startsWith(SANKEY_LINK_POINT_MARK_ID)), semantic = (points) => {
    let owned = /* @__PURE__ */ new Map;
    for (let point of points) {
      let key = isRecord(point.datum) ? point.datum.key : point.key;
      owned.set(String(key), point);
    }
    return [...owned.values()];
  };
  return {
    group: (_points, context) => [context.point],
    navigation: (points) => [
      ...semantic(nodesOf(points)).toSorted((left, right) => nodeOrder(readNode(left.datum), readNode(right.datum))),
      ...semantic(linksOf(points)).toSorted((left, right) => flowOrder(readFlow(left.datum), readFlow(right.datum)))
    ],
    resolve: (points, { x, y }) => {
      for (let point of points.toReversed()) {
        let hit = presented?.(point.markId, point.datumIndex, x, y);
        if (hit === !0)
          return [point];
        if (hit === !1)
          continue;
        if (point.markId.startsWith(SANKEY_NODE_POINT_MARK_ID) && hitNode(readNode(point.datum), x, y))
          return [point];
        if (point.markId.startsWith(SANKEY_LINK_POINT_MARK_ID) && hitFlow(readFlow(point.datum), x, y))
          return [point];
      }
      return [];
    }
  };
};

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

// effect-ui/chart-core/sankey/entrance.ts
var SANKEY_ENTRANCE_ORIGINS = {
  "bkm-sankey-label-in": "frame",
  "bkm-sankey-node-grow": "motion",
  "bkm-sankey-label-in-left": "motion",
  "bkm-sankey-label-in-right": "motion"
}, MOTION_REST = { restDelta: 0.5, restSpeed: 2 }, toNativeTransition = (transition, durationMs) => {
  let native = toMotionTransition({ duration: durationMs / 1000, ...transition });
  return native.type === "spring" ? { ...native, ...MOTION_REST } : native;
};

// effect-ui/chart-core/sankey/carriers.ts
var SankeyNode = (props = {}) => ({ role: "node", props }), SankeyLink = (props = {}) => ({ role: "link", props });

// effect-ui/chart-core/sankey/build.ts
var sanitizeSankeyData = function(data) {
  let valid = (value) => Number.isFinite(value) && value >= 0;
  if (!data.links.some((link) => valid(link.value) && link.value > 0))
    return { nodes: [], links: [] };
  return data.links.every((link) => valid(link.value)) ? data : {
    nodes: data.nodes,
    links: data.links.map((link) => valid(link.value) ? link : { ...link, value: 0 })
  };
}, sankeyDefinition = function(props, id, reverse, now, plan = sankeyPlan(props), feed = createPaintFeed(), tooltipExtension, measureTextWidth) {
  let { data, tooltip, margin } = plan, nodeWidth = props.nodeWidth ?? 16, duration = props.animationDuration ?? 1100, roles = plan.paintChildren.flatMap((child, occurrence) => {
    if (child.role !== "node" && child.role !== "link")
      return [];
    let { node, link } = plan, nodeColor = (index, laidOut) => {
      if (hasText(node.fill))
        return node.fill;
      let datum = data.nodes.at(index), custom = node.getNodeColor ?? link.getNodeColor;
      return custom !== void 0 && datum !== void 0 ? custom(laidOut ?? { ...datum, index }, index) : `var(--chart-${index % 5 + 1})`;
    };
    return [
      {
        occurrence,
        role: child.role,
        now,
        data,
        enter: {
          durationMs: duration,
          transition: toNativeTransition(props.enterTransition, duration)
        },
        ...node.formatValue === void 0 ? {} : { formatValue: node.formatValue },
        labelOrientation: node.labelOrientation ?? "horizontal",
        lineCap: node.lineCap ?? 4,
        linkStroke: (row, sourceColor, gradientId, laidOut) => {
          let index = row.sourceIndex ?? data.links.indexOf(row.data), value = laidOut ?? { ...row.data, index }, pattern = link.getLinkPattern?.(value, index);
          if (hasText(pattern))
            return `url(#${id}-role-${occurrence}-${pattern})`;
          if (hasText(link.stroke))
            return link.stroke;
          if (link.getLinkColor)
            return link.getLinkColor(value, index);
          return gradientId === null ? sourceColor : `url(#${id}-${gradientId})`;
        },
        onLayout: (graph, links) => {
          if (child.role === "link")
            for (let [index, row] of links.entries())
              feed.linkKeys.set(`${occurrence}:${index}`, `${row.sourceKey}-${row.targetKey}-${row.width}`);
          if (child.role !== "link" || !(link.useGradient ?? !0) || hasText(link.stroke) || link.getLinkColor !== void 0)
            return;
          for (let [index, row] of links.entries())
            feed.gradients.push({
              tag: "linearGradient",
              attributes: {
                id: `${id}-sankey-flow-${index}-role-${occurrence}`,
                gradientUnits: "userSpaceOnUse",
                x1: row.x1,
                x2: row.x2,
                y1: 0,
                y2: 0
              },
              children: [
                {
                  tag: "stop",
                  attributes: {
                    offset: "0%",
                    "stop-color": nodeColor(row.sourceKey, graph.nodes.get(row.sourceKey))
                  }
                },
                {
                  tag: "stop",
                  attributes: {
                    offset: "100%",
                    "stop-color": nodeColor(row.targetKey, graph.nodes.get(row.targetKey))
                  }
                }
              ]
            });
        },
        nodeColor,
        nodePadding: props.nodePadding ?? 24,
        nodeWidth,
        sideMargin: { left: margin.left, right: margin.right },
        showLabels: node.showLabels ?? !0,
        showValueLabels: node.showValueLabels ?? !0,
        strokeOpacity: link.strokeOpacity ?? 0.5,
        useGradient: link.useGradient ?? !0
      }
    ];
  });
  return defineChart2(({ width }) => {
    feed.gradients = [], feed.linkKeys.clear();
    let reversed = width - margin.left - margin.right < nodeWidth;
    return reverse(reversed), {
      gradients: [],
      guides: !1,
      margin: { top: margin.top, bottom: margin.bottom, left: 0, right: 0 },
      marks: roles.at(0) === void 0 ? [] : roles.slice(0, 1).map((first) => createSankeyMark({
        ...first,
        roles,
        beginLayout: () => {
          feed.gradients = [];
        }
      }, measureTextWidth)),
      scales: { x: null, y: null }
    };
  }, {
    focus: createSankeyFocus((markId, index, x, y) => feed.hit?.(markId, index, x, y) ?? null),
    focusRing: !1,
    tooltip: {
      anchor: "pointer",
      className: String.raw`bkm-sankey-tooltip ${tooltip?.className ?? ""}`,
      motion: {
        type: "spring",
        stiffness: 100,
        damping: 20,
        mass: 1,
        restSpeed: 2,
        restDelta: 0.5
      },
      offset: 16,
      sticky: !1,
      use: tooltipExtension ?? nativeTooltip(`${id}-tooltip`, !0, sankeyTooltipKey)
    }
  });
}, sameSankeyDrawing = function(a, b) {
  let values = (p) => {
    let { node, link, tooltip, margin } = sankeyPlan(p);
    return [
      p.data,
      ...(p.children ?? []).flatMap((child) => [child.role, ...Object.values(child.props)]),
      p.animationDuration,
      p.enterTransition,
      p.revealSignature,
      p.aspectRatio,
      p.nodeWidth,
      p.nodePadding,
      p.ariaLabel,
      p.ariaDescription,
      margin.top,
      margin.right,
      margin.bottom,
      margin.left,
      node.fill,
      node.lineCap,
      node.fadedOpacity,
      node.showLabels,
      node.showValueLabels,
      node.formatValue,
      node.labelOrientation,
      node.getNodeColor,
      link.stroke,
      link.strokeOpacity,
      link.fadedOpacity,
      link.useGradient,
      link.getNodeColor,
      link.getLinkColor,
      link.patterns,
      link.getLinkPattern,
      tooltip?.nodeContent,
      tooltip?.linkContent,
      tooltip?.formatValue,
      tooltip?.className
    ];
  }, left = values(a), right = values(b);
  return left.length === right.length && left.every((value, index) => Object.is(value, right[index]));
};
function sankeyPlan(props, normalizedData = sanitizeSankeyData(props.data)) {
  let node = {}, link = {}, tooltip = {};
  for (let child of props.children ?? [])
    switch (child.role) {
      case "node":
        node = child.props;
        break;
      case "link":
        link = child.props;
        break;
      case "tooltip":
        tooltip = child.props;
        break;
    }
  let data = normalizedData, nodeColor = (index) => {
    if (hasText(node.fill))
      return node.fill;
    let datum = data.nodes.at(index), custom = node.getNodeColor ?? link.getNodeColor;
    return custom !== void 0 && datum !== void 0 ? custom({ ...datum, index }, index) : `var(--chart-${index % 5 + 1})`;
  };
  return {
    data,
    node,
    link,
    tooltip,
    paintChildren: [SankeyLink(link), SankeyNode(node)],
    nodeColor,
    margin: { top: 40, right: 180, bottom: 40, left: 180, ...props.margin }
  };
}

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

// effect-ui/chart-core/sankey/hover-css.ts
var HOVER_STROKE_BOOST = 1.3, HOST = '[data-bkm-chart="sankey"]', sankeyIndexCss = (id, counts) => {
  let host = `${HOST}[data-bkm-sk-id="${id}"]`, css = "";
  for (let i = 0;i < counts.nodes; i += 1)
    css += `${host} :is(g${keyIs(`sankey:sankey-node-${i}`)},g${keyStarts(`sankey:sankey-node-${i}-role-`)},g${keyStarts("sankey:nlabel")} > text${keyEnds(`:number:${i}`)},g${keyStarts("sankey:vlabel")} > text${keyEnds(`:number:${i}`)}){--bkm-sk-dim:0}`;
  for (let i = 0;i < counts.links; i += 1)
    css += `${host} g${keyStarts("sankey:flow")} > path${keyEnds(`:number:${i}`)}{--bkm-sk-dim:0;--bkm-sk-hot:0}`;
  return css;
}, sankeyHoverCss = () => "", sankeyHoverVars = (fadedNode, fadedLink, strokeOpacity) => ({
  "--bkm-sk-lf": fadedLink,
  "--bkm-sk-lh": Math.min(1, strokeOpacity * HOVER_STROKE_BOOST),
  "--bkm-sk-lo": strokeOpacity,
  "--bkm-sk-nf": fadedNode
}), sankeyHoverSets = (links, focus) => {
  let nodes = /* @__PURE__ */ new Set, flows = [];
  if ("node" in focus) {
    nodes.add(focus.node);
    for (let [index, row] of links.entries())
      if (row.source === focus.node || row.target === focus.node)
        flows.push(index), nodes.add(row.source), nodes.add(row.target);
  } else {
    let row = links.at(focus.link);
    if (row !== void 0)
      flows.push(focus.link), nodes.add(row.source), nodes.add(row.target);
  }
  return { links: flows, nodes: [...nodes] };
}, EPSILON = 0.0002, PHASES = 3, FLOW_FADED = 1, FLOW_HOT = 2, flowState = (hovered, active) => {
  if (!hovered)
    return 0;
  return active ? FLOW_HOT : FLOW_FADED;
}, slotOf = (list, index) => list[index] ??= { phase: 0, state: 0 }, fraction = (on, phase) => String(on ? 1 - phase * EPSILON : phase * EPSILON), advance = (slot, state) => {
  if (slot.state === state)
    return !1;
  return slot.state = state, slot.phase = (slot.phase + 1) % PHASES, !0;
}, ruleAt = (sheet, index) => {
  let rule = sheet.cssRules[index];
  return rule instanceof CSSStyleRule ? rule.style : null;
}, createSankeyHoverWriter = () => {
  let nodes = [], flows = [], current = null, nodeCount = -1, linkCount = -1;
  return {
    write: (sheet, sets, counts) => {
      if (sheet === null)
        return;
      if (sheet !== current || counts.nodes !== nodeCount || counts.links !== linkCount)
        nodeCount = counts.nodes, linkCount = counts.links, current = sheet, nodes = [], flows = [];
      let activeNodes = new Set(sets?.nodes), activeFlows = new Set(sets?.links), hovered = sets !== null;
      for (let index = 0;index < counts.nodes; index += 1) {
        let slot = slotOf(nodes, index);
        if (advance(slot, hovered && !activeNodes.has(index) ? 1 : 0))
          ruleAt(sheet, index)?.setProperty("--bkm-sk-dim", fraction(slot.state === 1, slot.phase));
      }
      for (let index = 0;index < counts.links; index += 1) {
        let slot = slotOf(flows, index), state = flowState(hovered, activeFlows.has(index));
        if (advance(slot, state)) {
          let rule = ruleAt(sheet, counts.nodes + index);
          rule?.setProperty("--bkm-sk-dim", fraction(state === FLOW_FADED, slot.phase)), rule?.setProperty("--bkm-sk-hot", fraction(state === FLOW_HOT, slot.phase));
        }
      }
    }
  };
};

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

// effect-ui/chart-core/sankey/resources-runtime.ts
var resourceElement2 = function resourceElement(resource) {
  let element = document.createElementNS("http://www.w3.org/2000/svg", resource.tag);
  for (let [name, value] of Object.entries(resource.attributes))
    if (name === "xlink:href")
      element.setAttributeNS("http://www.w3.org/1999/xlink", name, String(value));
    else
      element.setAttribute(name, String(value));
  for (let child of resource.children ?? [])
    element.append(typeof child === "string" ? document.createTextNode(child) : resourceElement(child));
  return element;
}, scopePatterns2 = function(resources, prefix) {
  return resources.map((resource) => {
    let a = resource.attributes;
    return {
      ...resource,
      attributes: {
        ...a,
        ...typeof a.id === "string" && a.id.length > 0 ? { id: scopedId(prefix, a.id) } : {},
        ...typeof a.href === "string" && a.href.startsWith("#") ? { href: `#${scopedId(prefix, a.href.slice(1))}` } : {},
        ...typeof a["xlink:href"] === "string" && a["xlink:href"].startsWith("#") ? { "xlink:href": `#${scopedId(prefix, a["xlink:href"].slice(1))}` } : {}
      },
      children: (resource.children ?? []).map((child) => typeof child === "string" ? child : scopePatterns2([child], prefix)[0] ?? child)
    };
  });
}, scopedId = (prefix, id) => id.startsWith(prefix) ? id : `${prefix}${id}`;

// effect-ui/chart-core/sankey/flow-entrance.ts
import { constUndefined } from "effect/Function";
import { animateSingleValue as animateSingleValue2, motionValue as motionValue3 } from "motion-dom-effect-ui-charts";

// effect-ui/chart-core/sankey/element-motion.ts
import { createAnimationState as createAnimationState2, SVGVisualElement } from "motion-dom-effect-ui-charts";
import { Predicate as Predicate3 } from "effect";
function mountElementMotion(element, initial, props, publish) {
  let visual = new SVGVisualElement({
    visualState: {
      latestValues: initial,
      renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {}, attrs: {} }
    },
    props,
    presenceContext: null,
    reducedMotionConfig: "never"
  }), animation = createAnimationState2(visual);
  visual.animationState = animation;
  let subscriptions = Object.entries(initial).flatMap(([key, value]) => key !== "opacity" && Predicate3.isNumber(value) ? [visual.getValue(key, value).on("change", publish)] : []);
  return element.dataset.bkmOwnedMotion = "", visual.mount(element), visual.render(), animation.animateChanges(), {
    element,
    update(next) {
      element.dataset.bkmOwnedMotion = "", visual.update(next, null), visual.render(), animation.animateChanges();
    },
    destroy() {
      for (let release of subscriptions)
        release();
      for (let value of visual.values.values())
        value.stop();
      visual.unmount(), delete element.dataset.bkmOwnedMotion;
    }
  };
}

// effect-ui/chart-core/sankey/flow-entrance.ts
function createFlowEntrance(publish) {
  let flows = /* @__PURE__ */ new Map, active = null, current, focus = null, target = (flow) => {
    let opacity = flow.normalOpacity;
    if (active !== null)
      opacity = active.has(flow.index) ? Math.min(1, flow.normalOpacity * 1.3) : flow.fadedOpacity;
    return { animate: { opacity }, transition: { duration: 0.18, ease: "easeOut" } };
  };
  return {
    clear() {
      for (let flow of flows.values())
        flow.stop();
      flows.clear(), current = void 0, active = null, focus = null;
    },
    hover(next) {
      focus = next, active = focus === null || current === void 0 ? null : new Set(sankeyHoverSets(current.data.links, focus).links);
      for (let flow of flows.values())
        flow.visual.update(target(flow));
    },
    sync(root, props, feed) {
      current = props, active = focus === null ? null : new Set(sankeyHoverSets(props.data.links, focus).links);
      let paths = [...root.querySelectorAll("g[data-ts-key^='sankey:flow']")].flatMap((group) => [...group.querySelectorAll(":scope > path")].map((path, index, groupPaths) => {
        let occurrence = Number(/-role-(?<occurrence>\d+)$/u.exec(group.dataset.tsKey ?? "")?.groups?.occurrence);
        return {
          path,
          index,
          count: groupPaths.length,
          occurrence,
          key: `${group.dataset.tsKey}:${index}:${feed.linkKeys.get(`${occurrence}:${index}`) ?? path.getAttribute("stroke-width")}`
        };
      })), seen = /* @__PURE__ */ new Set, duration = props.animationDuration ?? 1100;
      for (let { index, path, key, count, occurrence } of paths) {
        seen.add(key);
        let delay = (0.2 + index / Math.max(1, count) * 0.32) * duration / 1000;
        path.classList.add("[animation:none]"), path.classList.add("[clip-path:none]"), path.classList.add("[transition:none]"), path.classList.add("[stroke-opacity:1]");
        let role = props.children?.at(occurrence), normalOpacity = role?.role === "link" ? role.props.strokeOpacity ?? 0.5 : 0.5, fadedOpacity = role?.role === "link" ? role.props.fadedOpacity ?? 0.1 : 0.1, length = path.getTotalLength(), existing = flows.get(key);
        if (existing !== void 0 && existing.delay === delay) {
          existing.path = path, existing.length = length, existing.normalOpacity = normalOpacity, existing.fadedOpacity = fadedOpacity, existing.visual.update(target(existing)), existing.draw();
          continue;
        }
        existing?.stop();
        let progress = motionValue3(0), visual = mountElementMotion(path, { opacity: normalOpacity }, {
          animate: { opacity: normalOpacity },
          transition: { duration: 0.18, ease: "easeOut" }
        }, publish), flow = {
          index,
          normalOpacity,
          fadedOpacity,
          visual,
          path,
          length,
          progress,
          delay,
          stop: constUndefined,
          draw: () => {
            let value = Math.max(0, Math.min(1, progress.get()));
            flow.path.style.strokeDasharray = flow.length > 0 ? `${flow.length} ${flow.length}` : "none", flow.path.style.strokeDashoffset = String(flow.length * (1 - value));
          }
        }, release = progress.on("change", () => {
          flow.draw(), publish();
        });
        animateSingleValue2(progress, 1, {
          ...mountProgressOptions(props.enterTransition),
          delay
        }), flow.stop = () => {
          release(), progress.destroy(), flow.visual.destroy();
        }, flows.set(key, flow), flow.visual.update(target(flow)), flow.draw();
      }
      for (let [index, flow] of flows)
        if (!seen.has(index))
          flow.stop(), flows.delete(index);
    }
  };
}

// effect-ui/chart-core/sankey/occurrence-style.ts
function styleOccurrences(root, props) {
  for (let group of root.querySelectorAll("g[data-ts-key^='sankey:']")) {
    let key = group.getAttribute("data-ts-key") ?? "", occurrence = /-role-(\d+)(?:-node-\d+)?$/u.exec(key)?.[1], role = occurrence === void 0 ? void 0 : props.children?.at(Number(occurrence));
    if (role === void 0 || role.role !== "node" && role.role !== "link")
      continue;
    let vars = role.role === "node" ? sankeyHoverVars(role.props.fadedOpacity ?? 0.4, 0.1, 0.5) : sankeyHoverVars(0.4, role.props.fadedOpacity ?? 0.1, role.props.strokeOpacity ?? 0.5);
    for (let [name, value] of Object.entries(vars))
      group.style.setProperty(name, String(value));
    let node = /:sankey-node-(\d+)/u.exec(key)?.[1];
    if (node !== void 0)
      group.style.setProperty("--bkm-sk-i", node);
    let label = /:([nv]label)-role-\d+-node-(\d+)/u.exec(key)?.[2];
    if (label !== void 0) {
      let stagger = Number(label) / Math.max(1, props.data.nodes.length) * (props.animationDuration ?? 1100) * 0.24;
      for (let text of group.querySelectorAll(":scope > text"))
        text.style.setProperty("--bkm-sankey-stagger", `${stagger}ms`);
    }
  }
}

// effect-ui/chart-core/sankey/node-motion.ts
var readNode2 = function(group, root, props) {
  let match = /^sankey:sankey-node-(?<index>\d+)-role-(?<occurrence>\d+)$/u.exec(group.dataset.tsKey ?? ""), index = Number(match?.groups?.index), occurrence = Number(match?.groups?.occurrence), role = props.children?.at(occurrence), rect = group.querySelector(":scope > rect");
  if (match === null || role?.role !== "node" || rect === null)
    return null;
  let width = root.querySelector("svg")?.viewBox.baseVal.width ?? root.clientWidth, leftMargin = props.margin?.left ?? 180, innerWidth = width - leftMargin - (props.margin?.right ?? 180), x = numberAttr(rect, "x");
  return {
    name: props.data.nodes.at(index)?.name ?? "",
    index,
    occurrence,
    x,
    y: numberAttr(rect, "y"),
    width: numberAttr(rect, "width"),
    height: numberAttr(rect, "height"),
    left: x - leftMargin < innerWidth / 2,
    rect,
    role: role.props
  };
}, numberAttr = (element, name) => Number(element.getAttribute(name) ?? 0);
function labelLayout(node, value) {
  let vertical = node.role.labelOrientation === "vertical", edge = node.left ? node.x - 12 : node.x + node.width + 12, initialX = node.left ? node.x + 8 : node.x + node.width - 8, localX = 0, rotate = 0, anchor = node.left ? "end" : "start", y = node.y + node.height / 2;
  if (vertical) {
    if (rotate = node.left ? -90 : 90, anchor = "middle", value)
      localX = node.left ? -8 : 8;
    else if (node.role.showValueLabels !== !1)
      localX = node.left ? 8 : -8;
  } else if (value)
    y += 16;
  return { edge, initialX, localX, rotate, anchor, y };
}
function paintLabel(root, node, kind, opacity, transition, delay, apply) {
  let key = `${kind}-role-${node.occurrence}-node-${node.index}`, label = root.querySelector(`g[data-ts-key='sankey:${key}']`), text = label?.querySelector(":scope > text");
  if (label === null || text === null || text === void 0)
    return;
  let value = kind === "vlabel", layout = labelLayout(node, value);
  text.dataset.bkmOwnedMotion = "", text.classList.add("[animation:none]"), text.classList.add("[transition:none]"), text.setAttribute("x", String(layout.localX)), text.setAttribute("y", "0"), text.setAttribute("dy", "0.35em"), text.setAttribute("fill", "var(--bkm-foreground)"), text.setAttribute("text-anchor", layout.anchor);
  for (let attr of ["dx", "dominant-baseline", "transform", "opacity"])
    text.removeAttribute(attr);
  apply(label, `${key}:${node.name}`, { opacity: 0, x: layout.initialX, y: layout.y, rotate: layout.rotate }, {
    animate: { opacity, x: layout.edge, y: layout.y, rotate: layout.rotate },
    transition: { ...transition, delay: delay + (value ? 0.06 : 0) }
  });
}
function paintNode(root, node, props, active, apply) {
  let duration = props.animationDuration ?? 1100, faded = active !== null && !active.has(node.index), opacity = faded ? node.role.fadedOpacity ?? 0.4 : 1, delay = node.index / Math.max(1, props.data.nodes.length) * duration * 0.24 / 1000, transition = mountProgressOptions(props.enterTransition);
  node.rect.classList.add("[animation:none]"), node.rect.classList.add("[transition:none]"), apply(node.rect, `rect:${node.occurrence}:${node.index}:${node.name}`, { opacity: 0, scaleY: 0 }, {
    animate: { opacity, scaleY: 1 },
    style: { originY: 0.5 },
    transition: { ...transition, delay }
  });
  let labelDelay = delay + duration * 0.108 / 1000, valueOpacity = faded ? opacity * 0.8 : 0.6;
  paintLabel(root, node, "nlabel", opacity, transition, labelDelay, apply), paintLabel(root, node, "vlabel", valueOpacity, transition, labelDelay, apply);
}
function createNodeMotion(publish) {
  let visuals = /* @__PURE__ */ new Map, owners = /* @__PURE__ */ new WeakMap, root, props, focus = null, sync = () => {
    if (root === void 0 || props === void 0)
      return;
    let seen = /* @__PURE__ */ new Set, active = focus === null ? null : new Set(sankeyHoverSets(props.data.links, focus).nodes), apply = (element, key, initial, next) => {
      seen.add(key);
      let owner = owners.get(element);
      if (owner !== void 0 && owner !== key)
        visuals.get(owner)?.destroy(), visuals.delete(owner);
      owners.set(element, key);
      let previous = visuals.get(key);
      if (previous?.element === element)
        previous.update(next);
      else
        previous?.destroy(), visuals.set(key, mountElementMotion(element, initial, next, publish));
    };
    for (let group of root.querySelectorAll("g[data-ts-key^='sankey:sankey-node-']")) {
      let node = readNode2(group, root, props);
      if (node !== null)
        paintNode(root, node, props, active, apply);
    }
    for (let [key, visual] of visuals)
      if (!seen.has(key))
        visual.destroy(), owners.delete(visual.element), visuals.delete(key);
  };
  return {
    sync(element, next) {
      root = element, props = next, sync();
    },
    hover(next) {
      focus = next, sync();
    },
    clear() {
      for (let visual of visuals.values())
        visual.destroy(), owners.delete(visual.element);
      visuals.clear(), root = void 0, props = void 0;
    }
  };
}

// effect-ui/chart-core/sankey/presentation.ts
import { frame as frame2, cancelFrame as cancelFrame2 } from "motion-dom-effect-ui-charts";
import { motion } from "@tanstack/charts/motion";
var groupOf = (root, id) => root.querySelector(`g[data-ts-key="${CSS.escape(id)}"]`), isInvertible = (matrix) => {
  let determinant = matrix.a * matrix.d - matrix.b * matrix.c;
  return Number.isFinite(determinant) && determinant !== 0;
}, toLocal = (element, x, y) => {
  let screen = element.ownerSVGElement?.getScreenCTM(), local = element.getScreenCTM();
  if (screen === null || screen === void 0 || local === null || !isInvertible(local))
    return null;
  return new DOMPoint(x, y).matrixTransform(screen).matrixTransform(local.inverse());
}, toScene = (element, x, y, screen) => {
  let local = element.getScreenCTM();
  if (screen === null || screen === void 0 || local === null || !isInvertible(screen))
    return null;
  return new DOMPoint(x, y).matrixTransform(local).matrixTransform(screen.inverse());
}, hitText = (text, x, y) => {
  let position = toLocal(text, x, y), box = text.getBBox();
  return position !== null && position.x >= box.x && position.x <= box.x + box.width && position.y >= box.y && position.y <= box.y + box.height;
};
function hitSankeyPresentation(root, point, x, y) {
  let group = groupOf(root, point.markId);
  if (group === null)
    return null;
  if (point.markId.startsWith("sankey:flow")) {
    let path = group.querySelectorAll(":scope > path").item(point.datumIndex), position = path === null ? null : toLocal(path, x, y);
    if (path === null || position === null)
      return !1;
    let start = path.getPointAtLength(0), end = path.getPointAtLength(path.getTotalLength());
    return hitFlow({
      x1: start.x,
      y1: start.y,
      x2: end.x,
      y2: end.y,
      width: Number(path.getAttribute("stroke-width"))
    }, position.x, position.y);
  }
  let rect = group.querySelector(":scope > rect");
  if (rect === null || !Object.hasOwn(rect.dataset, "bkmOwnedMotion"))
    return null;
  let local = toLocal(rect, x, y);
  if (local !== null && rect.isPointInFill(local))
    return !0;
  let suffix = /^sankey:sankey-node-(?<index>\d+)-role-(?<occurrence>\d+)$/u.exec(point.markId);
  for (let kind of ["nlabel", "vlabel"]) {
    let text = groupOf(root, `sankey:${kind}-role-${suffix?.groups?.occurrence}-node-${suffix?.groups?.index}`)?.querySelector(":scope > text");
    if (text !== null && text !== void 0 && hitText(text, x, y))
      return !0;
  }
  return !1;
}
function createSankeyRenderer(sync) {
  let base = motion({ initial: "always", respectReducedMotion: !0 }), listeners = /* @__PURE__ */ new Set, root, scene, svg, points = [], pending = !1, publish = () => {
    if (pending = !1, scene === void 0 || root === void 0)
      return;
    let host = root, screen = svg?.getScreenCTM();
    points = scene.points.flatMap((point) => {
      let group = groupOf(host, point.markId);
      if (group === null)
        return [point];
      if (point.markId.startsWith("sankey:flow")) {
        let path = group.querySelectorAll(":scope > path").item(point.datumIndex);
        if (path === null)
          return [];
        let p = path.getPointAtLength(path.getTotalLength() / 2), pose = toScene(path, p.x, p.y, screen);
        return pose === null ? [] : [{ ...point, x: pose.x, y: pose.y }];
      }
      let rect = group.querySelector(":scope > rect");
      if (rect === null)
        return [point];
      let box = rect.getBBox(), pose = toScene(rect, box.x + box.width / 2, box.y + box.height / 2, screen);
      return pose === null ? [] : [{ ...point, x: pose.x, y: pose.y }];
    });
    for (let listener of listeners)
      listener(points);
  }, request = () => {
    if (!pending)
      pending = !0, frame2.postRender(publish);
  }, renderer = {
    id: "sankey-motion",
    capabilities: base.capabilities ?? {},
    prerender: (next, options) => base.prerender(next, options),
    mount(container, requestRender) {
      root = container;
      let surface = base.mount(container, requestRender);
      return {
        renderer,
        get element() {
          return surface.element;
        },
        get defaultElement() {
          return surface.defaultElement ?? surface.element;
        },
        supportsStateFocus: !0,
        clientToScene: (next, clientX, clientY) => surface.clientToScene?.(next, clientX, clientY) ?? null,
        paintFocus(focus, pointer, cursor, options) {
          let result = surface.paintFocus(focus, pointer, cursor, options);
          if (scene !== void 0)
            sync(container, scene);
          return result;
        },
        render(next, options) {
          surface.render(next, options), scene = next;
          let element = surface.element, view = element.ownerDocument.defaultView;
          svg = view !== null && element instanceof view.SVGSVGElement ? element : void 0, sync(container, next), publish();
        },
        getPresentationPoints: () => points,
        subscribePresentationPoints(listener) {
          return listeners.add(listener), () => {
            listeners.delete(listener);
          };
        },
        destroy() {
          cancelFrame2(publish), pending = !1, listeners.clear(), scene = void 0, root = void 0, svg = void 0, points = [], surface.destroy();
        }
      };
    }
  };
  return { renderer, request };
}

// effect-ui/chart-core/sankey/host.ts
class SankeyHost {
  root = document.createElement("div");
  #fontMetrics = sankeyFontMeasurement(this.root);
  #surface = document.createElement("div");
  #indexStyle = document.createElement("style");
  #writer = createSankeyHoverWriter();
  #presentation = createSankeyRenderer((root) => {
    let paintProps = { ...this.#props, children: this.#plan.paintChildren };
    styleOccurrences(root, paintProps), this.#flows.sync(root, paintProps, this.#feed), this.#nodes.sync(root, paintProps);
  });
  #flows = createFlowEntrance(this.#presentation.request);
  #nodes = createNodeMotion(this.#presentation.request);
  #clock;
  #observe;
  #tooltipExtension;
  #state;
  #props;
  #plan;
  #chart;
  #interaction;
  #scene;
  #releaseHold;
  #releaseTap;
  #releaseAlign;
  #frame = 0;
  #readyFrame = 0;
  #started = 0;
  #reveal = "";
  #feed = createPaintFeed();
  #resourceKey = "";
  #resourceSvg;
  #settingTooltip = !1;
  #previousNode = null;
  constructor(element, state, props, observe, clock) {
    this.#state = state, this.#props = props, this.#plan = sankeyPlan(props), this.#observe = observe, this.#clock = clock, this.#tooltipExtension = nativeTooltip(`${state.id}-tooltip`, !0, sankeyTooltipKey, () => {
      let anchor = this.#state.tooltipAnchor;
      return anchor === null ? null : { x: anchor.x + this.#plan.margin.left, y: anchor.y + this.#plan.margin.top };
    }), this.#feed.hit = (markId, datumIndex, x, y) => hitSankeyPresentation(this.#surface, { markId, datumIndex }, x, y), this.#observe({ _tag: "ObservedNodeControl", controlled: props.hoveredNodeIndex !== void 0 }), this.root.dataset.bkmChart = "sankey", this.root.dataset.bkmSkId = state.id, this.root.dataset.slot = "chart", this.#surface.classList.add("w-full"), element.replaceChildren(this.root), this.root.addEventListener("mouseleave", this.#left), this.#mount();
  }
  #mount() {
    let staticStyle = document.createElement("style");
    staticStyle.textContent = sankeyHoverCss(), this.root.replaceChildren(staticStyle, this.#indexStyle, this.#surface), this.#style(), this.root.setAttribute("data-bkm-sk-hold", ""), this.#reveal = this.#props.revealSignature ?? "", this.#releaseHold = createKeyboardHold(this.root, () => this.#interaction), this.#releaseTap = mountTapFocus(this.root, () => this.#interaction, "tap"), this.#started = this.#clock(), this.#chart = mountCartesianRenderer(this.#surface, this.#options(), () => this.#fontMetrics), this.#releaseAlign = alignEntranceStart(this.root, SANKEY_ENTRANCE_ORIGINS, this.#started, !0, this.#clock), this.#frame = requestAnimationFrame(() => {
      this.root.removeAttribute("data-bkm-sk-hold"), this.#frame = 0;
    }), this.#armReady();
  }
  #style() {
    let { node, link, data } = this.#plan, counts = { nodes: data.nodes.length, links: data.links.length }, indexCss = sankeyIndexCss(this.#state.id, counts);
    if (this.#indexStyle.textContent !== indexCss)
      this.#indexStyle.textContent = indexCss;
    let index = this.#props.hoveredNodeIndex === void 0 ? this.#state.hoveredNodeIndex : this.#props.hoveredNodeIndex, focus = index !== null ? { node: index } : this.#state.hoveredLinkIndex === null ? null : { link: this.#state.hoveredLinkIndex };
    this.#writer.write(this.#indexStyle.sheet, focus === null ? null : sankeyHoverSets(data.links, focus), counts), this.#nodes.hover(focus), this.#flows.hover(focus), this.root.className = this.#props.className ?? "", this.root.classList.add("relative", "w-full", "select-none");
    for (let [key, value] of Object.entries(sankeyHoverVars(node.fadedOpacity ?? 0.4, link.fadedOpacity ?? 0.1, link.strokeOpacity ?? 0.5)))
      this.root.style.setProperty(key, String(value));
    this.root.style.setProperty("--bkm-sankey-dur", `${Math.round((this.#props.enterTransition?.duration ?? (this.#props.animationDuration ?? 1100) / 1000) * 1000)}ms`), this.root.style.setProperty("--bkm-sankey-ease", toCssEase(this.#props.enterTransition?.ease)), this.root.style.setProperty("--bkm-sankey-n", String(Math.max(1, data.nodes.length))), this.#paintResources();
  }
  #paintResources() {
    let resources = [
      ...this.#feed.gradients,
      ...this.#plan.paintChildren.flatMap((child, occurrence) => child.role === "link" ? scopePatterns2(child.props.patterns ?? [], `${this.#state.id}-role-${occurrence}-`) : [])
    ], key = JSON.stringify(resources);
    if (this.#resourceKey === key && this.#resourceSvg?.parentNode === this.root)
      return;
    if (this.#resourceKey = key, this.#resourceSvg?.remove(), this.#resourceSvg = void 0, resources.length === 0)
      return;
    let svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), defs = document.createElementNS(svg.namespaceURI, "defs");
    svg.setAttribute("aria-hidden", "true"), svg.setAttribute("width", "0"), svg.setAttribute("height", "0"), svg.setAttribute("focusable", "false"), svg.setAttribute("class", "absolute w-0 h-0 overflow-hidden"), defs.append(...resources.map(resourceElement2)), svg.append(defs), this.#resourceSvg = svg, this.root.append(svg);
  }
  #armReady() {
    let view = this.root.ownerDocument.defaultView;
    view?.clearTimeout(this.#readyFrame), this.root.removeAttribute("data-bkm-ready");
    let ready = () => {
      this.root.setAttribute("data-bkm-ready", ""), this.#observe({ _tag: "ObservedEntered" });
    };
    if ((this.#props.animationDuration ?? 1100) <= 0)
      ready();
    else
      this.#readyFrame = view?.setTimeout(ready, this.#props.animationDuration ?? 1100) ?? 0;
  }
  #options() {
    return {
      idPrefix: this.#state.id,
      definition: sankeyDefinition(this.#props, this.#state.id, (reversed) => this.root.toggleAttribute("data-bkm-reversed", reversed), this.#clock, this.#plan, this.#feed, this.#tooltipExtension, this.#fontMetrics.measure),
      renderer: this.#presentation.renderer,
      aspectRatio: ratio(this.#props.aspectRatio ?? "2 / 1"),
      ariaLabel: this.#props.ariaLabel ?? "Sankey chart",
      ...this.#props.ariaDescription === void 0 ? {} : { ariaDescription: this.#props.ariaDescription },
      onRender: ({
        scene,
        interaction
      }) => {
        if (this.#scene = scene, this.#interaction = interaction, this.#paintResources(), scene.width !== this.#state.width || scene.height !== this.#state.height)
          this.#observe({ _tag: "ObservedSize", width: scene.width, height: scene.height });
        this.#focus();
      },
      onFocusChange: (point) => this.#focused(point)
    };
  }
  #focused(point) {
    if (this.#settingTooltip)
      return;
    this.#releaseHold?.onFocus(point);
    let plan = this.#plan, datum = point?.datum, node = point?.markId.startsWith(SANKEY_NODE_POINT_MARK_ID) === !0 && datum !== void 0 && "key" in datum && typeof datum.key === "number" ? datum.key : null, link = point?.markId.startsWith(SANKEY_LINK_POINT_MARK_ID) === !0 && datum !== void 0 && "data" in datum ? plan.data.links.findIndex((link) => link === datum.data) : null, kind = node !== null ? "node" : link !== null ? "link" : "none", index = node ?? link, controlled = this.#props.hoveredNodeIndex, graphNode = controlled === void 0 ? node : controlled, focus = graphNode !== null ? { node: graphNode } : link !== null ? { link } : null;
    this.#nodes.hover(focus), this.#flows.hover(focus), this.#writer.write(this.#indexStyle.sheet, focus === null ? null : sankeyHoverSets(plan.data.links, focus), { nodes: plan.data.nodes.length, links: plan.data.links.length });
    let previous = this.#previousNode, changed = previous?.index !== node || previous?.markId !== point?.markId;
    if (this.#previousNode = node === null || point === null ? null : { index: node, markId: point.markId }, controlled !== void 0 && changed) {
      if (previous !== null)
        this.#observe({ _tag: "ObservedNodeHoverRequest", index: null });
      if (node !== null)
        this.#observe({ _tag: "ObservedNodeHoverRequest", index: node });
    }
    this.#observe({ _tag: "ObservedFocus", kind, index, nodeControlled: controlled !== void 0 });
  }
  #left = () => {
    if (this.#props.hoveredNodeIndex !== void 0)
      this.#observe({ _tag: "ObservedNodeHoverRequest", index: null });
  };
  #focus() {
    this.#style();
  }
  #tooltip() {
    let index = this.#state.tooltipIndex, kind = this.#state.tooltipKind, point = this.#scene?.points.find((candidate) => kind === "node" ? candidate.markId.startsWith(SANKEY_NODE_POINT_MARK_ID) && "key" in candidate.datum && candidate.datum.key === index : kind === "link" && candidate.markId.startsWith(SANKEY_LINK_POINT_MARK_ID) && ("data" in candidate.datum) && candidate.datum.data === this.#plan.data.links.at(index ?? -1)) ?? null;
    this.#settingTooltip = !0;
    try {
      this.#interaction?.setControlledFocus(point);
    } finally {
      this.#settingTooltip = !1;
    }
  }
  update(state, inputs) {
    let previous = this.#state;
    if (this.#state = state, inputs.configure(this), previous.focusRevision !== state.focusRevision)
      this.#focus();
    if (previous.tooltipRevision !== state.tooltipRevision)
      this.#tooltip();
  }
  #redraw() {
    this.#settingTooltip = !0;
    try {
      this.#chart?.update(this.#options());
    } finally {
      this.#settingTooltip = !1;
    }
  }
  configure(props) {
    if (this.#props === props)
      return;
    let unchanged = sameSankeyDrawing(this.#props, props), controlChanged = this.#props.hoveredNodeIndex !== props.hoveredNodeIndex, controlModeChanged = this.#props.hoveredNodeIndex === void 0 !== (props.hoveredNodeIndex === void 0);
    if (this.root.className = `relative w-full select-none ${props.className ?? ""}`, unchanged) {
      if (this.#props = props, controlModeChanged)
        this.#observe({
          _tag: "ObservedNodeControl",
          controlled: props.hoveredNodeIndex !== void 0
        });
      if (controlChanged)
        this.#focus();
      return;
    }
    let durationChanged = (this.#props.animationDuration ?? 1100) !== (props.animationDuration ?? 1100), replay = this.#reveal !== (props.revealSignature ?? "") || durationChanged;
    if (this.#plan = sankeyPlan(props, this.#props.data === props.data ? this.#plan.data : void 0), this.#props = props, controlModeChanged)
      this.#observe({
        _tag: "ObservedNodeControl",
        controlled: props.hoveredNodeIndex !== void 0
      });
    if (replay)
      this.#flows.clear(), this.#nodes.clear(), this.#reveal = props.revealSignature ?? "", this.#observe({ _tag: "ObservedReplay" }), this.#style(), this.#redraw(), this.#armReady();
    else
      this.#style(), this.#redraw();
  }
  #release() {
    this.#flows.clear(), this.#nodes.clear(), this.#previousNode = null, this.#chart?.destroy(), this.#releaseHold?.destroy(), this.#releaseTap?.(), this.#releaseAlign?.(), cancelAnimationFrame(this.#frame), this.root.ownerDocument.defaultView?.clearTimeout(this.#readyFrame);
  }
  destroy() {
    this.#release(), this.root.removeEventListener("mouseleave", this.#left), this.root.remove();
  }
}
var ratio = (value) => {
  let [w, h] = value.split("/").map(Number);
  return w !== void 0 && h !== void 0 && Number.isFinite(w) && Number.isFinite(h) && w !== 0 && h > 0 ? w / h : Number(value) > 0 ? Number(value) : 2;
};

// effect-ui/chart-core/choropleth/host.ts
var mountMouseFreeze = function(element, get) {
  let pressed = !1, down = (event) => {
    pressed = event.button === 0 && event.pointerType === "mouse";
  }, move = (event) => {
    if (pressed && event.pointerType === "mouse")
      event.stopPropagation();
  }, up = (event) => {
    if (!pressed)
      return;
    pressed = !1;
    let interaction = get();
    if (interaction && event.target instanceof Node && element.contains(event.target))
      interaction.setControlledFocus(interaction.resolvePointer(event.clientX, event.clientY), {
        source: "pointer"
      });
  }, cancel = () => {
    pressed = !1;
  }, view = element.ownerDocument.defaultView;
  return element.addEventListener("pointerdown", down, !0), element.addEventListener("pointermove", move, !0), view?.addEventListener("pointerup", up, !0), view?.addEventListener("pointercancel", cancel, !0), () => {
    element.removeEventListener("pointerdown", down, !0), element.removeEventListener("pointermove", move, !0), view?.removeEventListener("pointerup", up, !0), view?.removeEventListener("pointercancel", cancel, !0);
  };
}, sameChoroplethDrawing = function(a, b) {
  let values = (p) => {
    let { feature, tooltip, graticule, margin } = choroplethPlan(p);
    return [
      p.data,
      p.enterTransition,
      p.aspectRatio,
      p.scale,
      p.center?.[0],
      p.center?.[1],
      p.translate?.[0],
      p.translate?.[1],
      margin.top,
      margin.right,
      margin.bottom,
      margin.left,
      feature?.fill,
      feature?.stroke,
      feature?.strokeWidth,
      feature?.fadedOpacity,
      feature?.getFeatureColor,
      feature?.patterns,
      feature?.getFeaturePattern,
      graticule?.stroke,
      graticule?.strokeWidth,
      graticule?.step?.[0],
      graticule?.step?.[1],
      tooltip?.content,
      tooltip?.formatValue,
      tooltip?.getFeatureName,
      tooltip?.getFeatureValue,
      tooltip?.valueLabel,
      tooltip?.className,
      tooltip?.panelStyle,
      tooltip?.backgroundColor
    ];
  }, left = values(a), right = values(b);
  return left.length === right.length && left.every((value, index) => Object.is(value, right[index]));
}, renderer = motion2({ initial: "always", respectReducedMotion: !0 });
function choroplethPlan(props) {
  let feature, tooltip, graticule;
  for (let child of props.children)
    switch (child.role) {
      case "feature":
        feature = child.props;
        break;
      case "graticule":
        graticule = child.props;
        break;
      case "tooltip":
        tooltip = child.props;
        break;
    }
  return {
    feature,
    tooltip,
    graticule,
    margin: { top: 0, left: 0, right: 0, bottom: 0, ...props.margin }
  };
}

class ChoroplethHost {
  root = document.createElement("div");
  #surface = document.createElement("div");
  #holder = { projection: void 0, transform: { k: 1, x: 0, y: 0 } };
  #geometry = createGeoGeometry(this.#holder);
  #highlight = new FeatureHighlight("choropleth");
  #observe;
  #props;
  #state;
  #chart;
  #interaction;
  #scene;
  #hold;
  #tap;
  #freeze;
  #zoom;
  #readyTimer = 0;
  #entrance = createFeatureEntrance((value) => this.root.toggleAttribute("data-bkm-feature-static", value));
  #wheelFrame = 0;
  #reveal = "";
  #resourceSvg;
  constructor(element, state, props, observe) {
    this.#state = state, this.#props = props, this.#observe = observe, element.replaceChildren(this.root), this.#mount();
  }
  #mount() {
    this.root.dataset.bkmChart = "choropleth", this.root.dataset.slot = "chart", this.root.replaceChildren(this.#surface, this.#highlight.root), this.#style();
    let initial = this.#props.initialZoom ?? identityMatrix();
    this.#holder.transform = { k: initial.scaleX, x: initial.translateX, y: initial.translateY }, this.#writeTransform(), this.#hold = createKeyboardHold(this.root, () => this.#interaction), this.#tap = mountTapFocus(this.root, () => this.#interaction, "tap"), this.#mountZoom(), this.#chart = mountChartRenderer2(this.#surface, this.#options()), this.#reveal = `${this.#props.animationDuration ?? 800}|${this.#props.revealSignature ?? ""}`, this.#armReady();
  }
  #style() {
    let plan = choroplethPlan(this.#props);
    if (this.root.className = `relative w-full overflow-hidden [contain:layout_style_paint] [aspect-ratio:var(--bkm-choro-aspect)] data-bkm-zoom-enabled:cursor-grab data-bkm-zoom-enabled:touch-none ${this.#props.className ?? ""}`, this.root.toggleAttribute("data-bkm-zoom-enabled", this.#props.zoomEnabled === !0), this.root.style.setProperty("--bkm-choro-aspect", String(ratio(this.#props.aspectRatio ?? "16 / 9"))), this.root.style.setProperty("--bkm-choro-dim", String(plan.feature?.fadedOpacity ?? 0.4)), this.#resourceSvg?.remove(), this.#resourceSvg = void 0, plan.feature?.patterns !== void 0) {
      let svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), defs = document.createElementNS(svg.namespaceURI, "defs");
      svg.setAttribute("aria-hidden", "true"), svg.setAttribute("class", "h-0 absolute w-0"), defs.append(...scopePatterns(plan.feature.patterns, `${this.#state.id}-`).map(resourceElement)), svg.append(defs), this.#resourceSvg = svg, this.root.append(svg);
    }
  }
  #mountZoom() {
    let initial = this.#props.initialZoom ?? identityMatrix();
    if (this.#freeze = this.#props.zoomEnabled ? mountMouseFreeze(this.root, () => this.#interaction) : void 0, this.#props.zoomEnabled)
      this.#zoom = mountGeoZoom({
        enabled: !0,
        host: this.root,
        holder: this.#holder,
        initial,
        min: this.#props.zoomMin ?? 0.5,
        max: this.#props.zoomMax ?? 4,
        observe: (matrix, dragging) => {
          if (this.root.toggleAttribute("data-bkm-drag", dragging), this.#observe({
            _tag: "ObservedTransform",
            scale: matrix.scaleX,
            x: matrix.translateX,
            y: matrix.translateY,
            dragging
          }), this.#state.hoveredIndex !== null) {
            let feature = this.#props.data.features.at(this.#state.hoveredIndex);
            if (feature !== void 0 && !this.#geometry.visible(feature))
              this.#interaction?.setControlledFocus(null);
          }
        },
        onWheelZoom: (x, y) => {
          if (this.#state.hoveredIndex === null || this.#hold?.isHeld())
            return;
          cancelAnimationFrame(this.#wheelFrame), this.#wheelFrame = requestAnimationFrame(() => {
            this.#wheelFrame = 0;
            let under = this.#interaction?.resolvePointer(x, y);
            if (under?.point.markId === "choropleth" && under.point.datumIndex === this.#state.hoveredIndex)
              return;
            this.#interaction?.setControlledFocus(null, { source: "pointer" });
          });
        }
      });
  }
  #armReady() {
    let view = this.root.ownerDocument.defaultView;
    view?.clearTimeout(this.#readyTimer), this.root.removeAttribute("data-bkm-ready"), this.#entrance.start(this.#props);
    let ready = () => {
      this.#entrance.finish(), this.root.setAttribute("data-bkm-ready", ""), this.#observe({ _tag: "ObservedEntered" });
    };
    if ((this.#props.animationDuration ?? 800) <= 0)
      ready();
    else
      this.#readyTimer = view?.setTimeout(ready, this.#props.animationDuration ?? 800) ?? 0;
  }
  #writeTransform() {
    let { k, x, y } = this.#holder.transform;
    this.root.style.setProperty("--bkm-zk", String(k)), this.root.style.setProperty("--bkm-zx", `${x}px`), this.root.style.setProperty("--bkm-zy", `${y}px`);
  }
  #options() {
    let { feature, tooltip, graticule, margin } = choroplethPlan(this.#props);
    return {
      idPrefix: this.#state.id,
      renderer,
      definition: createDefinition({
        tooltipId: `${this.#state.id}-tooltip`,
        data: this.#props.data,
        margin,
        center: this.#props.center ?? [0, 20],
        scale: this.#props.scale,
        translate: this.#props.translate,
        holder: this.#holder,
        geometry: this.#geometry,
        patternPrefix: `${this.#state.id}-`,
        featureConfig: feature,
        graticuleConfig: graticule,
        tooltipConfig: tooltip
      }),
      aspectRatio: ratio(this.#props.aspectRatio ?? "16 / 9"),
      ariaLabel: this.#props.ariaLabel ?? "Choropleth chart",
      ...this.#props.ariaDescription === void 0 ? {} : { ariaDescription: this.#props.ariaDescription },
      onRender: ({
        scene,
        interaction
      }) => {
        if (this.#entrance.sync(this.#surface), this.#scene = scene, this.#interaction = interaction, this.#holder.renderedPoints = scene.points, this.#highlight.refresh(scene), Math.abs(this.#state.width - scene.width) > 0.5 || Math.abs(this.#state.height - scene.height) > 0.5)
          this.#observe({ _tag: "ObservedSize", width: scene.width, height: scene.height });
      },
      onFocusChange: (point) => {
        this.#hold?.onFocus(point);
        let feature = point?.markId === "choropleth";
        if (this.root.toggleAttribute("data-bkm-idle", !feature), this.root.toggleAttribute("data-hover", feature), !feature)
          this.#highlight.hide();
        else if (this.#scene !== void 0)
          this.#highlight.show(this.#scene, point.key);
        this.#observe({ _tag: "ObservedHover", index: feature ? point.datumIndex : null });
      }
    };
  }
  configure(props) {
    if (props === this.#props)
      return;
    let previous = this.#props, unchanged = sameChoroplethDrawing(previous, props), replay = this.#reveal !== `${props.animationDuration ?? 800}|${props.revealSignature ?? ""}`, zoomChanged = previous.zoomEnabled !== props.zoomEnabled || previous.zoomMin !== props.zoomMin || previous.zoomMax !== props.zoomMax;
    if (this.#props = props, this.root.className = `relative w-full overflow-hidden [contain:layout_style_paint] [aspect-ratio:var(--bkm-choro-aspect)] data-bkm-zoom-enabled:cursor-grab data-bkm-zoom-enabled:touch-none ${props.className ?? ""}`, !unchanged || replay || zoomChanged)
      this.#style();
    if (!unchanged)
      this.#chart?.update(this.#options());
    if (zoomChanged)
      this.#freeze?.(), this.#zoom?.destroy(), this.#freeze = void 0, this.#zoom = void 0, this.#mountZoom();
    if (replay)
      this.#reveal = `${props.animationDuration ?? 800}|${props.revealSignature ?? ""}`, this.#observe({ _tag: "ObservedReplay" }), this.#armReady();
  }
  update(state, inputs) {
    let prev = this.#state;
    if (this.#state = state, inputs.configure(this), this.#holder.transform.k !== state.scale || this.#holder.transform.x !== state.translateX || this.#holder.transform.y !== state.translateY)
      this.#holder.transform = { k: state.scale, x: state.translateX, y: state.translateY }, this.#writeTransform(), this.#zoom?.set({ k: state.scale, x: state.translateX, y: state.translateY });
    if (prev.hoverRevision !== state.hoverRevision) {
      let point = state.hoveredIndex === null ? null : this.#scene?.points.find((point) => point.markId === "choropleth" && point.datumIndex === state.hoveredIndex);
      if (point !== void 0)
        this.#interaction?.setControlledFocus(point, { source: "programmatic" });
    }
  }
  #release() {
    this.#entrance.clear(), this.#chart?.destroy(), this.#hold?.destroy(), this.#tap?.(), this.#freeze?.(), this.#zoom?.destroy(), this.root.ownerDocument.defaultView?.clearTimeout(this.#readyTimer), cancelAnimationFrame(this.#wheelFrame);
  }
  destroy() {
    this.#release(), this.root.remove();
  }
}

// effect-ui/charts/choropleth-engine-entry.ts
function geometry(source) {
  switch (source.type) {
    case "Point":
      return { ...source, coordinates: [...source.coordinates] };
    case "MultiPoint":
    case "LineString":
      return { ...source, coordinates: source.coordinates.map((p) => [...p]) };
    case "MultiLineString":
    case "Polygon":
      return { ...source, coordinates: source.coordinates.map((l) => l.map((p) => [...p])) };
    case "MultiPolygon":
      return {
        ...source,
        coordinates: source.coordinates.map((p) => p.map((l) => l.map((p) => [...p])))
      };
    case "GeometryCollection":
      return { type: source.type, geometries: source.geometries.map(geometry) };
  }
}
function sourceProps(props) {
  let { center, translate, initialZoom, ...rest } = props, zoom = props.transform ?? initialZoom, { step, ...graticule } = props.graticule ?? {};
  return {
    ...rest,
    ...center ? { center: [center[0], center[1]] } : {},
    ...translate ? { translate: [translate[0], translate[1]] } : {},
    ...zoom ? {
      initialZoom: {
        scaleX: zoom.scale,
        scaleY: zoom.scale,
        translateX: zoom.x,
        translateY: zoom.y,
        skewX: 0,
        skewY: 0
      }
    } : {},
    data: {
      type: "FeatureCollection",
      features: props.data.features.map((feature) => ({
        ...feature,
        properties: feature.properties === null ? {} : { ...feature.properties },
        geometry: geometry(feature.geometry)
      }))
    },
    children: [
      {
        role: "feature",
        props: {
          ...props.feature,
          ...props.feature?.colors ? {
            getFeatureColor: (_feature, index) => props.feature?.colors?.[index] ?? "var(--chart-1)"
          } : {},
          ...props.feature?.patternIds ? {
            getFeaturePattern: (_feature, index) => props.feature?.patternIds?.[index] ?? void 0
          } : {}
        }
      },
      ...props.graticule ? [
        {
          role: "graticule",
          props: {
            ...graticule,
            ...step ? { step: [step[0], step[1]] } : {}
          }
        }
      ] : [],
      ...props.tooltip ? [
        {
          role: "tooltip",
          props: {
            ...props.tooltip,
            getFeatureName: (feature, index) => {
              let value = feature.properties?.[props.tooltip?.nameKey ?? "name"];
              return typeof value === "string" ? value : `Feature ${index}`;
            },
            getFeatureValue: (feature) => {
              let value = feature.properties?.[props.tooltip?.valueKey ?? "value"];
              return typeof value === "number" ? value : void 0;
            }
          }
        }
      ] : []
    ]
  };
}
function initialState(props) {
  let zoom = props.transform ?? props.initialZoom ?? { scale: 1, x: 0, y: 0 };
  return {
    id: `${props.id}-live`,
    revision: 0,
    epoch: 1,
    mounted: !0,
    entered: !1,
    width: 0,
    height: 0,
    hoveredIndex: props.hoveredIndex ?? null,
    hoverRevision: props.hoveredIndex === void 0 ? 0 : 1,
    scale: zoom.scale,
    translateX: zoom.x,
    translateY: zoom.y,
    dragging: !1
  };
}
function choroplethScene(props) {
  let source = sourceProps(props), plan = choroplethPlan(source), zoom = props.transform ?? props.initialZoom ?? { scale: 1, x: 0, y: 0 }, holder = {
    projection: void 0,
    transform: { k: zoom.scale, x: zoom.x, y: zoom.y }
  }, runtime = createChartRuntime2();
  try {
    return runtime.render(createDefinition({
      tooltipId: `${props.id}-tooltip`,
      data: source.data,
      margin: plan.margin,
      center: source.center ?? [0, 20],
      scale: source.scale,
      translate: source.translate,
      holder,
      geometry: createGeoGeometry(holder),
      patternPrefix: `${props.id}-`,
      featureConfig: plan.feature,
      graticuleConfig: plan.graticule,
      tooltipConfig: plan.tooltip
    }), { width: 630, height: 630 / ratio2(props.aspectRatio ?? "16 / 9") });
  } finally {
    runtime.destroy();
  }
}
function ratio2(value) {
  let [width = 16, height = 9] = value.split("/").map(Number);
  return width / height;
}
function mountChoropleth(element, initial, observe) {
  element.classList.add("relative", "w-full", "ts-chart-surface"), element.dataset.bkmChart = "choropleth";
  let props = initial, source = sourceProps(props), state = initialState(props), host, destroyed = !1, scheduled = !1, surface = document.createElement("div"), tooltip = document.createElement("div");
  tooltip.id = `${state.id}-tooltip`, tooltip.className = "ts-chart-tooltip", tooltip.hidden = !0;
  let body = document.createElement("div");
  body.className = "ts-chart-tooltip__body min-w-[140px] overflow-hidden rounded-lg text-chart-tooltip-foreground shadow-lg bg-chart-tooltip-background backdrop-blur-md", tooltip.append(body), element.append(surface, tooltip);
  let paintTooltip = () => {
    let index = state.hoveredIndex;
    body.dataset.bkmTooltipBodyKey = index === null ? "none" : `feature:${index}`;
    let feature = index === null ? void 0 : props.data.features[index];
    if (!props.tooltip || !feature) {
      body.replaceChildren();
      return;
    }
    let config = props.tooltip, panel = document.createElement("div"), hasBackground = config.backgroundColor !== void 0 && config.backgroundColor.trim() !== "" && !Object.hasOwn(config.panelStyle ?? {}, "backgroundColor");
    panel.className = cn("[min-width:140px] overflow-hidden", hasBackground && "[background-color:var(--bkm-tooltip-panel-background)]", config.className ?? ""), applyChartStyle(panel, {
      ...hasBackground ? { "--bkm-tooltip-panel-background": config.backgroundColor } : {},
      ...config.panelStyle
    });
    let title = document.createElement("div");
    title.className = "[font-size:12px] [line-height:16px] [font-weight:500] [margin-bottom:8px] [text-align:left]";
    let content = document.createElement("div");
    content.className = "[min-width:140px] [padding:10px_12px] [font-size:14px]";
    let name = feature.properties?.[config.nameKey ?? "name"];
    title.textContent = typeof name === "string" ? name : `Feature ${index}`, content.append(title), panel.append(content);
    let value = feature.properties?.[config.valueKey ?? "value"];
    if (typeof value === "number") {
      let row = document.createElement("div");
      row.className = "flex items-center [justify-content:space-between] [gap:16px]";
      let group = document.createElement("span");
      group.className = "flex items-center [gap:8px]";
      let indicator = document.createElement("span");
      indicator.className = "[width:10px] [height:10px] shrink-0 [border-radius:50%] [background:var(--chart-1)]";
      let label = document.createElement("span");
      label.className = "[color:var(--chart-tooltip-muted,_var(--chart-foreground-muted))] [line-height:20px]", label.textContent = config.valueLabel ?? "Value";
      let reading = document.createElement("span");
      reading.className = "[font-variant-numeric:tabular-nums] [font-weight:500] [line-height:20px]", reading.textContent = `${config.prefix ?? ""}${new Intl.NumberFormat(config.locale ?? "en-US", { maximumFractionDigits: config.maximumFractionDigits ?? 0 }).format(value)}${config.suffix ?? ""}`, group.append(indicator, label), row.append(group, reading), content.append(row);
    }
    body.replaceChildren(panel);
  }, inputs = {
    configure: () => host?.configure(source)
  }, sync = () => {
    if (scheduled || destroyed)
      return;
    scheduled = !0, queueMicrotask(() => {
      if (scheduled = !1, !destroyed)
        paintTooltip(), host?.update(state, inputs);
    });
  }, observed = (event) => {
    switch (event._tag) {
      case "ObservedHover":
        state = { ...state, hoveredIndex: event.index }, observe({ _tag: "HoverChanged", index: event.index });
        break;
      case "ObservedTransform":
        state = {
          ...state,
          scale: event.scale,
          translateX: event.x,
          translateY: event.y,
          dragging: event.dragging
        }, observe({
          _tag: "TransformChanged",
          scale: event.scale,
          x: event.x,
          y: event.y,
          dragging: event.dragging
        });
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
    sync();
  };
  paintTooltip();
  try {
    host = new ChoroplethHost(surface, state, source, observed);
  } catch (error) {
    throw surface.remove(), tooltip.remove(), error;
  }
  if (props.hoveredIndex !== void 0)
    state = { ...state, hoverRevision: state.hoverRevision + 1 }, sync();
  return {
    update(next) {
      if (next.id !== initial.id)
        throw TypeError("Choropleth id must remain stable");
      let previous = props;
      if (props = next, source = sourceProps(props), props.hoveredIndex !== void 0 && (props.hoveredIndex !== previous.hoveredIndex || props.hoverRevision !== previous.hoverRevision))
        state = {
          ...state,
          hoveredIndex: props.hoveredIndex,
          hoverRevision: state.hoverRevision + 1
        };
      if (props.transform && (props.transformRevision !== previous.transformRevision || props.transform.scale !== previous.transform?.scale || props.transform.x !== previous.transform?.x || props.transform.y !== previous.transform?.y))
        state = {
          ...state,
          scale: props.transform.scale,
          translateX: props.transform.x,
          translateY: props.transform.y
        };
      sync();
    },
    destroy() {
      destroyed = !0, host?.destroy(), host = void 0, surface.remove(), tooltip.remove();
    }
  };
}
function choroplethProjection(props, viewport) {
  let source = sourceProps(props), context = choroplethContext(source, { ...initialState(props), ...viewport }, { hover: () => {
    return;
  }, transform: () => {
    return;
  } }, null);
  return {
    featurePaths: context.featurePaths,
    projectPoint: (point) => context.projectPoint([point[0], point[1]]),
    unprojectPoint: (point) => context.unprojectPoint?.([point[0], point[1]]) ?? null,
    featurePath: (index) => {
      let feature = source.data.features[index];
      return feature ? context.pathGenerator(feature) : void 0;
    },
    geometryPath: (input) => context.rawPathGenerator(geometry(input))
  };
}
export {
  choroplethProjection,
  choroplethScene,
  mountChoropleth
};
