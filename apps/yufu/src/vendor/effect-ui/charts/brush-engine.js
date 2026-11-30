// Built from shared Bklit TypeScript geometry, drawing and scoped lifecycles. MIT; see NOTICE.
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

// effect-ui/charts/brush-engine-entry.ts
import { DateTime as DateTime9 } from "effect";
import { createChartRuntime } from "@tanstack/charts";
import { mountChartRenderer } from "@tanstack/charts/renderer";
import { motion } from "@tanstack/charts/motion";

// effect-ui/chart-core/cartesian/guide-band-interaction.ts
import { dot } from "@tanstack/charts";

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

// effect-ui/chart-core/cartesian/build-state.ts
import { decorative } from "@tanstack/charts/mark/decorative";
var pushDecorative = (marks, mark) => {
  marks.push(decorative(mark));
}, keyAttr = (value) => value.replaceAll(/["\\\n]/g, String.raw`\$&`), yScaleForAxis = (value) => {
  let id = axisId(value);
  return { yScale: id === DEFAULT_Y_AXIS_ID ? "y" : `y:${id}` };
}, yScaleOf = (series) => yScaleForAxis(series.yAxisId);

// effect-ui/chart-core/cartesian/guide-band-interaction.ts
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

// effect-ui/chart-core/cartesian/guide-resources.ts
var guideResourceId = (key) => `bklit-${Array.from(key, (character) => (character.codePointAt(0) ?? 0).toString(16)).join("-")}`;
function guidePaintResource(svg) {
  let signature = "", document = svg.ownerDocument, root = document.createElementNS("http://www.w3.org/2000/svg", "defs"), style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  svg.append(root, style);
  let create = (node) => {
    let element = document.createElementNS("http://www.w3.org/2000/svg", node.tag);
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
import { decorative as decorative2 } from "@tanstack/charts/mark/decorative";
import { scaleLinear } from "d3-scale";

// effect-ui/chart-core/cartesian/guide-date-ranges.ts
import { DateTime as DateTime3, Option } from "effect";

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
    return DateTime3.make(value).pipe(Option.map(DateTime3.toDateUtc), Option.getOrNull);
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
  let x = scaleLinear().domain(context.xDomain.map((d) => d.getTime())).range([0, context.width]), nodes = [], dates = (dateKey) => context.data.map((row) => toValidDate(row[dateKey ?? detectDateKey(context.data[0]) ?? "date"]));
  for (let [index, layer] of layers.entries()) {
    let key = `${context.id}:guide:${layer.kind}:${index}`;
    if (layer.kind === "band" && placement === "under" && context.categories === void 0) {
      let props = layer.props, y = scaleLinear().domain(context.yDomains.get(axisId(props.yAxisId)) ?? [0, 100]).range([context.height, 0]);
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
      let props = layer.props, y = scaleLinear().domain(context.yDomains.get(axisId(props.yAxisId)) ?? [0, 100]).range([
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
  return nodes.map((node) => decorative2(createMark(() => ({ id: node.key, channels: {}, render: () => ({ nodes: [node], points: [] }) }), (motion) => motion.phase === "update" && node.key.includes(":trendLine:") && !node.className?.includes("bklit-guide-static") ? { transition: { type: "tween", duration: 500, easing: "ease-in-out" } } : !1)));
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

// effect-ui/chart-core/cartesian/domains.ts
import { scaleLinear as scaleLinear2 } from "d3-scale";
import { flow, Option as Option2, Schema } from "effect";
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
}, finiteNumber = flow(Schema.decodeUnknownOption(Schema.Finite), Option2.getOrElse(() => Number.NaN)), toNumber = flow(Number, finiteNumber), seriesValueOf = (kind) => kind === "line" ? toNumber : finiteNumber;

// effect-ui/chart-core/cartesian/projection-marks.ts
import { constVoid } from "effect/Function";
import { lineY, dot as dot2 } from "@tanstack/charts";
import { decorative as decorative3 } from "@tanstack/charts/mark/decorative";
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
    let mark = lineY(visibleTail(props, context.xDomain, context.innerWidth), {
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
    return [decorative3(context.wrap(mark, `p${projectionIndex}`))];
  });
}
function terminalMarker(props, index, last, x) {
  let radius = props.radius ?? 5, strokeWidth = props.strokeWidth ?? 1.5, xy = {
    ...yScaleForAxis(props.yAxisId),
    x,
    y: (row) => Number(row[props.dataKey])
  }, ring = decorative3(dot2([last], {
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
    decorative3(dot2([last], {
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
import { scaleLinear as scaleLinear3, scaleUtc } from "d3-scale";

// effect-ui/chart-core/cartesian/grid-guides.ts
import { ruleX, ruleY } from "@tanstack/charts/rule";
import { decorative as decorative4 } from "@tanstack/charts/mark/decorative";
import { createMark as createMark2 } from "@tanstack/charts";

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
    marks.push(decorative4(sourceGridMark(ruleY(rowValues, {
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
    decorative4(ruleY(values, {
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
    decorative4(sourceGridMark(ruleX(withoutEdges(scale.ticks(grid.numTicksColumns ?? DEFAULT_COLUMN_TICKS), grid.hideVerticalEdgeLines === !0), {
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

// effect-ui/chart-core/cartesian/time-series-scales.ts
var axisFormat = function(axis) {
  return axis.formatValue ?? ((value) => axis.formatLargeNumbers !== !1 && Math.abs(value) >= 1000 ? `${(value / 1000).toFixed(0)}k` : String(value));
};
function timeSeriesYScales(domains, axes, rowGuides, grid) {
  let scales = {}, primaryY;
  for (let [id, domain] of domains) {
    let axis = axes.find((child) => axisId(child.yAxisId) === id), primary = id === DEFAULT_Y_AXIS_ID, ticks = { count: primary ? rowGuides.count : axis?.numTicks ?? 5, size: 0 }, scale = {
      scale: scaleLinear3().domain(domain),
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
  let base = { scale: scaleUtc().domain(domain), grid: !1 };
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
import { Predicate } from "effect";
import { createMark as createMark3 } from "@tanstack/charts";
import { decorative as decorative5 } from "@tanstack/charts/mark/decorative";
var groupMarkerItems = function(items) {
  let byDate = /* @__PURE__ */ new Map;
  for (let item of items) {
    let date = Predicate.isNumber(item.date) ? item.date : item.date.getTime(), group = byDate.get(date) ?? [];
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
    text: Predicate.isString(v) || Predicate.isNumber(v) ? String(v) : "",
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
  return decorative5(createMark3(() => ({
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

// effect-ui/chart-core/cartesian/reference-area.ts
import { DateTime as DateTime5, Predicate as Predicate2 } from "effect";
import { createMark as createMark4, lineY as lineY2, rect } from "@tanstack/charts";
import { text } from "@tanstack/charts/text";
import { decorative as decorative6 } from "@tanstack/charts/mark/decorative";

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
  return decorative6(createMark4(() => ({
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
    decorative6(rect([props], {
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
      return decorative6(lineY2([x1, x2], dash === void 0 ? options : { ...options, strokeDasharray: dash }));
    })
  ], label = props.label === void 0 ? [] : [
    decorative6(text([props.label], {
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
      mid: DateTime5.toDateUtc(DateTime5.makeUnsafe((x1.getTime() + x2.getTime()) / 2)),
      size: props.markerSize ?? 6,
      fill: props.markerColor ?? "var(--chart-1)",
      yScaleId: axis.yScale,
      top,
      bottom
    })
  ];
}

// effect-ui/chart-core/cartesian/skeleton.ts
import { DateTime as DateTime6, Schema as Schema2 } from "effect";
var generateChartSkeletonData = function(options = {}) {
  let key = options.dataKey ?? "value", baseDate = options.baseDate ?? DateTime6.toDateUtc(DateTime6.makeUnsafe("2025-01-01"));
  return Array.from({ length: options.pointCount ?? 7 }, (_, index) => {
    let date = DateTime6.toDateUtc(DateTime6.makeUnsafe(baseDate.getTime()));
    return date.setDate(baseDate.getDate() + index), { date, [key]: Math.round(110 + Math.sin(index * 1.15) * 36 + index * 9) };
  });
}, SkeletonRow = Schema2.Struct({ date: Schema2.DateFromString, value: Schema2.Finite });

// effect-ui/chart-core/cartesian/background.ts
import { createMark as createMark5 } from "@tanstack/charts";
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
    createMark5(() => ({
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
import { rect as rect2, ruleX as ruleX2 } from "@tanstack/charts";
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
  }), decorative7(rect2([xDomain[0]], {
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
    decorative7(rect2([xDomain], {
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

// effect-ui/chart-core/cartesian/definition.ts
import { Predicate as Predicate3, DateTime as DateTime7 } from "effect";
import { defineChart, areaY as importedArea, lineY as importedLine } from "@tanstack/charts";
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

// effect-ui/chart-core/cartesian/definition.ts
import { scaleLinear as scaleLinear4, scaleTime, scaleUtc as scaleUtc2 } from "d3-scale";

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

// effect-ui/chart-core/cartesian/series-marks.ts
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
    date(first === last ? first - 43200000 : first),
    date(first === last ? last + 43200000 : last)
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
    let primaryAxis = yAxes.find((axis) => axisId(axis.yAxisId) === DEFAULT_Y_AXIS_ID), primaryDomain = yDomains.get(DEFAULT_Y_AXIS_ID) ?? [0, 100], rowGuides = gridRowGuides(grid, scaleLinear4().domain(primaryDomain), primaryAxis !== void 0, primaryAxis?.numTicks), wrap = createTimeSeriesWrap(options, plotSize, margin), guideResources = { nodes: [], css: [] }, plot = {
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
        tickTimes: "values" in ticks ? ticks.values.map((value) => value.getTime()) : scaleUtc2().domain(xDomain).ticks(ticks.count).map((value) => value.getTime()),
        hover: {
          dim: state.hoverDim,
          highlights: state.hoverHighlights,
          pl: state.plRules,
          times: rows.map((row) => options.x(row).getTime()),
          plSigns: rows.map((row) => {
            let item = series.find((candidate) => candidate.profitLoss !== void 0), value = item === void 0 ? void 0 : row[item.dataKey];
            if (!Predicate3.isNumber(value))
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
        y: primaryY ?? { scale: scaleLinear4().domain([0, 100]), axis: !1 }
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
  return defineChart({ chart }, chartOptions);
}, date = (milliseconds) => DateTime7.toDateUtc(DateTime7.makeUnsafe(milliseconds)), emptySkeletonRows = (length, enabled, key) => length === 0 && enabled === !0 ? generateChartSkeletonData({ dataKey: key ?? "value" }) : [];

// effect-ui/charts/brush-control.ts
import { Schema as Schema3 } from "effect";
import { scaleLinear as scaleLinear5 } from "@tanstack/charts/scales/linear";
import { brushX } from "@tanstack/charts/interaction/brush";
var brushControl = function(range, observe) {
  let control = brushX({
    range: {
      value: range,
      onChange: (value, context) => {
        observe(value, context.reason.type);
      }
    },
    keyboard: !1,
    handleSize: 8,
    handleStyle: { fill: "transparent", fillOpacity: 0 },
    selectionStyle: {
      fill: "transparent",
      fillOpacity: 0.12,
      stroke: "var(--chart-brush-border)"
    }
  });
  return {
    id: control.id,
    resolve: (context) => {
      let { x } = context.scales, start = Number(x?.domain[0]), end = Number(x?.domain.at(-1));
      if (x === void 0 || !Number.isFinite(start) || !Number.isFinite(end))
        throw TypeError("Brush requires a finite time domain");
      let scale = scaleLinear5().domain([start, end]).range([context.chart.x, context.chart.x + context.chart.width]);
      return control.resolve({
        ...context,
        scales: {
          ...context.scales,
          x: {
            id: x.id,
            type: "linear",
            domain: [start, end],
            map: (value) => {
              if (!Schema3.is(Schema3.Finite)(value))
                throw TypeError("Brush local values must be numeric milliseconds");
              let position = scale(value);
              if (position === void 0)
                throw TypeError("Brush cannot map this time");
              return position;
            },
            invert: (position) => scale.invert(position),
            ticks: [],
            bandwidth: 0
          }
        }
      });
    }
  };
};

// effect-ui/charts/brush-props.ts
import { Schema as Schema6 } from "effect";

// effect-ui/charts/time-series-props.ts
import { Schema as Schema5 } from "effect";

// effect-ui/charts/guide-props.ts
import { Schema as Schema4 } from "effect";
var number = Schema4.optionalKey(Schema4.Finite), string = Schema4.optionalKey(Schema4.String), boolean = Schema4.optionalKey(Schema4.Boolean), axis = Schema4.optionalKey(Schema4.Union([Schema4.String, Schema4.Finite])), fade = Schema4.Union([
  Schema4.Boolean,
  Schema4.Literals(["left", "right"]),
  Schema4.Struct({ top: boolean, right: boolean, bottom: boolean, left: boolean })
]), GuidePattern = Schema4.Literals([
  "none",
  "vertical",
  "vertical-dense",
  "horizontal",
  "horizontal-dense",
  "diagonal-up",
  "diagonal-up-sparse",
  "diagonal-down",
  "diagonal-down-sparse",
  "grid",
  "vertical-dashed",
  "horizontal-dashed",
  "horizontal-dashed-dense",
  "grid-dashed",
  "grid-dotted",
  "dots",
  "dots-sparse",
  "diagonal-dots-up",
  "diagonal-dots-up-sparse",
  "diagonal-dots-down",
  "diagonal-dots-down-sparse",
  "circles-dense",
  "circles",
  "circles-sparse",
  "blocks",
  "checkerboard-xs",
  "checkerboard-sm",
  "checkerboard",
  "checkerboard-lg",
  "checkerboard-inset",
  "diagonal",
  "cross",
  "accent"
]), patternFields = {
  pattern: Schema4.optionalKey(GuidePattern),
  patternScale: number,
  patternStrokeWidth: number
}, BandStroke = Schema4.Struct({
  stroke: string,
  strokeWidth: number,
  strokeDasharray: string,
  strokeOpacity: number
}), Band = Schema4.Struct({
  upperKey: Schema4.String,
  lowerKey: Schema4.String,
  yAxisId: axis,
  label: string,
  showInTooltip: boolean,
  curve: Schema4.optionalKey(Schema4.Literals(["natural", "linear", "monotone"])),
  fill: string,
  fillType: Schema4.optionalKey(Schema4.Literals(["solid", "gradient", "pattern"])),
  fillOpacity: number,
  negativeFill: string,
  gradientToOpacity: number,
  ...patternFields,
  patternColor: string,
  patternOpacity: number,
  stroke: string,
  strokeWidth: number,
  strokeDasharray: string,
  strokeOpacity: number,
  upperStroke: Schema4.optionalKey(Schema4.Union([Schema4.Literal(!1), BandStroke])),
  lowerStroke: Schema4.optionalKey(Schema4.Union([Schema4.Literal(!1), BandStroke])),
  fadeEdges: Schema4.optionalKey(fade),
  fadeSize: number,
  className: string
}), Weekends = Schema4.Struct({
  weekendDays: Schema4.optionalKey(Schema4.Array(Schema4.Int.check(Schema4.isBetween({ minimum: 0, maximum: 6 })))),
  fillType: Schema4.optionalKey(Schema4.Literals(["pattern", "solid"])),
  fill: string,
  fillOpacity: number,
  ...patternFields,
  align: Schema4.optionalKey(Schema4.Literals(["auto", "calendar", "centered"])),
  utc: boolean,
  minDayWidth: number,
  dateKey: string,
  className: string
}), Deadline = Schema4.Struct({
  date: Schema4.Finite,
  endDate: number,
  color: string,
  fillType: Schema4.optionalKey(Schema4.Literals(["pattern", "gradient", "solid", "none"])),
  fillOpacity: number,
  gradientToOpacity: number,
  ...patternFields,
  fade: boolean,
  fadeLength: number,
  showLine: boolean,
  stroke: string,
  strokeWidth: number,
  strokeDasharray: string,
  strokeOpacity: number,
  label: string,
  labelPosition: Schema4.optionalKey(Schema4.Literals(["top", "bottom"])),
  labelColor: string,
  dateKey: string,
  className: string
}), TrendLine = Schema4.Struct({
  dataKey: Schema4.String,
  stroke: string,
  strokeWidth: number,
  strokeStyle: Schema4.optionalKey(Schema4.Literals(["solid", "dashed", "gradient"])),
  strokeDasharray: string,
  gradientStart: string,
  gradientEnd: string,
  fadeEdges: Schema4.optionalKey(Schema4.Union([Schema4.Boolean, Schema4.Literals(["left", "right"])])),
  fadeEdgesLength: number,
  opacity: number,
  yAxisId: axis,
  animate: boolean,
  className: string
});

// effect-ui/charts/time-series-format.ts
import { DateTime as DateTime8 } from "effect";
var resolvedSeries = (props) => props.series ?? [
  { dataKey: "value", kind: props.kind, color: props.color ?? "var(--chart-1, #6366f1)" }
], number2 = new Intl.NumberFormat("en", { maximumFractionDigits: 2 }), currency = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2
}), formatTimeSeriesValue = (value, unit = "number") => typeof value !== "number" || !Number.isFinite(value) ? "Unknown" : unit === "currency" ? currency.format(value) : `${number2.format(value)}${unit === "percent" ? "%" : ""}`, seriesUnit = (props, series) => {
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

// effect-ui/charts/time-series-props.ts
var number3 = Schema5.optionalKey(Schema5.Finite), string2 = Schema5.optionalKey(Schema5.String), boolean2 = Schema5.optionalKey(Schema5.Boolean), axisId2 = Schema5.optionalKey(Schema5.Union([Schema5.String, Schema5.Finite])), domain = Schema5.optionalKey(Schema5.Tuple([Schema5.Finite, Schema5.Finite])), ChartPoint = Schema5.StructWithRest(Schema5.Struct({
  date: Schema5.Finite,
  category: string2,
  detail: string2
}), [Schema5.Record(Schema5.String, Schema5.Union([Schema5.Finite, Schema5.String, Schema5.Null]))]), TimeSeriesUnit = Schema5.Literals([
  "number",
  "percent",
  "currency",
  "credits",
  "tokens",
  "users",
  "requests",
  "creditsPerUser"
]), unit = Schema5.optionalKey(TimeSeriesUnit), TimeSeriesDefinition = Schema5.Struct({
  dataKey: Schema5.String,
  label: string2,
  kind: Schema5.Literals(["line", "area"]),
  color: string2,
  fill: string2,
  fillOpacity: number3,
  strokeWidth: number3,
  showMarkers: boolean2,
  showHighlight: boolean2,
  fadeEdges: Schema5.optionalKey(Schema5.Union([Schema5.Boolean, Schema5.Literals(["left", "right"])])),
  yAxisId: axisId2,
  unit,
  showLine: boolean2,
  gradientToOpacity: number3,
  gradientSpan: number3,
  dashFromIndex: Schema5.optionalKey(Schema5.Natural),
  dashArray: string2,
  markers: Schema5.optionalKey(Schema5.Struct({
    radius: number3,
    fill: string2,
    stroke: string2,
    strokeWidth: number3,
    ringGap: number3
  })),
  loadingStyle: Schema5.optionalKey(Schema5.Literals(["pulse", "sweep"]))
}), TimeSeriesYAxis = Schema5.Struct({
  yAxisId: axisId2,
  orientation: Schema5.optionalKey(Schema5.Literals(["left", "right"])),
  domain,
  unit,
  numTicks: number3,
  formatLargeNumbers: boolean2
}), TimeSeriesReferenceArea = Schema5.Struct({
  y1: number3,
  y2: number3,
  x1: number3,
  x2: number3,
  yAxisId: axisId2,
  fill: string2,
  fillOpacity: number3,
  stroke: string2,
  strokeWidth: number3,
  strokeStyle: Schema5.optionalKey(Schema5.Literals(["solid", "dashed"])),
  strokeDasharray: string2,
  fadeEdges: boolean2,
  showMarkers: boolean2,
  markerColor: string2,
  markerSize: number3,
  label: string2,
  axisLabelColor: string2
}), TimeSeriesTooltipRow = Schema5.Struct({
  label: string2,
  labelDataKey: string2,
  color: string2,
  colorDataKey: string2,
  dataKey: string2,
  value: Schema5.optionalKey(Schema5.Union([Schema5.String, Schema5.Finite])),
  unit,
  hideIfMissing: boolean2
}), TimeSeriesTooltip = Schema5.Struct({
  titleDataKey: string2,
  detailDataKey: string2,
  includeDetail: boolean2,
  rows: Schema5.optionalKey(Schema5.Array(TimeSeriesTooltipRow)),
  showDatePill: boolean2,
  showCrosshair: boolean2,
  showDots: boolean2,
  dotSize: number3,
  dotStrokeWidth: number3,
  backgroundColor: string2,
  className: string2,
  indicatorColorDataKey: string2
}), TimeSeriesEventMarker = Schema5.Struct({
  date: Schema5.Finite,
  icon: Schema5.String,
  title: Schema5.String,
  description: string2,
  color: string2,
  href: Schema5.optionalKey(Schema5.TemplateLiteral([Schema5.Literals(["https://", "http://", "/", "#"]), Schema5.String])),
  target: Schema5.optionalKey(Schema5.Literals(["_blank", "_self"]))
}), TimeSeriesEventMarkers = Schema5.Struct({
  items: Schema5.Array(TimeSeriesEventMarker),
  size: Schema5.optionalKey(Schema5.Finite.check(Schema5.isGreaterThan(0))),
  showLines: boolean2,
  maxFanned: Schema5.optionalKey(Schema5.Natural)
}), TimeSeriesPattern = Schema5.Struct({
  dataKey: Schema5.String,
  patternPreset: Schema5.optionalKey(Schema5.Literals(["diagonal", "horizontal", "vertical", "dots"])),
  patternColor: string2
}), TimeSeriesProjection = Schema5.Struct({
  data: Schema5.Array(Schema5.Struct({ date: Schema5.Finite, value: Schema5.Finite })),
  yAxisId: axisId2,
  stroke: string2,
  strokeStyle: Schema5.optionalKey(Schema5.Literals(["solid", "gradient"])),
  gradientStart: string2,
  gradientEnd: string2,
  strokeWidth: number3,
  curveKind: Schema5.optionalKey(Schema5.Literals(["linear", "bezier"])),
  strokeDasharray: string2,
  showEndMarker: boolean2
}), TimeSeriesTerminalMarker = Schema5.Struct({
  dataKey: Schema5.String,
  yAxisId: axisId2,
  fill: string2,
  radius: number3,
  ringGap: number3,
  stroke: string2,
  strokeWidth: number3
}), TimeSeriesSelection = Schema5.Struct({
  startIndex: Schema5.Natural,
  endIndex: Schema5.Natural
}), TimeSeriesProfitLoss = Schema5.Struct({
  dataKey: Schema5.String,
  positiveColor: string2,
  negativeColor: string2,
  strokeWidth: number3,
  fadeEdges: boolean2
}), TimeSeriesProps = Schema5.Struct({
  id: Schema5.String,
  data: Schema5.Array(ChartPoint),
  kind: Schema5.Literals(["line", "area"]),
  ariaLabel: Schema5.String,
  ariaDescription: string2,
  fallbackTableRowLimit: Schema5.optionalKey(Schema5.Natural),
  color: string2,
  width: number3,
  responsive: boolean2,
  aspectRatio: Schema5.optionalKey(Schema5.Finite.check(Schema5.isGreaterThan(0))),
  height: number3,
  series: Schema5.optionalKey(Schema5.Array(TimeSeriesDefinition)),
  xDataKey: string2,
  xDomain: domain,
  yDomain: domain,
  yAxes: Schema5.optionalKey(Schema5.Array(TimeSeriesYAxis)),
  xAxis: Schema5.optionalKey(Schema5.Struct({
    numTicks: number3,
    tickMode: Schema5.optionalKey(Schema5.Literals(["domain", "data"]))
  })),
  unit,
  secondaryUnit: unit,
  bands: Schema5.optionalKey(Schema5.Array(Band)),
  weekends: Schema5.optionalKey(Schema5.Array(Weekends)),
  deadlines: Schema5.optionalKey(Schema5.Array(Deadline)),
  trendLines: Schema5.optionalKey(Schema5.Array(TrendLine)),
  referenceAreas: Schema5.optionalKey(Schema5.Array(TimeSeriesReferenceArea)),
  tooltip: Schema5.optionalKey(TimeSeriesTooltip),
  margin: Schema5.optionalKey(Schema5.Struct({ top: number3, right: number3, bottom: number3, left: number3 })),
  status: Schema5.optionalKey(Schema5.Literals(["ready", "loading"])),
  loadingLabel: string2,
  eventMarkers: Schema5.optionalKey(TimeSeriesEventMarkers),
  patternAreas: Schema5.optionalKey(Schema5.Array(TimeSeriesPattern)),
  projectionLines: Schema5.optionalKey(Schema5.Array(TimeSeriesProjection)),
  terminalMarkers: Schema5.optionalKey(Schema5.Array(TimeSeriesTerminalMarker)),
  segmentSelection: boolean2,
  profitLossLines: Schema5.optionalKey(Schema5.Array(TimeSeriesProfitLoss)),
  profitLossLegendIndex: Schema5.optionalKey(Schema5.NullOr(Schema5.Literals([0, 1]))),
  grid: Schema5.optionalKey(Schema5.Struct({
    horizontal: boolean2,
    highlightRowValues: Schema5.optionalKey(Schema5.Array(Schema5.Finite)),
    highlightRowStroke: string2,
    highlightRowStrokeDasharray: string2,
    highlightRowStrokeOpacity: number3
  })),
  legendHoveredIndex: Schema5.optionalKey(Schema5.NullOr(Schema5.Natural)),
  animationDuration: number3,
  yDomainTween: boolean2,
  yDomainTweenDuration: number3,
  revealSignature: string2
});
var TimeSeriesPhase = Schema5.Literals([
  "loading",
  "exiting",
  "gridTweenReady",
  "revealing",
  "ready",
  "exitingReady",
  "gridTweenLoading",
  "revealingLoading"
]), TimeSeriesFact = Schema5.Struct({
  index: Schema5.NullOr(Schema5.Int),
  selection: Schema5.optionalKey(Schema5.NullOr(TimeSeriesSelection)),
  phase: TimeSeriesPhase
});

// effect-ui/charts/brush-props.ts
var BrushRange = Schema6.Struct({ start: Schema6.Finite, end: Schema6.Finite }), BrushFact = Schema6.Struct({
  range: BrushRange,
  kind: Schema6.Literals(["preview", "commit", "keyboard", "cancel"])
}), BrushProps = Schema6.Struct({
  id: Schema6.String,
  data: Schema6.Array(ChartPoint),
  dataKey: Schema6.String,
  selection: Schema6.NullOr(BrushRange),
  ariaLabel: Schema6.String,
  width: Schema6.optionalKey(Schema6.Finite),
  responsive: Schema6.optionalKey(Schema6.Boolean),
  line: Schema6.optionalKey(Schema6.Struct({ horizontalInset: Schema6.optionalKey(Schema6.Finite) })),
  height: Schema6.optionalKey(Schema6.Finite),
  color: Schema6.optionalKey(Schema6.String)
}), brushExtent = (props) => {
  let dates = props.data.map((row) => row.date);
  return dates.length === 0 ? { start: 0, end: 1 } : { start: Math.min(...dates), end: Math.max(...dates) };
}, brushRange = (props) => {
  let extent = brushExtent(props);
  if (props.selection === null || props.selection.start >= props.selection.end)
    return extent;
  return {
    start: Math.max(extent.start, Math.min(props.selection.start, extent.end)),
    end: Math.max(extent.start, Math.min(props.selection.end, extent.end))
  };
};
function brushMargins(props) {
  let inset = props.line?.horizontalInset ?? 8;
  return { top: 4, right: inset, bottom: props.line === void 0 ? 22 : 4, left: inset };
}

// effect-ui/charts/brush-engine-entry.ts
var definition = (props, onBuilt) => buildTimeSeriesDefinition(props.data, {
  id: props.id,
  x: (row) => DateTime9.toDateUtc(DateTime9.makeUnsafe(row.date)),
  children: props.line === void 0 ? [
    {
      kind: "area",
      props: {
        dataKey: props.dataKey,
        stroke: props.color ?? "var(--chart-1)",
        fill: props.color ?? "var(--chart-1)",
        fillOpacity: 0.2
      }
    },
    { kind: "xAxis", props: { numTicks: 4 } }
  ] : [
    {
      kind: "line",
      props: {
        dataKey: props.dataKey,
        stroke: props.color ?? "var(--chart-1)",
        strokeWidth: 2,
        fadeEdges: !0,
        animate: !1,
        showHighlight: !1
      }
    }
  ],
  margin: brushMargins(props),
  ...onBuilt === void 0 ? {} : { onBuilt }
}), brushFrame = (props) => {
  let runtime = createChartRuntime(), guideResources = { nodes: [], css: [] };
  try {
    return { scene: runtime.render(definition(props, (snapshot) => {
      if (snapshot.guideResources !== void 0)
        guideResources = snapshot.guideResources;
    }), { width: props.width ?? 640, height: props.height ?? 90 }), guideResources };
  } finally {
    runtime.destroy();
  }
}, mountBrush = (element, initial, observe) => {
  let props = initial, disposed = !1, range = brushRange(props), generation = 0, redraw = () => {}, paint = element.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "svg");
  paint.setAttribute("width", "0"), paint.setAttribute("height", "0"), paint.setAttribute("aria-hidden", "true"), paint.style.position = "absolute";
  let drawGuides = guidePaintResource(paint), options = () => {
    let current = ++generation, guideResources, chart = definition({ ...props, id: `${props.id}-live` }, (snapshot) => {
      guideResources = snapshot.guideResources;
      let { margin, innerWidth, innerHeight, domains } = snapshot, start = Number(domains.x[0]), span = Number(domains.x[1]) - start, x0 = span <= 0 ? 0 : Math.max(0, Math.min(innerWidth, (range.start - start) / span * innerWidth)), x1 = span <= 0 ? innerWidth : Math.max(0, Math.min(innerWidth, (range.end - start) / span * innerWidth));
      for (let [key, value] of Object.entries({
        ml: margin.left,
        mt: margin.top,
        w: innerWidth,
        h: innerHeight,
        x0,
        x1
      }))
        element.style.setProperty(`--bkm-brush-${key}`, `${value}px`);
    });
    return {
      definition: {
        ...chart,
        controls: [
          ...chart.controls ?? [],
          brushControl(range, (next, kind) => {
            if (disposed || current !== generation)
              return;
            if (range = next, observe({
              range: brushRange({ ...props, selection: next }),
              kind: kind === "preview" ? "preview" : kind === "cancel" ? "cancel" : "commit"
            }), kind !== "preview")
              queueMicrotask(() => {
                if (!disposed)
                  range = brushRange(props), redraw();
              });
          })
        ],
        pointer: !1,
        keyboard: !1
      },
      idPrefix: `${props.id}-live`,
      ariaLabel: props.ariaLabel,
      tabIndex: -1,
      ...plotHostSize(props, 90),
      onRender: () => {
        if (!guideResources?.nodes.length) {
          paint.remove();
          return;
        }
        if (drawGuides(guideResources), paint.parentElement !== element)
          element.append(paint);
      }
    };
  };
  element.dataset.bkmChart = "area", element.style.position = "relative", Object.assign(element.style, plotStyle(props, 90));
  let renderer = motion({ initial: !1 }), host = mountChartRenderer(element, { ...options(), renderer });
  return redraw = () => host.update({ ...options(), renderer }), {
    update(next) {
      props = next, range = brushRange(next), Object.assign(element.style, plotStyle(props, 90)), host.update({ ...options(), renderer });
    },
    destroy() {
      disposed = !0, generation++, host.destroy(), paint.remove();
    }
  };
};
export {
  brushFrame,
  mountBrush
};
