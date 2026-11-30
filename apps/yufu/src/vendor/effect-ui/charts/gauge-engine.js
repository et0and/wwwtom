// Built from shared Bklit TypeScript geometry, drawing and scoped lifecycles. MIT; see NOTICE.
// effect-ui/chart-core/gauge/host.ts
import { mountChartRenderer } from "@tanstack/charts/renderer";

// effect-ui/chart-core/gauge/definition.ts
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { defineChart } from "@tanstack/charts/scene";
import { areaX } from "@tanstack/charts/area-x";
import { motion } from "@tanstack/charts/motion";

// effect-ui/chart-core/gauge/notches.ts
var DEFAULT_ACTIVE_GRADIENT = ["var(--chart-1)", "var(--chart-5)"], DEG = Math.PI / 180, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), parseHex = (hex) => {
  let matched = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/iu.exec(hex.trim())?.[1];
  if (matched === void 0)
    return null;
  let h = matched.length === 3 ? matched.replaceAll(/./gu, (c) => c + c) : matched;
  return [
    Number.parseInt(h.slice(0, 2), 16),
    Number.parseInt(h.slice(2, 4), 16),
    Number.parseInt(h.slice(4, 6), 16)
  ];
}, mixColor = (a, b, t) => {
  let pa = parseHex(a), pb = parseHex(b);
  if (pa && pb)
    return `rgb(${pa.map((c, i) => Math.round(c + ((pb[i] ?? c) - c) * t)).join(",")})`;
  return `color-mix(in oklab, ${a} ${Math.round((1 - t) * 100)}%, ${b})`;
}, nonEmpty = (v) => v !== void 0 && v !== "", activeColor = (o, ag, t) => {
  if (nonEmpty(o.activeFill))
    return o.activeFill;
  if (o.useGradient && o.activeGradient === void 0 && nonEmpty(o.themeGradientPaint))
    return o.themeGradientPaint;
  return o.useGradient ? mixColor(ag[0], ag[1], t) : "var(--chart-1)";
}, trackColor = (o, ig, t) => {
  if (nonEmpty(o.inactiveFill))
    return o.inactiveFill;
  if (o.useGradient) {
    if (o.activeGradient !== void 0)
      return mixColor(ig[0], ig[1], t);
    if (o.linear)
      return "var(--chart-1)";
  }
  return o.linear ? "var(--chart-background)" : "var(--bkm-border)";
}, fills = (index, o) => {
  let t = index / (o.total > 1 ? o.total - 1 : 1), ag = o.activeGradient ?? DEFAULT_ACTIVE_GRADIENT, ig = o.inactiveGradient ?? ag;
  return { activeFill: activeColor(o, ag, t), trackFill: trackColor(o, ig, t) };
}, arcNotches = (o) => {
  let totalAngle = o.endAngle - o.startAngle, notchAngle = o.total > 0 ? totalAngle * (1 - o.spacing / 100) / o.total : 0, gap = totalAngle * (o.spacing / 100) / (o.total - 1 > 0 ? o.total - 1 : 1), activeCount = Math.round(o.value / 100 * o.total);
  return Array.from({ length: o.total }, (_, i) => {
    let center = o.startAngle + i * (notchAngle + gap) + notchAngle / 2, half = notchAngle * 0.8 / 2;
    return {
      active: i < activeCount,
      endAngle: (center + half + 90) * DEG,
      index: i,
      startAngle: (center - half + 90) * DEG,
      x1: 0,
      x2: 0,
      y1: 0,
      y2: 0,
      ...fills(i, o)
    };
  });
}, linearNotches = (o) => {
  let slot = o.total > 0 ? o.width * (1 - o.spacing / 100) / o.total : 0, gap = o.width * (o.spacing / 100) / (o.total - 1 > 0 ? o.total - 1 : 1), half = slot * (clamp(o.notchWidthPercent, 10, 100) / 100) / 2, halfHeight = o.height / 2 * (clamp(o.notchLengthPercent, 5, 100) / 100), activeCount = Math.round(o.value / 100 * o.total);
  return Array.from({ length: o.total }, (_, i) => {
    let cx = i * (slot + gap) + slot / 2;
    return {
      active: i < activeCount,
      endAngle: 0,
      index: i,
      startAngle: 0,
      x1: cx - half,
      x2: cx + half,
      y1: o.height / 2 - halfHeight,
      y2: o.height / 2 + halfHeight,
      ...fills(i, o)
    };
  });
}, clampStagger = (scale) => clamp(scale, 0.25, 2.5), round = (v) => Math.round(v * 1000) / 1000, vertices = (row, points) => points.map(([px, py]) => {
  let x = round(px), y = round(py);
  return { ...row, x1: x, x2: x, y1: y, y2: y };
}), taperedLinearVertices = (rows, ratio) => rows.flatMap((r) => {
  let cx = (r.x1 + r.x2) / 2, inner = (r.x2 - r.x1) / 2 * ratio;
  return vertices(r, [
    [r.x1, r.y1],
    [r.x2, r.y1],
    [cx + inner, r.y2],
    [cx - inner, r.y2]
  ]);
}), rectLinearVertices = (rows) => rows.flatMap((r) => vertices(r, [
  [r.x1, r.y1],
  [r.x2, r.y1],
  [r.x2, r.y2],
  [r.x1, r.y2]
])), arcPolygonVertices = (o) => {
  let size = Math.min(o.width, o.height), outer = size * 0.42, length = (outer - size * 0.28) * (clamp(o.notchLengthPercent, 5, 100) / 100);
  return arcNotches(o).flatMap((r) => {
    let mid = (r.startAngle + r.endAngle) / 2 - Math.PI / 2, half = (r.endAngle - r.startAngle) / 2, at = (a, radius = outer) => [o.width / 2 + Math.cos(a) * radius, o.height / 2 + Math.sin(a) * radius], [x1, y1] = at(mid - half), [x2, y2] = at(mid + half), px = Math.cos(mid) * length, py = Math.sin(mid) * length;
    if (o.uniform)
      return vertices(r, [
        [x1, y1],
        [x2, y2],
        [x2 - px, y2 - py],
        [x1 - px, y1 - py]
      ]);
    let [x3, y3] = at(mid + half, outer - length), [x4, y4] = at(mid - half, outer - length);
    return vertices(r, [
      [x1, y1],
      [x2, y2],
      [x3, y3],
      [x4, y4]
    ]);
  });
};

// effect-ui/chart-core/gauge/notch-path.ts
var lerp = (a, b, t) => a + (b - a) * t, at = (ax, ay, bx, by, t) => `${lerp(ax, bx, t)} ${lerp(ay, by, t)}`, notchPolygonCurve = (cornerRadius, sideDepth) => ({
  areaX: (right) => {
    if (right.length < 4)
      return "";
    let [a, b, c, d] = right;
    if (a === void 0 || b === void 0 || c === void 0 || d === void 0)
      return "";
    let [x1, y1] = a, [x2, y2] = b, [x3, y3] = c, [x4, y4] = d;
    if (cornerRadius <= 0)
      return `M${x1} ${y1}L${x2} ${y2}L${x3} ${y3}L${x4} ${y4}Z`;
    let d12 = Math.hypot(x2 - x1, y2 - y1), d23 = Math.hypot(x3 - x2, y3 - y2), d34 = Math.hypot(x4 - x3, y4 - y3), d41 = Math.hypot(x1 - x4, y1 - y4), depth = sideDepth ? d23 : Math.abs(y3 - y2), cr = Math.min(cornerRadius, depth * 0.48, d12 * 0.49, d23 * 0.49, d34 * 0.49, d41 * 0.49, Math.min(d12, d23, d34, d41) * 0.49), r1 = Math.min(cr / d12, 0.49), r2 = Math.min(cr / d23, 0.49), r3 = Math.min(cr / d34, 0.49), r4 = Math.min(cr / d41, 0.49);
    return `M${at(x1, y1, x4, y4, r4)}Q${x1} ${y1} ${at(x1, y1, x2, y2, r1)}L${at(x2, y2, x1, y1, r1)}Q${x2} ${y2} ${at(x2, y2, x3, y3, r2)}L${at(x3, y3, x2, y2, r2)}Q${x3} ${y3} ${at(x3, y3, x4, y4, r3)}L${at(x4, y4, x3, y3, r3)}Q${x4} ${y4} ${at(x4, y4, x1, y1, r4)}Z`;
  }
});

// effect-ui/chart-core/gauge/definition.ts
var gaugeMotion = motion({ initial: !1, respectReducedMotion: !0 }), ARC_ASPECT = 1.3125, LINEAR_UNITS = 1000, UNIT = 1000, TAPER_RATIO = 0.6666666666666666, bgKey = (row) => `b${row.index}`, activeKey = (row) => `a${row.index}`, vertexFillScale = (rows) => {
  let notches = rows.filter((row, index) => index === 0 || rows[index - 1]?.index !== row.index);
  return {
    domain: notches.flatMap((row) => [bgKey(row), activeKey(row)]),
    range: notches.flatMap((row) => [row.trackFill, row.activeFill])
  };
}, axes = (unitsW, unitsH) => ({
  x: { axis: !1, scale: scaleLinear().domain([0, unitsW]) },
  y: { axis: !1, scale: scaleLinear().domain([unitsH, 0]) }
}), linearRows = (i) => linearNotches({
  ...i.fill,
  height: i.trackHeight,
  linear: !0,
  notchLengthPercent: i.notchLengthPercent,
  notchWidthPercent: i.notchWidthPercent,
  spacing: i.spacing,
  value: i.value,
  width: LINEAR_UNITS
}), polygonRows = (i, unitsW, unitsH) => {
  if (i.linear) {
    let rows = linearRows(i);
    return i.uniformWidth === !1 ? taperedLinearVertices(rows, TAPER_RATIO) : rectLinearVertices(rows);
  }
  return arcPolygonVertices({
    ...i.fill,
    endAngle: i.endAngle,
    height: unitsH,
    linear: !1,
    notchLengthPercent: i.notchLengthPercent,
    spacing: i.spacing,
    startAngle: i.startAngle,
    uniform: i.uniformWidth === !0,
    value: i.value,
    width: unitsW
  });
}, polygonDefinition = (i) => {
  let unitsW = i.linear ? LINEAR_UNITS : i.fixedArc?.width ?? UNIT * ARC_ASPECT, unitsH = i.linear ? i.trackHeight : i.fixedArc?.height ?? UNIT, rows = polygonRows(i, unitsW, unitsH), common = {
    curve: notchPolygonCurve(i.notchCornerRadius, !i.linear),
    key: (r, m) => `${r.index}:${m.index}`,
    x1: (r) => r.x1,
    x2: (r) => r.x1,
    y: (r) => r.y1,
    z: (r) => r.index
  };
  return defineChart({
    color: vertexFillScale(rows),
    focusRing: !1,
    keyboard: !1,
    margin: 0,
    pointer: !1,
    marks: [
      areaX(rows, {
        ...common,
        color: bgKey,
        fillOpacity: i.inactiveFillOpacity,
        id: "gauge:bg",
        motion: !1
      }),
      areaX(rows.filter((r) => r.active), {
        ...common,
        color: activeKey,
        fillOpacity: i.activeFillOpacity,
        id: "gauge:active",
        motion: !1
      })
    ],
    scales: axes(unitsW, unitsH),
    tooltip: !1
  });
}, buildGaugeDefinition = (input) => polygonDefinition(input);

// effect-ui/chart-core/gauge/host-layout.ts
var itemAlignment = {
  start: "items-start",
  end: "items-end",
  center: "items-center"
}, selfAlignment = {
  start: "self-start",
  end: "self-end",
  center: "self-center"
}, labelLayout = (props, linear, trackHeight) => {
  let hasLabel = props.centerValue !== void 0, placement = props.labelPlacement ?? "top", vertical = placement === "top" || placement === "bottom", labelFirst = placement === "top" || placement === "left", align = props.labelAlign ?? "start", labelledOrder = labelFirst ? "label-first" : "label-last";
  return {
    hasLabel,
    labelFirst,
    nextLayout: linear ? `linear/${props.width === void 0 ? "fluid" : "fixed"}/${hasLabel ? labelledOrder : "unlabelled"}` : "arc",
    nextLabelKind: hasLabel ? linear ? "linear" : "arc" : "none",
    linearLayoutClass: hasLabel ? `flex gap-3 min-w-0 w-full ${itemAlignment[align]} ${vertical ? "flex-col" : "flex-row"}` : "min-w-0 w-full",
    linearTrackClass: vertical ? "min-w-0 w-full" : "flex-1 min-w-0",
    linearClipClass: "bk-gauge-clip h-[var(--bkm-gauge-height)] min-w-[var(--bkm-gauge-min-width)]",
    linearClipStyle: `--bkm-gauge-height:${trackHeight}px;--bkm-gauge-min-width:${props.minWidth ?? 200}px`,
    labelClass: vertical ? selfAlignment[align] : "shrink-0"
  };
}, boxLayout = (props, linear, fixed, trackHeight) => ({
  boxClass: linear ? "h-[var(--bkm-gauge-height)] w-[var(--bkm-gauge-width)]" : fixed ? "bk-gauge-host [container-type:size] h-[var(--bkm-gauge-height)] w-[var(--bkm-gauge-width)]" : "bk-gauge-host bk-gauge-host-fluid [container-type:size] max-w-[560px]",
  boxStyle: linear || fixed ? `--bkm-gauge-height:${linear ? trackHeight : props.height}px;--bkm-gauge-width:${props.width === void 0 ? "100%" : `${props.width}px`}` : "",
  wrapperClass: `ts-chart-host relative w-[var(--bkm-gauge-wrapper-width)] ${linear || fixed ? "h-[var(--bkm-gauge-wrapper-height)]" : "aspect-[var(--bkm-gauge-aspect)]"}`,
  wrapperStyle: `--bkm-gauge-wrapper-width:${props.width === void 0 || !linear && !fixed ? "100%" : `${props.width}px`};${linear || fixed ? `--bkm-gauge-wrapper-height:${linear ? trackHeight : props.height}px` : `--bkm-gauge-aspect:${ARC_ASPECT}`}`
}), gaugeLayout = (props) => {
  let linear = props.orientation === "linear", fixed = props.width !== void 0 && props.height !== void 0, trackHeight = linear && props.width === void 0 ? props.linearHeight ?? 24 : props.height ?? props.linearHeight ?? 24;
  return {
    linear,
    rootClass: [
      linear ? "bk-gauge-flow" : "bk-gauge",
      !linear && fixed ? "bk-gauge-fixed" : "",
      !linear && !fixed ? "min-w-[var(--bkm-gauge-root-min-width)]" : "",
      props.className ?? ""
    ].filter(Boolean).join(" "),
    rootStyle: linear || fixed ? "" : `--bkm-gauge-root-min-width:${props.minWidth ?? 300}px`,
    ...boxLayout(props, linear, fixed, trackHeight),
    ...labelLayout(props, linear, trackHeight)
  };
}, textAlignment = {
  start: "text-left",
  end: "text-right",
  center: "text-center"
}, gaugeLabelClasses = (props, arc) => {
  let align = props.labelAlign ?? "start";
  return {
    outer: arc ? "absolute inset-0 flex items-center justify-center pt-[8cqh] pointer-events-none" : selfAlignment[align],
    inner: [
      "ts-bkm-center-stat",
      arc ? "flex flex-col items-center justify-center text-center h-[max(88px,calc(40cqh_-_16px))]! w-[max(88px,calc(40cqh_-_16px))]!" : `flex flex-col min-w-0 ${itemAlignment[align]} ${textAlignment[align]}`
    ].join(" ")
  };
};

// effect-ui/chart-core/gauge/options.ts
var gaugeOptions = function(props, uid, animate) {
  let linear = props.orientation === "linear", fixed = props.width !== void 0 && props.height !== void 0, trackHeight = linear && props.width === void 0 ? props.linearHeight ?? 24 : props.height ?? props.linearHeight ?? 24;
  return {
    definition: buildGaugeDefinition({
      linear,
      fixedArc: fixed && props.width !== void 0 && props.height !== void 0 ? { width: props.width, height: props.height } : void 0,
      uniformWidth: props.uniformWidth,
      trackHeight,
      value: props.value,
      spacing: props.spacing ?? 25,
      startAngle: props.startAngle ?? 135,
      endAngle: props.endAngle ?? 405,
      notchCornerRadius: props.notchCornerRadius ?? 0,
      notchLengthPercent: props.notchLengthPercent ?? 100,
      notchWidthPercent: props.notchWidthPercent ?? 80,
      inactiveFillOpacity: props.inactiveFillOpacity ?? 0.8,
      activeFillOpacity: props.activeFillOpacity ?? 1,
      animate,
      fill: gaugeFill(props, uid)
    }),
    renderer: gaugeMotion,
    ariaLabel: `Gauge: ${Math.round(props.value)}%`,
    idPrefix: uid,
    ...gaugeDimensions(props, linear, fixed, trackHeight)
  };
}, gaugeFill = (props, uid) => {
  let fill = {
    total: props.totalNotches ?? 40,
    useGradient: props.useGradient ?? !1,
    themeGradientPaint: `url(#${uid}-gauge-theme-active)`
  };
  if (props.activeFill !== void 0)
    fill = { ...fill, activeFill: props.activeFill };
  if (props.inactiveFill !== void 0)
    fill = { ...fill, inactiveFill: props.inactiveFill };
  if (props.activeGradient !== void 0)
    fill = { ...fill, activeGradient: props.activeGradient };
  if (props.inactiveGradient !== void 0)
    fill = { ...fill, inactiveGradient: props.inactiveGradient };
  return fill;
}, gaugeDimensions = (props, linear, fixed, trackHeight) => {
  let arcDimensions = fixed && props.height !== void 0 ? { height: props.height } : { aspectRatio: ARC_ASPECT }, dimensions = linear ? { height: trackHeight } : arcDimensions;
  return props.width !== void 0 && (linear || fixed) ? { ...dimensions, width: props.width } : dimensions;
};

// effect-ui/chart-core/gauge/label.ts
import NumberFlowLite, { define, formatToData } from "number-flow/lite";

// effect-ui/chart-core/gauge/props.ts
import { Schema } from "effect";
var GaugeOrientation = Schema.Literals(["arc", "linear"]), GaugeLabelPlacement = Schema.Literals(["top", "bottom", "left", "right"]), GaugeLabelAlign = Schema.Literals(["start", "center", "end"]), easingFunction = Schema.declare((value) => typeof value === "function"), easing = Schema.Union([Schema.Array(Schema.Finite), Schema.String, easingFunction]), GaugeEnterTransition = Schema.Struct({
  type: Schema.optionalKey(Schema.Unknown),
  duration: Schema.optionalKey(Schema.Finite),
  delay: Schema.optionalKey(Schema.Finite),
  ease: Schema.optionalKey(Schema.Union([easing, Schema.Array(easing)])),
  stiffness: Schema.optionalKey(Schema.Finite),
  damping: Schema.optionalKey(Schema.Finite),
  mass: Schema.optionalKey(Schema.Finite),
  bounce: Schema.optionalKey(Schema.Finite)
}), GaugeStatFormat = Schema.Struct({
  notation: Schema.optionalKey(Schema.Literals(["standard", "compact"])),
  compactDisplay: Schema.optionalKey(Schema.Literals(["short", "long"])),
  minimumFractionDigits: Schema.optionalKey(Schema.Finite),
  maximumFractionDigits: Schema.optionalKey(Schema.Finite),
  minimumIntegerDigits: Schema.optionalKey(Schema.Finite),
  minimumSignificantDigits: Schema.optionalKey(Schema.Finite),
  maximumSignificantDigits: Schema.optionalKey(Schema.Finite),
  style: Schema.optionalKey(Schema.Literals(["decimal", "percent", "currency"])),
  currency: Schema.optionalKey(Schema.String),
  currencyDisplay: Schema.optionalKey(Schema.Literals(["symbol", "narrowSymbol", "code", "name"])),
  unit: Schema.optionalKey(Schema.String),
  unitDisplay: Schema.optionalKey(Schema.Literals(["short", "long", "narrow"]))
}), defaultGaugeStatFormat = {
  maximumFractionDigits: 0,
  notation: "standard"
}, gradientPair = Schema.Tuple([Schema.String, Schema.String]), GaugeProps = Schema.Struct({
  orientation: Schema.optionalKey(GaugeOrientation),
  value: Schema.Finite,
  totalNotches: Schema.optionalKey(Schema.Finite),
  spacing: Schema.optionalKey(Schema.Finite),
  notchCornerRadius: Schema.optionalKey(Schema.Finite),
  uniformWidth: Schema.optionalKey(Schema.Boolean),
  startAngle: Schema.optionalKey(Schema.Finite),
  endAngle: Schema.optionalKey(Schema.Finite),
  useGradient: Schema.optionalKey(Schema.Boolean),
  activeGradient: Schema.optionalKey(gradientPair),
  inactiveGradient: Schema.optionalKey(gradientPair),
  centerValue: Schema.optionalKey(Schema.Finite),
  defaultLabel: Schema.optionalKey(Schema.String),
  prefix: Schema.optionalKey(Schema.String),
  suffix: Schema.optionalKey(Schema.String),
  formatOptions: Schema.optionalKey(GaugeStatFormat),
  labelPlacement: Schema.optionalKey(GaugeLabelPlacement),
  labelAlign: Schema.optionalKey(GaugeLabelAlign),
  inactiveFill: Schema.optionalKey(Schema.String),
  activeFill: Schema.optionalKey(Schema.String),
  inactiveFillOpacity: Schema.optionalKey(Schema.Finite),
  activeFillOpacity: Schema.optionalKey(Schema.Finite),
  children: Schema.optionalKey(Schema.Unknown),
  className: Schema.optionalKey(Schema.String),
  width: Schema.optionalKey(Schema.Finite),
  height: Schema.optionalKey(Schema.Finite),
  minWidth: Schema.optionalKey(Schema.Finite),
  notchLengthPercent: Schema.optionalKey(Schema.Finite),
  notchWidthPercent: Schema.optionalKey(Schema.Finite),
  linearHeight: Schema.optionalKey(Schema.Finite),
  enterTransition: Schema.optionalKey(GaugeEnterTransition),
  enterStaggerScale: Schema.optionalKey(Schema.Finite),
  geometryScrubbing: Schema.optionalKey(Schema.Boolean)
});

// effect-ui/chart-core/gauge/label.ts
var createGaugeLabel = function() {
  define("fk-bklit-number", NativeNumberFlow);
  let node = document.createElement("div"), inner = document.createElement("div");
  inner.className = "ts-bkm-center-stat";
  let value = document.createElement("span"), flow = new NativeNumberFlow;
  flow.batched = !1, flow.setAttribute("data-will-change", ""), value.append(flow);
  let caption = document.createElement("span");
  inner.append(value, caption), node.append(inner);
  let outerFrame = 0, innerFrame = 0, introScheduled = !1, introDone = !1, latest = { value: 0 }, painted = "", committed = !1, currentData, paint = (reading) => {
    let format = latest.formatOptions ?? defaultGaugeStatFormat, signature = JSON.stringify([reading, format, latest.prefix, latest.suffix]);
    if (signature === painted)
      return;
    painted = signature, currentData = formatToData(reading, new Intl.NumberFormat(void 0, format), latest.prefix, latest.suffix), flow.data = currentData;
  };
  return {
    node,
    update(props, arc) {
      let centerChanged = !Object.is(latest.centerValue, props.centerValue), valueUpdateAfterCommit = committed && introDone && centerChanged;
      if (latest = props, arc && centerChanged)
        cancelAnimationFrame(outerFrame), cancelAnimationFrame(innerFrame), introScheduled = !1, introDone = !1;
      let classes = gaugeLabelClasses(props, arc);
      if (node.className = classes.outer, inner.className = classes.inner, value.className = arc ? "ts-bkm-center-stat-value ts-bkm-gauge-arc-value" : "ts-bkm-gauge-linear-stat-value", caption.className = arc ? "ts-bkm-center-stat-label" : "ts-bkm-gauge-linear-stat-label", caption.textContent = props.defaultLabel ?? "Total", arc && !introDone) {
        if (paint(0), !introScheduled) {
          introScheduled = !0;
          let finishIntro = () => {
            introDone = !0, paint(latest.centerValue ?? 0);
          };
          outerFrame = requestAnimationFrame(() => {
            if (valueUpdateAfterCommit)
              finishIntro();
            else
              innerFrame = requestAnimationFrame(finishIntro);
          });
        }
      } else
        paint(props.centerValue ?? 0);
    },
    commit() {
      if (committed)
        return;
      committed = !0, flow.data = currentData;
    },
    destroy() {
      cancelAnimationFrame(outerFrame), cancelAnimationFrame(innerFrame), flow.animated = !1, node.remove();
    }
  };
};

class NativeNumberFlow extends NumberFlowLite {
}

// effect-ui/chart-core/gauge/notch-renderer.ts
import { createSvgChartRenderer } from "@tanstack/charts/svg/renderer";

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

// effect-ui/chart-core/gauge/notch-motion.ts
import { createAnimationState, SVGVisualElement } from "motion-dom-effect-ui-charts";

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

// effect-ui/chart-core/kit/motion/springs.ts
var CROSSHAIR_SPRING = { damping: 30, mass: 1, stiffness: 300 }, TOOLTIP_BOX_SPRING = { damping: 20, mass: 1, stiffness: 100 }, HIGHLIGHT_SPRING = { damping: 28, mass: 1, stiffness: 180 }, DATE_PILL_SPRING = { damping: 35, mass: 1, stiffness: 400 }, HOVER_SPRING = { damping: 25, mass: 1, stiffness: 400 }, LIVE_Y_TICK_SPRING = { damping: 24, mass: 1, stiffness: 180 }, GAUGE_NOTCH_ENTER_SPRING = { damping: 20, mass: 1, stiffness: 300 }, MARKER_BODY_SPRING = { damping: 25, mass: 1, stiffness: 300 }, MARKER_BADGE_SPRING = { damping: 20, mass: 1, stiffness: 400 }, MARKER_ITEM_SPRING = { damping: 22, mass: 1, stiffness: 400 }, MARKER_ACT_SPRING = { damping: 17, mass: 1, stiffness: 400 };

// effect-ui/chart-core/gauge/notch-motion.ts
function mountNotchMotion(element, props, index, active, reduced) {
  let transition = reduced ? { duration: 0 } : mountProgressOptions(props.enterTransition, { type: "spring", ...GAUGE_NOTCH_ENTER_SPRING }), options = {
    animate: { opacity: 1, scale: 1 },
    transition: {
      ...transition,
      delay: (active ? 0.3 + index * 0.02 : index * 0.015) * clampStagger(props.enterStaggerScale ?? 1)
    }
  }, visual = new SVGVisualElement({
    visualState: {
      latestValues: { opacity: 0, scale: 0 },
      renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {}, attrs: {} }
    },
    props: options,
    presenceContext: null,
    reducedMotionConfig: "never"
  }), animation = createAnimationState(visual);
  return visual.animationState = animation, visual.mount(element), visual.render(), animation.animateChanges(), {
    restore() {
      visual.render();
    },
    destroy() {
      for (let value of visual.values.values())
        value.stop();
      visual.unmount();
    }
  };
}

// effect-ui/chart-core/gauge/notch-renderer.ts
var notchNodes = (nodes) => nodes.flatMap((node) => {
  if (node.kind === "group")
    return notchNodes(node.children);
  return node.kind === "area" || node.kind === "rect" ? [node] : [];
}), resetNotch = (element) => {
  element.removeAttribute("opacity"), element.removeAttribute("transform");
  for (let property of ["opacity", "transform", "transform-origin", "transform-box"])
    element.style.removeProperty(property);
};
function createGaugeRenderer(read) {
  let base = createSvgChartRenderer(), renderer = {
    ...base,
    mount(container, requestRender) {
      let surface = base.mount(container, requestRender), owners = /* @__PURE__ */ new Map, sync = (scene) => {
        let entrance = read(), seen = /* @__PURE__ */ new Set, points = new Map(scene.points.map((point) => [point.key, point]));
        for (let node of notchNodes(scene.nodes)) {
          let pointKey = node.interaction?.point?.key ?? node.interaction?.points?.[0]?.key, point = pointKey === void 0 ? void 0 : points.get(pointKey);
          if (point === void 0)
            throw TypeError("Gauge notch requires its public Scene point");
          let element = container.querySelector(keyIs(CSS.escape(node.key)));
          if (element === null)
            throw TypeError("Gauge renderer did not paint its Scene notch");
          seen.add(element);
          let owner = owners.get(element);
          if (entrance.scrub)
            owner?.destroy(), owners.delete(element), resetNotch(element);
          else if (owner === void 0)
            owners.set(element, mountNotchMotion(element, entrance.props, point.datum.index, point.markId === "gauge:active", entrance.reduced));
          else
            owner.restore();
        }
        for (let [element, owner] of owners)
          if (!seen.has(element))
            owner.destroy(), owners.delete(element);
      };
      return {
        renderer,
        supportsStateFocus: !0,
        paintFocus: (...args) => surface.paintFocus(...args),
        clientToScene: (scene, x, y) => surface.clientToScene?.(scene, x, y) ?? null,
        get element() {
          return surface.element;
        },
        render(scene, options) {
          surface.render(scene, options), sync(scene);
        },
        destroy() {
          for (let owner of owners.values())
            owner.destroy();
          owners.clear(), surface.destroy();
        }
      };
    }
  };
  return renderer;
}

// effect-ui/chart-core/gauge/host.ts
var mountGauge = function(container, initialProps, uid) {
  let gradientId = `${uid}-gauge-theme-active`, root = document.createElement("div");
  root.dataset.bkmChart = "";
  let chartBox = document.createElement("div"), chartWrapper = document.createElement("div");
  chartWrapper.className = "ts-chart-host";
  let surface = document.createElement("div");
  surface.className = "ts-chart-surface w-full h-full", chartWrapper.append(surface), chartBox.append(chartWrapper);
  let label = createGaugeLabel(), labelKind = "none", linearLayout, linearTrack, linearClip, resources = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  resources.setAttribute("aria-hidden", "true"), resources.setAttribute("class", "absolute w-0 h-0 overflow-hidden pointer-events-none");
  let defs = document.createElementNS(resources.namespaceURI, "defs"), gradient = document.createElementNS(resources.namespaceURI, "linearGradient");
  gradient.setAttribute("id", gradientId), gradient.setAttribute("x1", "0%"), gradient.setAttribute("x2", "100%"), gradient.setAttribute("y1", "0%"), gradient.setAttribute("y2", "0%");
  for (let [offset, color] of [
    ["0%", "var(--chart-1)"],
    ["100%", "var(--chart-5)"]
  ]) {
    let stop = document.createElementNS(resources.namespaceURI, "stop");
    if (offset !== void 0 && color !== void 0)
      stop.setAttribute("offset", offset), stop.setAttribute("stop-color", color);
    gradient.append(stop);
  }
  defs.append(gradient), resources.append(defs), container.append(root);
  let reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches, props = initialProps, renderer = createGaugeRenderer(() => ({
    props,
    reduced,
    scrub: props.orientation === "linear" && props.geometryScrubbing === !0
  })), chart, destroyed = !1, layoutKey = "", styles = /* @__PURE__ */ new WeakMap, writeStyle = (element, css) => {
    if (styles.get(element) === css)
      return;
    styles.set(element, css), element.style.cssText = css;
  }, rebuildLayout = (layoutInfo) => {
    if (layoutKey = layoutInfo.nextLayout, root.replaceChildren(), linearLayout = void 0, linearTrack = void 0, linearClip = void 0, layoutInfo.linear) {
      let layout = document.createElement("div");
      if (linearLayout = layout, layoutInfo.hasLabel) {
        let track = document.createElement("div");
        if (linearTrack = track, track.append(chartBox), layoutInfo.labelFirst)
          layout.append(label.node, track);
        else
          layout.append(track, label.node);
      } else
        layout.append(chartBox);
      if (props.width === void 0) {
        let clip = document.createElement("div");
        linearClip = clip, clip.className = layoutInfo.linearClipClass;
        let box = document.createElement("div");
        box.className = "bk-gauge-clip-box";
        let inner = document.createElement("div");
        inner.className = "bk-gauge-clip-inner", inner.append(layout), box.append(inner), clip.append(box), root.append(clip);
      } else
        root.append(layout);
    } else
      root.append(chartBox);
  }, updateLabelLayout = (layout) => {
    if (layout.linear) {
      if (linearLayout !== void 0)
        linearLayout.className = layout.linearLayoutClass;
      if (linearTrack !== void 0)
        linearTrack.className = layout.linearTrackClass;
      if (linearClip !== void 0)
        linearClip.className = layout.linearClipClass, linearClip.style.cssText = layout.linearClipStyle;
      if (layout.hasLabel)
        label.node.className = layout.labelClass;
    } else if (layout.hasLabel) {
      if (label.node.parentElement !== chartBox)
        chartBox.append(label.node);
    } else
      label.node.remove();
  }, apply = () => {
    if (destroyed)
      return;
    let layout = gaugeLayout(props), { linear, hasLabel, nextLayout, nextLabelKind } = layout, scrub = linear && props.geometryScrubbing === !0;
    root.className = layout.rootClass, writeStyle(root, layout.rootStyle), chartBox.className = layout.boxClass, writeStyle(chartBox, layout.boxStyle), chartWrapper.className = layout.wrapperClass, writeStyle(chartWrapper, layout.wrapperStyle);
    let rebuilt = nextLayout !== layoutKey, remount = layoutKey !== "" && rebuilt;
    if (remount)
      chart?.destroy(), chart = void 0;
    if (nextLabelKind !== labelKind || remount)
      label.destroy(), label = createGaugeLabel(), labelKind = nextLabelKind;
    if (hasLabel)
      label.update(props, !linear);
    if (rebuilt)
      rebuildLayout(layout);
    if (updateLabelLayout(layout), props.useGradient === !0 && props.activeGradient === void 0 && (props.activeFill === void 0 || props.activeFill === ""))
      chartBox.append(resources);
    else
      resources.remove();
    let options = { ...gaugeOptions(props, uid, !scrub), renderer };
    if (chart === void 0)
      chart = mountChartRenderer(surface, options);
    else
      chart.update(options);
    if (hasLabel)
      label.commit();
  };
  return apply(), {
    update(next) {
      if (next.orientation === "linear" !== (props.orientation === "linear"))
        reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      props = next, apply();
    },
    destroy() {
      if (destroyed)
        return;
      destroyed = !0, label.destroy(), chart?.destroy();
      for (let animation of root.getAnimations({ subtree: !0 }))
        animation.cancel();
      root.remove();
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

// effect-ui/chart-core/gauge/transition.ts
var SETTLE_STEP_MS = 8, NOTCH_SAMPLES = 36, SETTLE_LIMIT_MS = 4000, DEFAULT_TWEEN_S = 0.3, SECONDS_TO_MS = 1000, EASE_OUT = "cubic-bezier(0,0,0.58,1)", EASES = /* @__PURE__ */ new Map([
  ["circIn", "cubic-bezier(0.55,0,1,0.45)"],
  ["circInOut", REVEAL_CSS_EASE],
  ["circOut", "cubic-bezier(0,0.55,0.45,1)"],
  ["easeIn", "cubic-bezier(0.42,0,1,1)"],
  ["easeInOut", "cubic-bezier(0.42,0,0.58,1)"],
  ["easeOut", EASE_OUT],
  ["linear", "linear"]
]), MOTION_DURATION_STEP_MS = 50, springEnter = (stiffness, damping, mass) => {
  let spring = { damping, mass, stiffness }, settle = settleMs(springOf(spring, REST_GRANULAR), { from: 0, to: 1, velocity: 0 }, SETTLE_STEP_MS, SETTLE_LIMIT_MS), durationMs = Math.ceil(settle / MOTION_DURATION_STEP_MS) * MOTION_DURATION_STEP_MS, { ease } = springCurve(spring, {
    decimals: 3,
    durationMs,
    rest: REST_GRANULAR,
    samples: NOTCH_SAMPLES
  });
  return { durationMs, easing: ease };
}, DEFAULT_NOTCH_ENTER = springEnter(GAUGE_NOTCH_ENTER_SPRING.stiffness, GAUGE_NOTCH_ENTER_SPRING.damping, GAUGE_NOTCH_ENTER_SPRING.mass), toNotchEnter = (t) => {
  if (!t)
    return DEFAULT_NOTCH_ENTER;
  if (t.type === "tween" || t.type === void 0 && t.duration !== void 0) {
    let named = EASES.get(t.ease);
    return {
      durationMs: (t.duration ?? DEFAULT_TWEEN_S) * SECONDS_TO_MS,
      easing: toCssEase(t.ease, named ?? EASE_OUT)
    };
  }
  return springEnter(t.stiffness ?? GAUGE_NOTCH_ENTER_SPRING.stiffness, t.damping ?? GAUGE_NOTCH_ENTER_SPRING.damping, t.mass ?? GAUGE_NOTCH_ENTER_SPRING.mass);
};
// effect-ui/chart-core/gauge/enter-css.ts
var percent = (ratio) => `${(ratio * 100).toFixed(4)}%`, keyframes = (name, durationMs, easing) => {
  let total = durationMs + 16.666666666666668, ease = `animation-timing-function:${easing}`;
  return `@keyframes ${name}{0%{opacity:0;scale:0;${ease}}${percent(16.666666666666668 / total)}{scale:0;${ease}}${percent(durationMs / total)}{opacity:1}100%{scale:1}}`;
};
var nameOf = (durationMs, easing) => {
  let hash = 0;
  for (let ch of easing)
    hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) % 2147483648;
  return `bkm-gn-${String(durationMs).replaceAll(".", "_").replaceAll("+", "_")}-${hash.toString(36)}`;
}, gaugeEntranceKey = ({ durationMs, easing }, reduced = !1) => reduced ? "bkm-gn-reduced" : nameOf(durationMs, easing), buildEnterCss = ({ durationMs, easing }, reduced = !1) => reduced ? "@keyframes bkm-gn-reduced-opacity{from{opacity:0}to{opacity:1}}@keyframes bkm-gn-reduced-scale{from{scale:0}to{scale:1}}" : keyframes(nameOf(durationMs, easing), durationMs, easing), notchEntranceClass = "[transform-box:fill-box] [transform-origin:50%_50%] [animation-name:var(--bkm-gauge-animation-name)] [animation-duration:calc(var(--bkm-gn-dur)_+_16.666666666666668ms)] [animation-timing-function:linear] [animation-fill-mode:backwards] [animation-delay:var(--bkm-gauge-animation-delay)]", notchEntranceStyle = (enter, index, active) => `--bkm-gauge-animation-name:${nameOf(enter.durationMs, enter.easing)};--bkm-gauge-animation-delay:calc((${active ? 300 : 0}ms + ${index} * ${active ? 20 : 15}ms) * var(--bkm-gn-s) - var(--bkm-gn-lag,0ms))`;
export {
  buildEnterCss,
  clampStagger,
  gaugeEntranceKey,
  gaugeLabelClasses,
  gaugeLayout,
  gaugeOptions,
  mountGauge,
  notchEntranceClass,
  notchEntranceStyle,
  toNotchEnter
};
