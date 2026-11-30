// Built from shared Bklit TypeScript geometry, drawing and scoped lifecycles. MIT; see NOTICE.
// effect-ui/chart-core/live-line/host.ts
import { mountChartRenderer } from "@tanstack/charts/renderer";
import { motion } from "@tanstack/charts/motion";

// effect-ui/chart-core/live-line/input.ts
import { Schema as Schema2 } from "effect";

// effect-ui/chart-core/live-line/options.ts
import { Schema } from "effect";
var LiveLinePoint = Schema.Struct({ time: Schema.Number, value: Schema.Number });

// effect-ui/chart-core/live-line/input.ts
var SourceRows = Schema2.Array(Schema2.StructWithRest(LiveLinePoint, [Schema2.Record(Schema2.String, Schema2.Unknown)])), PlannerRow = Schema2.StructWithRest(Schema2.Struct({ time: Schema2.NumberFromString, value: Schema2.NumberFromString }), [Schema2.Record(Schema2.String, Schema2.NumberFromString)]), SourceRowsReference = Schema2.declare(Schema2.is(SourceRows));

// effect-ui/chart-core/live-line/head-ease.ts
var headEasing = function(lerp) {
  let frames = settleFrames(lerp), end = 1 - (1 - lerp) ** frames;
  return (p) => (1 - (1 - lerp) ** (p * frames)) / end;
}, headLabels = function(from, target, lerp, format) {
  let final = format(target), out = [], step = 0;
  for (;step < LABEL_STEPS; step += 1) {
    let text = format(target + (from - target) * (1 - lerp) ** (step * COMMIT_MS / FRAME_MS));
    if (text === final)
      break;
    if (out.at(-1)?.text !== text)
      out.push({ text, step });
  }
  return out.push({ text: final, step }), out;
}, FRAME_MS = 16.666666666666668, COMMIT_MS = 32;
var settleFrames = (lerp) => Math.min(600, Math.max(36, Math.log(0.001) / Math.log(1 - lerp)));
var sampledEasing = (ease) => `linear(${Array.from({ length: 25 }, (_, i) => Number(ease(i / 24).toFixed(4))).join(",")})`, commitSteps = (ms) => Math.max(1, Math.round(ms / 32)), stepEase = (ms) => `steps(${commitSteps(ms)},jump-end)`, stairEasing = (ease, ms) => {
  let n = commitSteps(ms), stops = [];
  for (let i = 0;i < n; i += 1) {
    let v = Number(ease(i / n).toFixed(4));
    stops.push(`${v} ${(i / n * 100).toFixed(3)}%`, `${v} ${((i + 1) / n * 100).toFixed(3)}%`);
  }
  return stops.push("1 100%"), `linear(${stops.join(",")})`;
}, LABEL_STEPS = 44, LABEL_POOL = 45;
var introEasing = (lerp, durationMs) => {
  let k = durationMs / 16.666666666666668, end = 1 - (1 - lerp) ** k;
  return (p) => 0.4 * ((1 - (1 - lerp) ** (p * k)) / end) + 0.6 * p;
}, labelWindow = (step, next) => `bkm-s${step}${next === void 0 ? "" : ` bkm-e${next}`}`;

// effect-ui/chart-core/live-line/live-frame.ts
import { scaleLinear } from "@tanstack/charts/scales/linear";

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

// effect-ui/chart-core/live-line/live-yaxis.ts
var pickNiceInterval = function(valRange, chartHeight, minGap, prev) {
  if (valRange <= 0 || chartHeight <= 0)
    return 1;
  let pxPerUnit = chartHeight / valRange;
  if (prev > 0) {
    let px = prev * pxPerUnit;
    if (px >= minGap * 0.5 && px <= minGap * 3)
      return prev;
  }
  let divisorSets = [
    [2, 2.5, 2],
    [2, 2, 2.5],
    [2.5, 2, 2]
  ], best = Number.POSITIVE_INFINITY;
  for (let divs of divisorSets) {
    let span = 10 ** Math.ceil(Math.log10(valRange)), i = 0, d = divs[i % 3] ?? 2;
    while (span / d * pxPerUnit >= minGap)
      span /= d, i += 1, d = divs[i % 3] ?? 2;
    best = Math.min(best, span);
  }
  return best === Number.POSITIVE_INFINITY ? valRange / 5 : best;
}, edgeOpacity = function(y, height) {
  let fromEdge = Math.min(y, height - y);
  if (fromEdge >= EDGE_FADE_PX)
    return 1;
  return fromEdge <= 0 ? 0 : fromEdge / EDGE_FADE_PX;
}, yTickValues = function(domain, interval, height, allowDecimals) {
  let [lo, hi] = domain, values = [];
  if (!(interval > 0 && hi > lo))
    return values;
  let pxPer = height / (hi - lo);
  for (let v = Math.ceil((lo - interval * 0.5) / interval) * interval;v <= hi + interval * 0.5; v += interval) {
    let rounded = Math.round(v * 10000000000) / 10000000000, y = (hi - rounded) * pxPer;
    if (y >= -Y_KEEP_PX && y <= height + Y_KEEP_PX && (allowDecimals || Number.isInteger(rounded)))
      values.push(rounded);
  }
  return values;
}, clampedOffset = function(plotY, height) {
  return Math.min(height + Y_KEEP_PX, Math.max(-Y_KEEP_PX, plotY)) - plotY;
}, EDGE_FADE_PX = 28, Y_KEEP_PX = 10, Y_TICK_SPRING = {
  type: "spring",
  ...LIVE_Y_TICK_SPRING,
  restSpeed: REST_GRANULAR.speed,
  restDelta: REST_GRANULAR.delta
};

// effect-ui/chart-core/live-line/live-frame.ts
var niceDomain = function(domain) {
  let [lo, hi] = scaleLinear().domain(domain).nice().domain();
  return [lo, hi];
}, rollEase = function(r, time) {
  if (!r)
    return 1;
  let progress = r.at === null ? 0 : Math.min(1, Math.max(0, (time - r.at) / r.dur));
  return r.ease.kind === "linear" ? progress : introEasing(r.ease.lerp, r.ease.durationMs)(progress);
}, rollYAt = function(r, time) {
  if (!r)
    return { s: 1, t: 0 };
  let e = rollEase(r, time);
  return { s: 1 + (r.s - 1) * (1 - e), t: r.t * (1 - e) };
}, shownDomain = function(y, roll, top, height) {
  let s = roll.s > 0 ? roll.s : 1, at = (screen) => y[1] - ((screen - roll.t) / s - top) * (y[1] - y[0]) / (height || 1);
  return [at(top + height), at(top)];
}, stepRaw = function(p, target, lerp) {
  let raw = p.raw ?? [0, 100];
  return raw[0] = target[0] < raw[0] ? target[0] : target[0] + (raw[0] - target[0]) * (1 - lerp), raw[1] = target[1] > raw[1] ? target[1] : target[1] + (raw[1] - target[1]) * (1 - lerp), p.raw = raw, raw;
}, pickStep = function(p, domain, height, minGap) {
  let [lo, hi] = niceDomain(domain);
  if (hi - lo !== p.range)
    p.range = hi - lo, p.interval = pickNiceInterval(p.range, height, minGap, p.interval);
  return p.interval;
};

// effect-ui/chart-core/live-line/momentum.ts
var detectMomentum = function(data, dataKey, lookback = DEFAULT_LOOKBACK) {
  if (data.length < MIN_SAMPLES)
    return "flat";
  let start = Math.max(0, data.length - lookback), { POSITIVE_INFINITY: min, NEGATIVE_INFINITY: max } = Number;
  for (let i = start;i < data.length; i += 1) {
    let v = data[i]?.[dataKey];
    if (typeof v === "number")
      min = Math.min(min, v), max = Math.max(max, v);
  }
  let range = max - min;
  if (range === 0)
    return "flat";
  let tailStart = Math.max(start, data.length - TAIL_SAMPLES), first = data[tailStart]?.[dataKey], last = data.at(-1)?.[dataKey], delta = (typeof last === "number" ? last : 0) - (typeof first === "number" ? first : 0), threshold = range * THRESHOLD_FACTOR;
  if (delta > threshold)
    return "up";
  if (delta < -threshold)
    return "down";
  return "flat";
}, MIN_SAMPLES = 5, TAIL_SAMPLES = 5, THRESHOLD_FACTOR = 0.12, DEFAULT_LOOKBACK = 20;

// effect-ui/chart-core/live-line/planner.ts
var sampleValue = function(sample, key) {
  let raw = sample[key];
  return typeof raw === "number" ? raw : sample.value;
}, targetRange = function(values, exaggerate) {
  if (values.length === 0)
    return [0, 100];
  let { POSITIVE_INFINITY: min, NEGATIVE_INFINITY: max } = Number;
  for (let v of values)
    min = Math.min(min, v), max = Math.max(max, v);
  let pad = (max - min) * (exaggerate ? 0.03 : 0.15) || (exaggerate ? 0.04 : 10);
  return [min - pad, max + pad];
}, buildRows = function(real, key, slots, interval) {
  let rows = [], head = real.at(0), first = head?.time ?? 0, firstCandidate = head === void 0 ? 0 : sampleValue(head, key), firstValue = Number.isFinite(firstCandidate) ? firstCandidate : 0;
  for (let k = slots - real.length;k > 0; k -= 1)
    rows.push({ key: `p${k}`, t: (first - k * interval) * 1000, v: firstValue, pad: !0 });
  let carried = firstValue;
  for (let p of real) {
    let v = sampleValue(p, key);
    carried = Number.isFinite(v) ? v : carried, rows.push({ key: `t${Math.round(p.time * 1000)}`, t: p.time * 1000, v: carried, pad: !1 });
  }
  return rows;
}, stampTip = function(st, seed, newestKey, rollMs, wallNow) {
  if (seed || st.tipAt === null || newestKey !== st.newest)
    st.tipAt = wallNow + (seed ? 0 : rollMs);
  return st.tipAt;
}, advanceDisplay = function(st, newestKey, value, lerpSpeed, now) {
  let first = st.newest === null;
  if (first)
    st.disp = value, st.arrival = value;
  if (!first && (newestKey !== st.newest || value !== st.target)) {
    if (st.disp = st.target + (st.disp - st.target) * (1 - lerpSpeed) ** (Math.min(now - st.dispStamp, 4000) / FRAME_MS), newestKey !== st.newest)
      st.arrival = st.disp, st.parity = st.parity === 0 ? 1 : 0;
  }
  st.newest = newestKey, st.target = value, st.dispStamp = now;
}, easedDomain = function(seeding, prev, target, f) {
  let [tLo, tHi] = target;
  if (seeding)
    return [Math.min(0, tLo), Math.max(100, tHi)];
  if (!prev)
    return [tLo, tHi];
  return [
    tLo < prev[0] ? tLo : prev[0] + (tLo - prev[0]) * f,
    tHi > prev[1] ? tHi : prev[1] + (tHi - prev[1]) * f
  ];
}, easeY = function(st, seeding, target, lerpSpeed, now, displayFrameMs) {
  let f = 1 - (1 - lerpSpeed) ** (Math.min(now - st.stamp, 2000) / displayFrameMs), prev = st.y, eased = easedDomain(seeding, prev, target, f);
  if (st.stamp = now, !seeding)
    st.y = eased;
  return { prev, eased, y: niceDomain(eased) };
}, drawnJumped = function(st, step, target, ppu) {
  let { prev, eased, y } = step, { drawn } = st;
  if (prev === null || drawn === null)
    return !1;
  return [0, 1].some((i) => {
    let edge = i === 0 ? target[0] < prev[0] : target[1] > prev[1], moved = y[i] - drawn[i];
    return moved !== 0 && Math.abs(edge ? moved : moved - (eased[i] - prev[i])) * ppu > JUMP_PX;
  });
}, rollingRy = function(st, y, intro, top, innerHeight) {
  let a = st.drawn;
  if (!a || st.jump || intro)
    return { s: 1, t: 0 };
  let span = a[1] - a[0] || 1, s = (y[1] - y[0]) / span;
  return { s, t: top * (1 - s) + innerHeight * (a[1] - y[1]) / span };
}, settleFloor = function(st, floorRef) {
  let floorSpan = floorRef[1] - floorRef[0];
  if (st.floor === null || floorRef[0] < st.floor || floorRef[0] - st.floor > 2 * floorSpan)
    st.floor = floorRef[0] - 0.3 * floorSpan;
  return st.floor;
}, tailRatio = function(dyPx, value, floor, y, innerHeight) {
  let rest = (value - floor) * innerHeight / (y[1] - y[0] || 1);
  return dyPx > 0 && rest - dyPx > 1 ? rest / (rest - dyPx) : 1;
}, introStart = function(st, y, top, innerHeight) {
  let seedY = st.seedY ?? y, s = (y[1] - y[0]) / (seedY[1] - seedY[0] || 1);
  return { s, t: top * (1 - s) + innerHeight * (seedY[1] - y[1]) / (seedY[1] - seedY[0] || 1) };
}, nextRoll = function(st, p) {
  let shift = st.x0 === null ? 0 : (p.xDomain[0] - st.x0) * p.pxPerMs, at = p.timelineNow, r = st.roll, e = rollEase(r, at), left = r && !st.jump ? { x: r.x * (1 - e), s: 1 + (r.s - 1) * (1 - e), t: r.t * (1 - e) } : { x: 0, s: 1, t: 0 }, plan = p.intro ? p.introY : st.ry;
  if (st.jump)
    plan = { s: 1, t: 0 };
  return {
    x: left.x + shift,
    s: left.s * plan.s,
    t: left.s * plan.t + left.t,
    dur: p.rollMs,
    ease: p.intro ? { kind: "intro", lerp: p.lerpSpeed, durationMs: p.rollMs } : { kind: "linear" },
    at: null
  };
}, tailSplit = function(newestT, prevT, tipT, pxPerMs, rollX) {
  let aw = (newestT - prevT) * pxPerMs, bw = (tipT - newestT) * pxPerMs, b0 = bw > 0.5 ? Math.min(1, Math.max(0, (bw - rollX) / bw)) : 0;
  return { ak: aw > 0.5 ? Math.max(0, ((tipT - prevT) * pxPerMs - b0 * bw - rollX) / aw) : 1, b0 };
}, buildFrame = function(a, st, yPick) {
  let {
    data,
    value,
    dataKey: key,
    top,
    innerHeight,
    pxPerMs,
    plotRight,
    rollEdge,
    lerpSpeed,
    introRun
  } = a;
  if (st.slots === 0 || st.windowSecs !== a.windowSecs)
    st.interval = a.stepSecs, st.slots = Math.ceil(a.windowSecs / st.interval) + OVERSCAN_ROWS, st.windowSecs = a.windowSecs;
  let { interval } = st, seed = !introRun && st.y === null, real = (seed ? data.slice(0, -1) : data).slice(-st.slots), rows = buildRows(real, key, st.slots, interval), newestT = (real.at(-1)?.time ?? 0) * 1000, rollMs = Math.min(MAX_ROLL_MS, Math.max(MIN_ROLL_MS, interval * 1000)), newestKey = rows.at(-1)?.key ?? "", tipT = stampTip(st, seed, newestKey, rollMs, a.wallNow), xEnd = tipT - 2 * interval * 1000, xDomain = [xEnd - a.plotWidth / pxPerMs, xEnd - (plotRight - rollEdge) / pxPerMs], prevT = (real.at(-2)?.time ?? real.at(-1)?.time ?? 0) * 1000, xa = plotRight - (xEnd - prevT) * pxPerMs, target = targetRange([...data.map((p) => sampleValue(p, key)), value].filter(Number.isFinite), a.exaggerate), now = a.now, fresh = newestKey !== st.newest;
  if (advanceDisplay(st, newestKey, value, lerpSpeed, now), introRun && st.introIdentity === null)
    st.introIdentity = a.dataIdentity;
  let intro = introRun && st.introIdentity === a.dataIdentity, step = easeY(st, seed, target, lerpSpeed, now, a.displayFrameMs), { y } = step;
  if (fresh && !seed)
    st.jump = xa < rollEdge - 0.05 || drawnJumped(st, step, target, innerHeight / (y[1] - y[0] || 1)), st.ry = rollingRy(st, y, intro, top, innerHeight);
  if (seed)
    st.seedY = y;
  else
    st.drawn = y;
  let floor = settleFloor(st, seed ? target : y), dyPx = (value - st.arrival) * innerHeight / (y[1] - y[0] || 1), kRatio = tailRatio(dyPx, value, floor, y, innerHeight);
  if (fresh && !seed)
    st.roll = nextRoll(st, {
      xDomain,
      pxPerMs,
      now,
      timelineNow: a.timelineNow,
      intro,
      introY: introStart(st, y, top, innerHeight),
      lerpSpeed,
      rollMs
    });
  st.x0 = xDomain[0];
  let c = !seed && st.roll ? st.roll : { x: 0, s: 1, t: 0 }, tipY = top + (y[1] - value) * innerHeight / (y[1] - y[0] || 1), { ak, b0 } = tailSplit(newestT, prevT, tipT, pxPerMs, c.x), out = {
    rows,
    xDomain,
    yDomain: y,
    areaFloor: floor,
    tip: { t: tipT, v: value },
    momentum: detectMomentum([...real, { [key]: value }, { [key]: value }], key),
    rollMs,
    seed,
    intro,
    disp0: st.arrival,
    parity: st.parity,
    roll: { x: c.x, s: c.s, t: c.t, d: (c.s - 1) * tipY + c.t, ak, xa, b0 },
    jump: st.jump,
    dy: dyPx,
    k: kRatio,
    yTarget: target,
    interval: yPick.raw === null ? pickStep(yPick, [0, 100], innerHeight, a.minGap) : yPick.interval
  };
  return st.last = out, out;
}, initialLiveState = function() {
  return {
    slots: 0,
    interval: 1,
    windowSecs: 0,
    y: null,
    floor: null,
    stamp: 0,
    introIdentity: null,
    last: null,
    drawn: null,
    jump: !1,
    ry: { s: 1, t: 0 },
    x0: null,
    roll: null,
    seedY: null,
    newest: null,
    disp: 0,
    target: 0,
    dispStamp: 0,
    arrival: 0,
    parity: 0,
    tipAt: null
  };
}, OVERSCAN_ROWS = 4, JUMP_PX = 2, MIN_ROLL_MS = 120, MAX_ROLL_MS = 2000;
function planLiveFrame(args, previous, previousPick) {
  let state = {
    ...previous,
    ry: { ...previous.ry },
    roll: previous.roll === null ? null : { ...previous.roll },
    y: previous.y === null ? null : [previous.y[0], previous.y[1]]
  }, pick = {
    ...previousPick,
    raw: previousPick.raw === null ? null : [previousPick.raw[0], previousPick.raw[1]]
  };
  return { frame: args.width === 0 || args.data.length === 0 ? null : args.paused && state.last !== null ? state.last : buildFrame(args, state, pick), state, pick };
}

// effect-ui/chart-core/live-line/geometry.ts
var medianInterval = function(times) {
  let deltas = [];
  for (let i = Math.max(1, times.length - 20);i < times.length; i += 1) {
    let d = (times[i] ?? 0) - (times[i - 1] ?? 0);
    if (d > 0)
      deltas.push(d);
  }
  if (deltas.length === 0)
    return 1;
  return deltas.sort((a, b) => a - b), deltas[Math.floor(deltas.length / 2)] ?? 1;
}, livePlot = function({ width, data, windowSecs, numXTicks, nowOffsetUnits, margin, rightAxis }, lockedStep) {
  let W = width || 800, bklitWidth = Math.max(1, W - margin.left - margin.right), pxPerMs = bklitWidth / (windowSecs * 1000), stepSecs = lockedStep || medianInterval(data.map((p) => p.time)), leadingMs = nowOffsetUnits * windowSecs * 1000 / Math.max(1, numXTicks - 1), plotRight = Math.max(margin.left + 1, margin.left + bklitWidth - leadingMs * pxPerMs - 2 * stepSecs * 1000 * pxPerMs), plotWidth = plotRight - margin.left, rollEdge = Math.max(margin.left + 1, plotRight - ROLL_SLACK_STEPS * stepSecs * 1000 * pxPerMs), plotMargin = { ...margin, right: W - rollEdge }, clipExt = Math.max(0, (rightAxis ? W + TIP_OVERHANG : W - margin.right + Math.min(margin.right, TIP_CLEARANCE)) - rollEdge), labelShift = rightAxis ? Math.max(0, W - margin.right - rollEdge) : 0;
  return {
    bklitWidth,
    pxPerMs,
    stepSecs,
    plotRight,
    plotWidth,
    rollEdge,
    plotMargin,
    clipExt,
    labelShift
  };
}, parseHeight = function(raw) {
  if (typeof raw === "number" && raw > 0)
    return raw;
  if (typeof raw === "string") {
    let n = Number.parseFloat(raw);
    if (Number.isFinite(n) && n > 0)
      return n;
  }
  return DEFAULT_HEIGHT;
}, DEFAULT_HEIGHT = 300, TIP_CLEARANCE = 16, TIP_OVERHANG = 160, ROLL_SLACK_STEPS = 2;

// effect-ui/chart-core/live-line/state.ts
var advanceLive = function(retained, props, revision, width, clock, dataIdentity = "initial") {
  let previous = rebaseLiveClock(retained, clock.timeOrigin);
  if (width === 0)
    return previous;
  let { margin, innerHeight, plot, yAxis } = liveMetrics(props, width, previous.state), line = props.children.find((c) => c.kind === "liveLine")?.props, lerpSpeed = props.lerpSpeed ?? 0.08, minGap = yAxis?.minGap ?? 36, changed = previous.revision !== revision || previous.width !== width || (previous.frame?.seed ?? !1) && !props.paused;
  if (!changed && !previous.clockActive)
    return previous;
  let planned = changed ? planLiveFrame({
    width,
    data: props.data,
    dataIdentity,
    value: props.value,
    dataKey: line?.dataKey ?? props.dataKey ?? "value",
    top: margin.top,
    windowSecs: props.window ?? 30,
    exaggerate: props.exaggerate ?? !1,
    lerpSpeed,
    paused: props.paused ?? !1,
    pxPerMs: plot.pxPerMs,
    plotWidth: plot.plotWidth,
    stepSecs: plot.stepSecs,
    innerHeight,
    minGap,
    plotRight: plot.plotRight,
    rollEdge: plot.rollEdge,
    introRun: previous.introStarted,
    ...clock
  }, previous.state, previous.pick) : {
    state: {
      ...previous.state,
      roll: previous.state.roll === null ? null : { ...previous.state.roll }
    },
    pick: {
      ...previous.pick,
      raw: previous.pick.raw === null ? null : [previous.pick.raw[0], previous.pick.raw[1]]
    },
    frame: previous.frame
  }, { state, pick } = planned, frame = planned.frame !== null && props.paused && previous.frame !== null ? previous.frame : planned.frame;
  if (frame === null)
    return new LiveState(state, pick, null, revision, width, previous.introStarted, !1, previous.labelDomain, previous.labelInterval, [], [], !1, clock.timeOrigin);
  if (frame === previous.frame && !previous.clockActive)
    return new LiveState(state, pick, frame, revision, width, previous.introStarted, previous.follow, previous.labelDomain, previous.labelInterval, previous.labelValues, previous.leavingLabels, !1, clock.timeOrigin);
  if (state.roll !== null && state.roll.at === null)
    state.roll.at = clock.timelineNow;
  let raw = stepRaw(pick, frame.yTarget, lerpSpeed), frameChanged = frame !== previous.frame, clockActive = !props.paused && (frameChanged || previous.clockActive), domain = frameChanged ? frame.yDomain : previous.labelDomain, interval = frameChanged ? frame.interval : previous.labelInterval, follow = frameChanged ? frame.intro || (previous.frame?.intro ?? !1) : previous.follow;
  if (clock.now - pick.commit >= 32) {
    if (pick.commit = clock.now, interval = pickStep(pick, raw, innerHeight, minGap), !frame.seed && (state.roll === null || state.roll.at !== null && clock.timelineNow - state.roll.at >= state.roll.dur))
      clockActive = !1;
    if (!frame.seed && follow)
      domain = shownDomain(frame.yDomain, rollYAt(state.roll, clock.timelineNow), margin.top, innerHeight);
  }
  if (domain[0] === previous.labelDomain[0] && domain[1] === previous.labelDomain[1])
    domain = previous.labelDomain;
  let values = yTickValues(domain, interval, innerHeight, yAxis?.allowDecimals !== !1), was = !frameChanged || follow ? [...previous.labelValues, ...previous.leavingLabels] : [], currentValues = new Set(values), leaving = [...new Set(was.filter((value) => !currentValues.has(value)))];
  return new LiveState(state, pick, frame, revision, width, !0, follow, domain, interval, values, leaving, clockActive, clock.timeOrigin);
}, rebaseLiveClock = function(previous, timeOrigin) {
  if (previous.timeOrigin === timeOrigin)
    return previous;
  if (previous.timeOrigin === null) {
    let { ...retained } = previous;
    return { ...retained, timeOrigin };
  }
  let offset = previous.timeOrigin - timeOrigin, { ...retained } = previous;
  return {
    ...retained,
    timeOrigin,
    state: {
      ...previous.state,
      stamp: previous.state.stamp + offset,
      dispStamp: previous.state.dispStamp + offset,
      roll: previous.state.roll === null ? null : {
        ...previous.state.roll,
        at: previous.state.roll.at === null ? null : previous.state.roll.at + offset
      }
    },
    pick: { ...previous.pick, commit: previous.pick.commit + offset }
  };
};
class LiveState {
  state;
  pick;
  frame;
  revision;
  width;
  introStarted;
  follow;
  labelDomain;
  labelValues;
  leavingLabels;
  labelInterval;
  clockActive;
  timeOrigin;
  constructor(state = initialLiveState(), pick = { range: 0, interval: 0, commit: 0, raw: null }, frame = null, revision = -1, width = 0, introStarted = !1, follow = !1, labelDomain = [0, 100], labelInterval = 0, labelValues = [], leavingLabels = [], clockActive = !0, timeOrigin = null) {
    this.timeOrigin = timeOrigin, this.clockActive = clockActive, this.state = state, this.pick = pick, this.frame = frame, this.revision = revision, this.width = width, this.introStarted = introStarted, this.follow = follow, this.labelDomain = labelDomain, this.labelInterval = labelInterval, this.labelValues = labelValues, this.leavingLabels = leavingLabels;
  }
}
function liveMetrics(props, width, state) {
  let margin = { top: 24, right: 16, bottom: 32, left: 16, ...props.margin }, yAxis = props.children.find((c) => c.kind === "liveYAxis")?.props, height = parseHeight(props.style?.height), plot = livePlot({
    width,
    data: props.data,
    windowSecs: props.window ?? 30,
    numXTicks: props.numXTicks ?? 5,
    nowOffsetUnits: props.nowOffsetUnits ?? 0,
    margin,
    rightAxis: yAxis?.position === "right"
  }, state.windowSecs === (props.window ?? 30) ? state.interval : 0);
  return {
    margin,
    height,
    innerHeight: Math.max(0, height - margin.top - margin.bottom),
    plot,
    yAxis
  };
}

// effect-ui/chart-core/live-line/focus.ts
import { DateTime } from "effect";
var liveFocus = function(bounds, tail) {
  let visible = (points) => line(points).filter((p) => p.x >= bounds.left && p.x <= bounds.right);
  return {
    resolve(points, { x, y }) {
      if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom)
        return [];
      let rows = line(points), first = rows.at(0), last = rows.at(-1);
      if (first === void 0 || last === void 0)
        return [];
      if (tail && x > last.x) {
        let t = Math.min(tail.tipT, last.xValue.getTime() + (x - last.x) / tail.pxPerMs), v = t <= tail.bT ? last.yValue + (tail.bV - last.yValue) * (t - last.xValue.getTime()) / (tail.bT - last.xValue.getTime() || 1) : tail.bV;
        return [
          {
            ...last,
            datum: { key: CURSOR_KEY, t, v, pad: !1 },
            xValue: DateTime.toDateUtc(DateTime.makeUnsafe(t)),
            yValue: v,
            x,
            y: last.y - (v - last.yValue) * tail.pxPerValue
          }
        ];
      }
      let from = first, to = first;
      if (x >= last.x)
        from = last, to = last;
      else if (x > first.x)
        for (let p of rows)
          if (p.x <= x)
            from = p;
          else {
            to = p;
            break;
          }
      let f = to.x > from.x ? (x - from.x) / (to.x - from.x) : 0, t = from.xValue.getTime() + f * (to.xValue.getTime() - from.xValue.getTime()), v = from.yValue + f * (to.yValue - from.yValue);
      return [
        {
          ...from,
          datum: { key: CURSOR_KEY, t, v, pad: !1 },
          xValue: DateTime.toDateUtc(DateTime.makeUnsafe(t)),
          yValue: v,
          x,
          y: from.y + f * (to.y - from.y)
        }
      ];
    },
    group: (points, { point }) => {
      if (point.x >= bounds.left && point.x <= bounds.right)
        return [point];
      let rows = line(points), to = rows.findIndex((p) => p.x > bounds.left), a = rowAt(rows, to - 1), b = rowAt(rows, to);
      if (point.x < bounds.left && a !== void 0 && b !== void 0) {
        let f = (bounds.left - a.x) / (b.x - a.x || 1);
        return [{ ...a, x: bounds.left, y: a.y + f * (b.y - a.y) }];
      }
      let first = visible(points).at(0);
      return first === void 0 ? [] : [first];
    },
    navigation: visible
  };
}, rowAt = (list, i) => list[i], LINE_ID = "live:line", CURSOR_KEY = "live:cursor", line = (points) => points.filter((p) => {
  let d = liveRowOf(p);
  return p.markId === LINE_ID && d !== void 0 && d.key !== CURSOR_KEY && !d.pad;
}).sort((a, b) => a.x - b.x);

// effect-ui/chart-core/live-line/rows.ts
var monotoneTangent = function(rows, i) {
  let at = rowAt2(rows, i), prev = rowAt2(rows, i - 1), next = rowAt2(rows, i + 1);
  if (at === void 0)
    return 0;
  let slope = (a, b) => (b.v - a.v) / (b.t - a.t || 1);
  if (prev !== void 0 && next !== void 0) {
    let h0 = at.t - prev.t, h1 = next.t - at.t, s0 = slope(prev, at), s1 = slope(at, next), p = (s0 * h1 + s1 * h0) / (h0 + h1);
    return (sign(s0) + sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0;
  }
  return 0;
}, smoothRows = function(rows) {
  if (rows.length < 4)
    return rows;
  let tangents = rows.map((_, i) => monotoneTangent(rows, i)), out = [];
  for (let i = 1;i < rows.length - 2; i += 1) {
    let a = rows[i], b = rows[i + 1];
    if (a === void 0 || b === void 0)
      continue;
    let h = b.t - a.t;
    out.push(a);
    for (let j = 1;j < SMOOTH_STEPS; j += 1) {
      let u = j / SMOOTH_STEPS, u2 = u * u, u3 = u2 * u, v = (2 * u3 - 3 * u2 + 1) * a.v + (u3 - 2 * u2 + u) * h * (tangents[i] ?? 0) + (-2 * u3 + 3 * u2) * b.v + (u3 - u2) * h * (tangents[i + 1] ?? 0);
      out.push({ key: `${a.key}~${j}`, t: a.t + h * u, v, pad: a.pad });
    }
  }
  let penultimate = rows.at(-2);
  if (penultimate)
    out.push(penultimate);
  return out;
}, drawnValueAt = function(rows, t) {
  let pts = smoothRows(rows), first = pts.at(0);
  if (first === void 0)
    return 0;
  if (t <= first.t)
    return first.v;
  let lo = 0, hi = pts.length - 1;
  while (hi - lo > 1) {
    let mid = Math.floor((lo + hi) / 2);
    if ((pts[mid] ?? first).t <= t)
      lo = mid;
    else
      hi = mid;
  }
  let a = pts[lo] ?? first, b = pts[hi] ?? first;
  return t >= b.t ? b.v : a.v + (b.v - a.v) * (t - a.t) / (b.t - a.t || 1);
}, rowAt2 = (list, i) => list[i], SMOOTH_STEPS = 4, sign = (n) => n < 0 ? -1 : 1;

// effect-ui/chart-core/live-line/definition.ts
import { DateTime as DateTime6 } from "effect";
import { areaY, defineChart as defineChart2, lineY } from "@tanstack/charts";
import { crosshair } from "@tanstack/charts/crosshair";
import { scaleLinear as scaleLinear3 } from "@tanstack/charts/scales/linear";
import { scaleUtc as scaleUtc2 } from "d3-scale";

// effect-ui/chart-core/live-line/tooltip.ts
import { orderChartTooltipPoints, resolveChartTooltipAnchor } from "@tanstack/charts/tooltip/model";

// effect-ui/chart-core/live-line/placement.ts
import { resolveChartTooltipPlacement } from "@tanstack/charts/tooltip/model";

// effect-ui/chart-core/cartesian/tooltip-box-geometry.ts
function tooltipBoxTarget(props, size) {
  let offset = props.offset ?? 16, flipped = props.x + size.width + offset > props.containerWidth;
  return {
    left: Math.max(0, Math.min(flipped ? props.x - offset - size.width : props.x + offset, props.containerWidth - size.width)),
    top: Math.max(offset, Math.min(props.y - size.height / 2, props.containerHeight - size.height - offset)),
    flipped
  };
}

// effect-ui/chart-core/live-line/placement.ts
var familyTooltipPlacement = function(mode, bottomInset) {
  return {
    id: "heatmap-live-tooltip-placement",
    create: ({ element, schedulePosition }) => {
      let size, observer = new ResizeObserver((entries) => {
        let box = entries.at(-1)?.borderBoxSize[0];
        if (box !== void 0 && box.inlineSize > 0 && box.blockSize > 0)
          size = { width: Math.round(box.inlineSize), height: Math.round(box.blockSize) }, schedulePosition();
      });
      return observer.observe(element), element.classList.add("bottom-auto", "m-0", "absolute", "right-auto", "z-[1]", "left-[var(--bkm-tooltip-left)]", "top-[var(--bkm-tooltip-top)]", "w-max"), {
        destroy: () => observer.disconnect(),
        update: () => {},
        hide: () => {},
        position: ({ anchor, placement, offset = 16, scene }) => {
          let measured = size ??= { width: element.offsetWidth, height: element.offsetHeight };
          if (mode === "heatmap") {
            let target = tooltipBoxTarget({
              x: anchor.x,
              y: anchor.y,
              containerWidth: scene.width,
              containerHeight: scene.height - bottomInset,
              offset
            }, measured);
            element.style.setProperty("--bkm-tooltip-left", `${target.left}px`), element.style.setProperty("--bkm-tooltip-top", `${target.top}px`), element.dataset.placement = target.flipped ? "left" : "right";
          } else {
            let resolved = resolveChartTooltipPlacement(anchor, measured, { left: 0, top: 0, right: scene.width, bottom: scene.height }, placement, offset);
            element.style.setProperty("--bkm-tooltip-left", `${resolved.left}px`), element.style.setProperty("--bkm-tooltip-top", `${resolved.top}px`), element.dataset.placement = resolved.placement;
          }
          return !0;
        }
      };
    }
  };
};

// effect-ui/chart-core/live-line/tooltip.ts
var liveTooltip = function(id, lifecycle = {}) {
  return {
    id: "bklit-native-tooltip",
    __chartExtensionType: "tooltip",
    __chartTooltipHost: "dom",
    create(context) {
      let found = context.container.ownerDocument.getElementById(id);
      if (!(found instanceof HTMLElement))
        throw TypeError("Native tooltip requires its committed native body");
      let element = found, view = element.ownerDocument.defaultView, options = {}, painted, anchor = null, frame, hideTimer, position = () => {
        if (painted === void 0 || anchor === null)
          return;
        portal.position({
          scene: painted.scene,
          surface: painted.surface,
          anchor,
          ...options.placement === void 0 ? {} : { placement: options.placement },
          ...options.offset === void 0 ? {} : { offset: options.offset }
        });
      }, schedulePosition = () => {
        if (painted === void 0 || anchor === null || frame !== void 0)
          return;
        frame = view?.requestAnimationFrame(() => {
          frame = void 0, position();
        });
      }, portal = familyTooltipPlacement(lifecycle.placement ?? "live", lifecycle.bottomInset ?? 0).create({ container: context.container, element, schedulePosition }, {}), observer = view?.ResizeObserver === void 0 ? void 0 : new view.ResizeObserver(schedulePosition);
      observer?.observe(element), element.classList.add(...nativeTooltipClasses.split(" ")), element.setAttribute("role", "status"), element.setAttribute("aria-live", "polite"), element.hidden = !0;
      let hideNow = () => {
        if (painted = void 0, anchor = null, lifecycle.notifyBody !== !1)
          context.bodyChange()?.(null);
        portal.hide?.(), element.hidden = !0;
      };
      return {
        update: (next) => {
          options = next;
        },
        paint: (next) => {
          if (hideTimer !== void 0)
            view?.clearTimeout(hideTimer);
          hideTimer = void 0, painted = next;
          let snapshot = context.motion?.beforePaint(element);
          element.hidden = !1, element.className = options.className ? `ts-chart-tooltip ${nativeTooltipClasses} ${options.className}` : `ts-chart-tooltip ${nativeTooltipClasses}`, element.classList.add("[visibility:hidden]");
          let points = orderChartTooltipPoints(next.points, next.scene, options.sort);
          if (lifecycle.notifyBody !== !1)
            context.bodyChange()?.({
              element,
              points,
              primaryPoint: next.point,
              pinned: next.pinned,
              dismiss: context.dismiss,
              content: { rows: [] }
            });
          if (anchor = resolveChartTooltipAnchor(next.point, points, next.scene, next.pointer, options, next.focus), element.dataset.sticky = String(next.pinned), position(), element.classList.remove("[visibility:hidden]"), snapshot !== void 0)
            context.motion?.afterPaint(element, snapshot, options.motion);
        },
        hide: () => {
          if (hideTimer !== void 0)
            return;
          if ((lifecycle.holdMs ?? 0) > 0 && view !== null)
            hideTimer = view?.setTimeout(() => {
              hideTimer = void 0, hideNow();
            }, lifecycle.holdMs);
          else
            hideNow();
        },
        contains: (target) => target instanceof Node && element.contains(target),
        destroy: () => {
          if (hideTimer !== void 0)
            view?.clearTimeout(hideTimer);
          if (hideNow(), observer?.disconnect(), portal.destroy(), frame !== void 0)
            view?.cancelAnimationFrame(frame);
          context.motion?.destroy(element);
        }
      };
    }
  };
}, nativeTooltipClasses = "absolute z-[1] max-w-none p-0 border-none rounded-none bg-transparent text-inherit shadow-none [font:inherit] pointer-events-none [overflow-wrap:anywhere] select-none data-[sticky=true]:pointer-events-auto data-[sticky=true]:select-text bottom-auto m-0 right-auto w-max left-[var(--bkm-tooltip-left)] top-[var(--bkm-tooltip-top)]";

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

// effect-ui/chart-core/cartesian/tooltip-placement.ts
var bklitTooltipPlacement = function() {
  return {
    id: "bklit-native-tooltip-placement",
    create: ({ element }) => {
      let size, observer = new ResizeObserver((entries) => {
        let box = entries.at(-1)?.borderBoxSize[0];
        if (box !== void 0 && box.inlineSize > 0 && box.blockSize > 0)
          size = { width: Math.round(box.inlineSize), height: Math.round(box.blockSize) };
      });
      observer.observe(element), element.classList.add("bottom-auto", "m-0", "absolute", "right-auto", "z-[1]", "left-[var(--bkm-tooltip-left)]", "top-[var(--bkm-tooltip-top)]", "w-max");
      let showFlip = null, anchorX = NaN, anchorY = NaN, place = (x, y, measured, offset, scene) => {
        let flipped = x + measured.width + offset > scene.width, left = `${flipped ? x - offset - measured.width : x + offset}px`, top = `${y}px`;
        if (element.style.getPropertyValue("--bkm-tooltip-left") !== left)
          element.style.setProperty("--bkm-tooltip-left", left);
        if (element.style.getPropertyValue("--bkm-tooltip-top") !== top)
          element.style.setProperty("--bkm-tooltip-top", top);
        return flipped;
      };
      return {
        destroy: () => observer.disconnect(),
        hide: () => {
          showFlip = null, element.removeAttribute("data-bkm-settle");
        },
        update: () => {},
        position: ({ anchor, offset = 16, scene }) => {
          let measured = size ??= { width: element.offsetWidth, height: element.offsetHeight }, same = anchor.x === anchorX && anchor.y === anchorY;
          if (anchorX = anchor.x, anchorY = anchor.y, showFlip === null)
            element.removeAttribute("data-bkm-settle"), showFlip = place(anchor.x, anchor.y, { width: 180, height: 80 }, offset, scene), getComputedStyle(element).getPropertyValue("left"), element.setAttribute("data-bkm-settle", ""), place(anchor.x, anchor.y, measured, offset, scene);
          else if (same)
            place(anchor.x, anchor.y, measured, offset, scene);
          else
            element.removeAttribute("data-bkm-settle"), showFlip = place(anchor.x, anchor.y, measured, offset, scene);
          let side = showFlip ? "left" : "right";
          if (element.dataset.placement !== side)
            element.dataset.placement = side;
          return !0;
        }
      };
    }
  };
};

// effect-ui/chart-core/live-line/crosshair.ts
import { createMark } from "@tanstack/charts";
var crosshairGradient = function(id, color) {
  return {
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
  };
};
function crosshairRuleMark(options) {
  return createMark(() => ({
    id: options.id,
    focusGuideOnly: !0,
    channels: { x: { scale: "x", values: [] }, y: { scale: "y", values: [] } },
    render: ({ chart, surface, layout }) => ({
      nodes: [],
      focusGuides: [
        {
          key: options.id,
          markId: options.id,
          chart,
          surface,
          motion: options.motion,
          ...layout.measureText === void 0 ? {} : { measureText: layout.measureText },
          ...layout.typography?.direction === void 0 ? {} : { direction: layout.typography.direction },
          resolve: ({ focus, cursor }) => {
            let x = focus?.primary.x ?? cursor?.x?.position;
            if (x === void 0 || !Number.isFinite(x))
              return;
            return {
              kind: "group",
              key: options.id,
              className: `bkm-crosshair ${options.className}`,
              ariaHidden: !0,
              translateX: x,
              children: [
                {
                  kind: "rect",
                  key: `${options.id}:rule`,
                  x: -options.width / 2,
                  y: chart.y,
                  width: options.width,
                  height: chart.height,
                  style: { fill: options.paint }
                }
              ]
            };
          }
        }
      ]
    })
  }));
}

// effect-ui/chart-core/live-line/theme.ts
var bklitTheme = {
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
};

// effect-ui/chart-core/live-line/live-tail.ts
import { DateTime as DateTime2 } from "effect";
import { createMark as createMark2 } from "@tanstack/charts";
var liveTail = function(options) {
  let {
    id,
    parity,
    aT,
    aV,
    aSlope,
    bT,
    bV,
    dispV,
    tipT,
    stroke,
    strokeWidth,
    strokeOpacity,
    areaFloor,
    fill,
    fillOpacity,
    lead,
    still
  } = options;
  return createMark2(() => ({
    id,
    channels: {},
    render: ({ scales }) => {
      let sx = (t) => scales.x?.map(DateTime2.toDateUtc(DateTime2.makeUnsafe(t))) ?? Number.NaN, sy = (v) => scales.y?.map(v) ?? Number.NaN, xa = sx(aT), xb = sx(bT), xd = sx(tipT), ya = sy(aV), yb = sy(bV), yd = sy(dispV), yf = sy(areaFloor);
      if (![xa, xb, xd, ya, yb, yd, yf].every(Number.isFinite) || xb <= xa)
        return { nodes: [] };
      let h = bT - aT, curveA = [];
      for (let i = 0;i <= STEPS; i += 1) {
        let u = i / STEPS, u2 = u * u, u3 = u2 * u, v = (2 * u3 - 3 * u2 + 1) * aV + (u3 - 2 * u2 + u) * h * aSlope + (-2 * u3 + 3 * u2) * bV;
        curveA.push([xa + (xb - xa) * u, sy(v)]);
      }
      let curveB = [];
      for (let i = 0;i <= STEPS; i += 1) {
        let u = i / STEPS;
        curveB.push([xb + (xd - xb) * u, yb + (yd - yb) * (3 * u * u - 2 * u * u * u)]);
      }
      let motion = still ? " bkm-live-tail--still" : "", fills = [], paint = {
        ...fill === void 0 ? {} : { fill, stroke: fill },
        fillOpacity: 1,
        strokeWidth,
        lineJoin: "round"
      };
      if (fill !== void 0 && fill !== "") {
        let leadPx = lead.slice(0, -1).flatMap(([t, v]) => {
          let x = sx(t), y = sy(v);
          return Number.isFinite(x) && Number.isFinite(y) ? [[x, y]] : [];
        });
        if (leadPx.length > 0)
          fills.push({
            kind: "area",
            key: `${id}:area-l`,
            className: `bkm-live-tail-l${motion}`,
            points: [...leadPx, [xa, sy(aV)], [xa, yf], [leadPx[0]?.[0] ?? xa, yf]],
            style: paint
          });
        fills.push({
          kind: "area",
          key: `${id}:area-a`,
          className: `bkm-live-tail-a${motion}`,
          points: [...curveA, [xb, yf], [xa, yf]],
          style: paint
        });
      }
      let down = yd >= yb;
      if (fill !== void 0 && fill !== "" && Math.abs(yd - yb) > 0.25)
        fills.push({
          kind: "area",
          key: `${id}:area-w`,
          className: `bkm-live-tail-b ${down ? "bkm-live-tail-b--down" : "bkm-live-tail-b--up"}${motion}`,
          points: [...curveB, down ? [xb, yd] : [xd, yb]],
          style: paint
        });
      if (fill !== void 0 && fill !== "") {
        let top = Math.max(yb, yd);
        fills.push({
          kind: "area",
          key: `${id}:area-k`,
          className: `${down ? "bkm-live-tail-k" : "bkm-live-tail-x"}${motion}`,
          points: [
            [xb, top],
            [xd, top],
            [xd, yf],
            [xb, yf]
          ],
          style: paint
        });
      }
      let style = {
        stroke,
        strokeOpacity,
        strokeWidth,
        fill: "none",
        lineCap: "round",
        lineJoin: "round"
      }, children = fills.length > 0 ? [
        {
          kind: "group",
          key: `${id}:fill`,
          className: "bkm-live-fill",
          style: { opacity: fillOpacity },
          children: [wrap(`${id}:fill-rp`, fills)]
        }
      ] : [], lines = [
        {
          kind: "polyline",
          key: `${id}:line-a`,
          className: `bkm-live-tail-a${motion}`,
          points: curveA,
          style
        },
        {
          kind: "polyline",
          key: `${id}:line-b`,
          className: `bkm-live-tail-b ${yd >= yb ? "bkm-live-tail-b--down" : "bkm-live-tail-b--up"}${motion}`,
          points: curveB,
          style
        }
      ];
      return children.push(wrap(`${id}:line-rp`, lines)), {
        nodes: [
          {
            kind: "group",
            key: id,
            className: `bkm-live-tail bkm-tp${parity}`,
            ariaHidden: !0,
            children
          }
        ],
        points: []
      };
    }
  }), !1);
}, STEPS = 8, wrap = (key, nodes) => ({
  kind: "group",
  key,
  className: "bkm-live-rp",
  children: nodes
});

// effect-ui/chart-core/live-line/live-xlabels.ts
import { DateTime as DateTime3 } from "effect";
var liveXLabels = function(options) {
  let { id, times, rollMs, parity, padding, fontSize, format } = options;
  return {
    id,
    resolve: ({ scales, chart }) => {
      let { x } = scales, children = times.flatMap((time, i) => {
        let at = x?.map(DateTime3.toDateUtc(DateTime3.makeUnsafe(time + rollMs))) ?? Number.NaN;
        if (!Number.isFinite(at))
          return [];
        let texts = [];
        for (let step = 0;step < LABEL_POOL; step += 1) {
          let text = format(time + step * COMMIT_MS);
          if (texts.at(-1)?.text !== text)
            texts.push({ text, step });
        }
        let shown = texts.slice(0, X_POOL);
        return Array.from({ length: X_POOL }, (_, n) => {
          let entry = shown.at(n), window2 = entry === void 0 ? "" : ` ${labelWindow(entry.step, shown.at(n + 1)?.step)}`;
          return {
            kind: "label",
            key: `x-tick-label:slot:${i}:${n}`,
            className: `bkm-live-xlabel bkm-lbl${window2}`,
            x: at,
            y: chart.y + chart.height + padding + fontSize * 0.8,
            text: entry?.text ?? "",
            anchor: "middle",
            fontSize,
            style: { fill: "var(--chart-label)", fillOpacity: 1 }
          };
        });
      });
      return {
        nodes: [
          {
            kind: "group",
            key: id,
            className: `bkm-live-xlabels bkm-sp${parity}`,
            ariaHidden: !0,
            children
          }
        ]
      };
    }
  };
}, X_POOL = 3;

// effect-ui/chart-core/live-line/live-tip.ts
import { DateTime as DateTime4 } from "effect";
import { createMark as createMark3 } from "@tanstack/charts";
var liveTip = function(options) {
  let { id, time, value, color, stroke, dotSize, badge, labels, parity, ease } = options;
  return createMark3(() => ({
    id,
    channels: {},
    render: ({ scales, chart }) => {
      let x = scales.x?.map(DateTime4.toDateUtc(DateTime4.makeUnsafe(time))) ?? Number.NaN, y = scales.y?.map(value) ?? Number.NaN;
      if (!Number.isFinite(x) || !Number.isFinite(y))
        return { nodes: [] };
      let children = [
        {
          kind: "rule",
          key: `${id}:rule`,
          x1: chart.x,
          x2: x,
          y1: y,
          y2: y,
          style: { stroke, strokeOpacity: 0.25, strokeWidth: 1, strokeDasharray: "4 4" }
        }
      ], lx = ease ? 0 : x, ly = ease ? 0 : y, indicator = [];
      if (indicator.push({
        kind: "dot",
        key: `${id}:halo`,
        x: lx,
        y: ly,
        radius: dotSize + 2,
        style: { fill: color, fillOpacity: 0.1 }
      }, {
        kind: "dot",
        key: `${id}:dot`,
        x: lx,
        y: ly,
        radius: dotSize,
        style: { fill: color, stroke: "var(--chart-background)", strokeWidth: 2 }
      }), badge)
        for (let i = 0;i < LABEL_POOL; i += 1) {
          let label = labels.at(i), window2 = label === void 0 ? "bkm-lbl" : `bkm-lbl ${labelWindow(label.step, labels.at(i + 1)?.step)}`;
          indicator.push({
            kind: "rect",
            key: `${id}:badge:${i}`,
            className: window2,
            x: lx + BADGE_GAP,
            y: ly - BADGE_HEIGHT / 2,
            width: (label?.text.length ?? 0) * CHAR_WIDTH + BADGE_PAD,
            height: BADGE_HEIGHT,
            radius: 6,
            style: { fill: "var(--bkm-popover)", fillOpacity: 0.95 }
          }, {
            kind: "label",
            key: `${id}:badge-text:${i}`,
            className: `bkm-live-badge-text ${window2}`,
            x: lx + BADGE_GAP + 8,
            y: ly + BADGE_TEXT_DY,
            text: label?.text ?? "",
            anchor: "start",
            fontSize: 11,
            fontWeight: 500
          });
        }
      return children.push({
        kind: "group",
        key: `${id}:indicator`,
        className: "bkm-live-indicator",
        ...ease ? { translateX: x, translateY: y } : {},
        children: indicator
      }), {
        nodes: [
          {
            kind: "group",
            key: id,
            className: ease ? `bkm-live-tip bkm-dp${parity} bkm-sp${parity}` : `bkm-live-tip bkm-sp${parity}`,
            ariaHidden: !0,
            children
          }
        ],
        points: []
      };
    }
  }), ease ? !1 : void 0);
}, BADGE_HEIGHT = 24, BADGE_GAP = 12, CHAR_WIDTH = 7.5, BADGE_PAD = 16, BADGE_TEXT_DY = 4;

// effect-ui/chart-core/live-line/ylabels-definition.ts
import { DateTime as DateTime5 } from "effect";
import { createMark as createMark4, defineChart } from "@tanstack/charts";
import { scaleLinear as scaleLinear2 } from "@tanstack/charts/scales/linear";
import { scaleUtc } from "d3-scale";
var buildLiveYAxisDefinition = function(input) {
  return defineChart({
    marks: [
      createMark4(() => ({
        id: "live:ylabels-domain",
        channels: {},
        render: () => ({ nodes: [] })
      }))
    ],
    scales: {
      x: {
        scale: scaleUtc().domain([
          DateTime5.toDateUtc(DateTime5.makeUnsafe(input.xDomain[0])),
          DateTime5.toDateUtc(DateTime5.makeUnsafe(input.xDomain[1]))
        ]),
        axis: { line: !1, ticks: !1, tickLabels: !1 }
      },
      y: {
        scale: scaleLinear2().domain([input.yDomain[0], input.yDomain[1]]),
        side: input.yPosition,
        axis: {
          line: !1,
          ticks: {
            values: input.yTicks,
            size: 0,
            padding: input.yLabelPad,
            format: (v) => input.formatValue(v)
          },
          tickLabels: {
            fontSize: 12,
            fontWeight: 400,
            fill: "var(--chart-label)",
            thin: !1,
            dy: ({ position }) => Y_LABEL_DY + clampedOffset(position - input.margin.top, input.plotHeight),
            opacity: ({ value, position }) => input.yLeaving.includes(value) ? 0 : edgeOpacity(position - input.margin.top, input.plotHeight),
            motion: { transition: Y_TICK_SPRING }
          }
        }
      }
    },
    margin: input.margin,
    theme: bklitTheme,
    focus: !1,
    tooltip: !1
  });
}, Y_LABEL_DY = 12.5;

// effect-ui/chart-core/live-line/definition.ts
var areaFillRamp = function(rows, input) {
  let curvePeak = Number.NEGATIVE_INFINITY;
  for (let r of rows)
    if (!r.pad)
      curvePeak = Math.max(curvePeak, r.v);
  let [yLo, yHi] = input.yDomain, plotBottom = input.margin.top + input.plotHeight, peakPx = Number.isFinite(curvePeak) ? input.margin.top + (yHi - curvePeak) / (yHi - yLo || 1) * input.plotHeight : input.margin.top;
  return { top: Math.round(peakPx * 100) / 100, bottom: Math.round(plotBottom * 100) / 100 };
}, lineGradient = function(id, stroke) {
  return {
    id,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 1,
    stops: [
      { offset: 0, color: stroke, opacity: 1 },
      { offset: 1, color: stroke, opacity: 0.6 }
    ]
  };
}, tailSpan = function(rows, tip) {
  let a = rows.at(-2), b = rows.at(-1);
  if (!tip || !a || !b)
    return;
  if (rows.length < 4 || a.pad || b.pad)
    return;
  return { a, b, tip };
}, tailLineOpacity = function(rows, tail) {
  let { POSITIVE_INFINITY: vMin, NEGATIVE_INFINITY: vMax } = Number;
  for (let [i, r] of rows.entries())
    if (!r.pad && i > 0 && i < rows.length - 1)
      vMin = Math.min(vMin, r.v), vMax = Math.max(vMax, r.v);
  let midV = (tail.a.v + tail.b.v) / 2;
  return vMax > vMin ? 0.6 + 0.4 * Math.min(1, Math.max(0, (midV - vMin) / (vMax - vMin))) : 1;
}, tailMark = function(input, rows, pathRows, tail) {
  return liveTail({
    id: "live:tail",
    parity: input.badgeParity,
    aT: tail.a.t,
    aV: tail.a.v,
    aSlope: monotoneTangent(rows, rows.length - 2),
    bT: tail.b.t,
    bV: tail.b.v,
    dispV: input.dispV,
    tipT: tail.tip.t,
    stroke: input.stroke,
    strokeWidth: input.strokeWidth,
    strokeOpacity: tailLineOpacity(rows, tail),
    areaFloor: input.areaFloor,
    ...input.fill ? { fill: input.stroke } : {},
    fillOpacity: AREA_OPACITY,
    lead: pathRows.slice(-(3 * SMOOTH_STEPS + 1)).map((r) => [r.t, r.v]),
    still: input.still
  });
}, pillCrosshair = function(input) {
  return crosshair({
    x: {
      stroke: "transparent",
      label: input.showCrosshair && input.showPill ? {
        format: (value) => input.formatTime(value.getTime()),
        fill: "var(--chart-date-pill-foreground)",
        stroke: "var(--chart-date-pill-background)",
        strokeWidth: PILL_HALO,
        fontSize: 14,
        fontWeight: 500,
        offset: PILL_OFFSET
      } : !1
    },
    y: !1,
    marker: input.showDots ? {
      radius: input.hoverDotSize,
      fill: input.stroke,
      stroke: "var(--chart-background)",
      strokeWidth: 2
    } : !1,
    motion: !1
  });
}, liveTooltip2 = function(boxMotion, uid) {
  return {
    use: liveTooltip(`${uid}-tooltip`),
    anchor: (_points, context) => ({
      x: context.pointer?.x ?? context.focus.primary.x,
      y: context.plot.y - TOOLTIP_OFFSET
    }),
    placement: ["bottom-right", "bottom-left"],
    offset: TOOLTIP_OFFSET,
    portal: bklitTooltipPlacement(),
    className: String.raw`bkm-live-tooltip bottom-auto m-0 absolute right-auto w-max z-[1] left-[var(--bkm-tooltip-left)] top-[var(--bkm-tooltip-top)]`,
    sticky: !1,
    motion: boxMotion
  };
}, buildLiveDefinition = function(input) {
  let { rows, uid, stroke, strokeWidth, tooltipEnabled } = input, pathRows = smoothRows(rows), common = {
    x: (d) => DateTime6.toDateUtc(DateTime6.makeUnsafe(d.t)),
    y: (d) => d.v,
    key: (d) => d.key,
    z: () => input.dataKey
  }, lineId = `${uid}-live-line`, gradients = [lineGradient(lineId, stroke)], marks = [], fillRamp = areaFillRamp(rows, input);
  if (input.fill)
    marks.push(areaY(pathRows, {
      id: "live:area",
      ...common,
      y1: input.areaFloor,
      y2: (d) => d.pad ? input.areaFloor : d.v,
      fill: stroke,
      fillOpacity: AREA_OPACITY,
      stroke: "none"
    }));
  marks.push(lineY(pathRows, { id: LINE_ID2, ...common, stroke: `url(#${lineId})`, strokeWidth }));
  let tail = tailSpan(rows, input.tip);
  if (tail)
    marks.push(tailMark(input, rows, pathRows, tail));
  if (input.tip)
    marks.push(liveTip({
      id: "live:tip",
      time: input.tip.t,
      value: input.tip.v,
      color: input.dotColor,
      stroke,
      dotSize: input.dotSize,
      badge: input.badge,
      labels: input.badgeLabels,
      parity: input.badgeParity,
      ease: input.tipEase
    }));
  if (tooltipEnabled) {
    if (input.showCrosshair)
      gradients.push(crosshairGradient("live-crosshair", "var(--chart-crosshair)")), marks.push(crosshairRuleMark({
        id: "live:crosshair",
        paint: `url(#${uid}-live-crosshair)`,
        width: 1,
        motion: !1,
        className: "bkm-live-rule"
      }));
    marks.push(pillCrosshair(input));
  }
  let tailFocus = tail ? {
    tipT: tail.tip.t,
    bT: tail.b.t,
    bV: tail.b.v,
    pxPerMs: input.pxPerMs,
    pxPerValue: input.plotHeight / (input.yDomain[1] - input.yDomain[0] || 1)
  } : void 0;
  return { definition: defineChart2({
    marks,
    controls: [
      liveXLabels({
        id: "live:xlabels",
        times: input.xTickTimes,
        rollMs: input.rollMs,
        parity: input.badgeParity,
        padding: X_TICK_PADDING,
        fontSize: 12,
        format: (t) => input.formatTime(t)
      })
    ],
    motion: {
      path: {
        update: "rolling",
        x: "shift",
        y: input.yJump ? "fixed" : "reproject",
        fallback: "snap"
      },
      transition: {
        type: "tween",
        duration: input.rollMs,
        easing: input.easing
      }
    },
    scales: {
      x: {
        scale: scaleUtc2().domain([
          DateTime6.toDateUtc(DateTime6.makeUnsafe(input.xDomain[0])),
          DateTime6.toDateUtc(DateTime6.makeUnsafe(input.xDomain[1]))
        ]),
        axis: { line: !1, ticks: !1, tickLabels: !1 }
      },
      y: {
        scale: scaleLinear3().domain([input.yDomain[0], input.yDomain[1]]),
        side: input.yPosition,
        axis: { line: !1, ticks: !1, tickLabels: !1 }
      }
    },
    margin: input.margin,
    theme: bklitTheme,
    gradients,
    clip: !0,
    ...tooltipEnabled ? { focus: liveFocus(input.hoverBounds, tailFocus) } : {},
    maxFocusDistance: Number.POSITIVE_INFINITY,
    focusRing: !1,
    tooltip: tooltipEnabled ? liveTooltip2(tooltipBoxMotion(input.tooltipBox), uid) : !1
  }), fillRamp };
}, TOOLTIP_OFFSET = 16, liveRowOf = (point) => isLiveRow(point?.datum) ? point.datum : void 0;
function isLiveRow(value) {
  return typeof value === "object" && value !== null && "key" in value && typeof value.key === "string" && "t" in value && typeof value.t === "number" && "v" in value && typeof value.v === "number" && "pad" in value && typeof value.pad === "boolean";
}
var X_TICK_PADDING = 14, AREA_OPACITY = 0.1, PILL_HALO = 22, PILL_OFFSET = X_TICK_PADDING, LINE_ID2 = "live:line";

// effect-ui/chart-core/live-line/live-css.ts
var liveCss = function(lerp) {
  let headEase = stairEasing(headEasing(lerp), settleMs2(lerp)), scope = '[data-bkm-chart="liveline"]', indices = Array.from({ length: LABEL_POOL + 1 }, (_, index) => `[data-bkm-chart="liveline"] .bkm-s${index}{--bkm-s:${index}}[data-bkm-chart="liveline"] .bkm-e${index}{--bkm-e:${index}}`).join("");
  return `[data-bkm-chart="liveline"]{--bkm-live-head-ease:${headEase}}${indices}`;
}, settleMs2 = (lerp) => Math.round(settleFrames(lerp) * FRAME_MS);

// effect-ui/chart-core/live-line/built.ts
var liveBuilt = function({
  frame,
  width,
  margin,
  plotMargin,
  innerHeight,
  windowSecs,
  numXTicks,
  lerpSpeed,
  pxPerMs,
  uid,
  dataKey: key,
  momentumStroke,
  dotColor,
  line,
  xAxis,
  yAxis,
  tooltipCfg,
  tooltipEnabled,
  formatValue,
  formatTime
}) {
  let xTickTimes = (() => {
    let start = frame?.xDomain[0] ?? 0, labelWidth = Math.max(formatTime(start).length, formatTime(start + windowSecs * 1000).length) * 7.2, available = Math.max(0, (width || 800) - margin.left - margin.right), n = Math.max(2, Math.min(xAxis?.numTicks ?? numXTicks, Math.floor(available / (labelWidth + 12)) + 1));
    return Array.from({ length: n }, (_, i) => start + i * windowSecs * 1000 / (n - 1) - (frame?.rollMs ?? 0));
  })(), hoverBounds = (() => ({
    left: margin.left,
    right: (width || 800) - margin.right,
    top: margin.top,
    bottom: margin.top + innerHeight
  }))(), pad = (() => {
    let rows = frame?.rows ?? [], first = rows.findIndex((r) => !r.pad), start = rows.at(1), firstReal = rows.at(first);
    return first > 1 && firstReal !== void 0 && start !== void 0 ? Math.round((firstReal.t - start.t) * pxPerMs * 10) / 10 : 0;
  })(), labels = (() => frame ? headLabels(frame.disp0, frame.tip?.v ?? 0, lerpSpeed, formatValue) : [])(), headCss = (() => liveCss(lerpSpeed))(), introEase = (() => introEasing(lerpSpeed, frame?.rollMs ?? 600))(), introEaseCss = (() => sampledEasing(introEase))();
  return { built: (() => frame ? buildLiveDefinition({
    rows: frame.rows,
    xDomain: frame.xDomain,
    yDomain: frame.yDomain,
    areaFloor: frame.areaFloor,
    margin: plotMargin,
    uid,
    dataKey: key,
    stroke: momentumStroke,
    strokeWidth: line?.strokeWidth ?? 2,
    dotColor,
    dotSize: line?.dotSize ?? 4,
    fill: line?.fill !== !1,
    badge: line?.badge !== !1,
    badgeLabels: labels,
    badgeParity: frame.parity,
    dispV: frame.disp0,
    pxPerMs,
    still: frame.seed,
    tipEase: !frame.intro && !frame.seed,
    yJump: frame.jump,
    tip: frame.tip,
    rollMs: frame.rollMs,
    easing: frame.intro ? introEase : (p) => Math.floor(p * commitSteps(frame.rollMs)) / commitSteps(frame.rollMs),
    xTickTimes,
    hoverBounds,
    formatTime,
    formatValue: yAxis?.formatValue ?? formatValue,
    yPosition: yAxis?.position ?? "left",
    plotHeight: innerHeight,
    showCrosshair: tooltipCfg?.showCrosshair !== !1,
    showDots: tooltipCfg?.showDots !== !1,
    hoverDotSize: (tooltipCfg?.dotSize ?? 5) * (tooltipCfg?.dotScale ?? 1),
    showPill: xAxis !== void 0,
    tooltipEnabled,
    ...tooltipCfg === void 0 ? {} : { tooltipBox: tooltipCfg }
  }) : null)(), hoverBounds, pad, headCss, introEaseCss };
};

// effect-ui/chart-core/live-line/host-style.ts
var liveHostVars = ({
  frame,
  pad,
  bklitWidth,
  plotRight,
  plotLeft,
  clipExt,
  lerpSpeed,
  introEaseCss,
  fillRamp
}) => ({
  "--bkm-live-roll": `${frame?.rollMs ?? 600}ms`,
  "--bkm-live-pad": `${pad}px`,
  "--bkm-live-ax": `${Math.round((frame?.roll.x ?? 0) * 100) / 100}px`,
  "--bkm-live-ak": Math.round((frame?.roll.ak ?? 1) * 1e4) / 1e4,
  "--bkm-live-xa": `${Math.round((frame?.roll.xa ?? 0) * 100) / 100}px`,
  "--bkm-live-b0": Math.round((frame?.roll.b0 ?? 0) * 1e4) / 1e4,
  "--bkm-live-ry-s": Math.round((frame?.roll.s ?? 1) * 1e5) / 1e5,
  "--bkm-live-ry-t": `${Math.round((frame?.roll.t ?? 0) * 100) / 100}px`,
  "--bkm-live-ry-d": `${Math.round((frame?.roll.d ?? 0) * 100) / 100}px`,
  "--bkm-live-roll-ease": frame?.intro === !0 ? introEaseCss : stepEase(frame?.rollMs ?? 600),
  "--bkm-live-ext": `${Math.round(clipExt * 100) / 100}px`,
  "--bkm-live-settle": `${settleMs2(lerpSpeed)}ms`,
  "--bkm-live-k": frame && !frame.intro && !frame.seed ? Math.round(frame.k * 1000) / 1000 : 1,
  "--bkm-live-dy": frame && !frame.intro && !frame.seed ? `${Math.round(frame.dy * 100) / 100}px` : "0px",
  "--bkm-live-fade-x0": `${plotLeft}px`,
  "--bkm-live-fade": `${Math.round(bklitWidth * 0.04 * 10) / 10}px`,
  "--bkm-live-fill-top": `${fillRamp.top}px`,
  "--bkm-live-fill-bottom": `${fillRamp.bottom}px`,
  "--bkm-live-cut": `${Math.floor(frame?.roll.xa ?? plotRight)}px`,
  "--bkm-live-shift": Math.round((frame?.roll.x ?? 0) * 100) / 100
});

// effect-ui/chart-core/live-line/live-format.ts
import { DateTime as DateTime7 } from "effect";
var pad2 = (n) => String(n).padStart(2, "0"), defaultFormatTime = (ms) => {
  let d = DateTime7.toDateUtc(DateTime7.makeUnsafe(ms));
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}, defaultFormatValue = (v) => v.toFixed(2);

// effect-ui/chart-core/live-line/pulse.ts
var pulseCss = function(dotSize) {
  let rules = [];
  for (let k = 0;k < SLICES; k += 1) {
    let p0 = k / SLICES, p1 = (k + 1) / SLICES, r1 = dotSize * (1 + (REACH - 1) * p1), s0 = (1 + (REACH - 1) * p0) / (1 + (REACH - 1) * p1), a0 = OPACITY_FROM * (1 - p0), a1 = OPACITY_FROM * (1 - p1), pct = (p) => `${Math.round(p * 1e5) / 1000}%`, hidden = `opacity:0;scale:${s0}`;
    rules.push(`@keyframes bkm-pr${k}{0%{${hidden}}${k > 0 ? `${pct(p0 - EDGE)}{${hidden}}` : ""}${pct(p0)}{opacity:${a0};scale:${s0}}${pct(p1)}{opacity:${a1};scale:1}${k < SLICES - 1 ? `${pct(p1 + EDGE)}{opacity:0;scale:1}` : ""}100%{opacity:0;scale:1}}`, `.bkm-pr${k}{--bkm-pr-size:${2 * r1 + STROKE}px;--bkm-pr-margin:${-(r1 + STROKE / 2)}px 0 0 ${-(r1 + STROKE / 2)}px;--bkm-pr-animation:bkm-pr${k}}`);
  }
  return rules.join(`
`);
}, SLICES = 12, REACH = 3.5, STROKE = 1.5, OPACITY_FROM = 0.5, EDGE = 0.0005;
function createLivePulse(parent) {
  let root = document.createElement("div");
  root.className = "bkm-pr-mask inset-0 overflow-hidden pointer-events-none", root.setAttribute("aria-hidden", "true"), root.dataset.bkmLivePulse = "";
  let css = document.createElement("style"), tip = document.createElement("div"), mask = document.createElement("div");
  mask.className = "bkm-pr-mask [width:var(--bkm-pulse-mask-size)] [height:var(--bkm-pulse-mask-size)] [margin:var(--bkm-pulse-mask-margin)] [mask-image:var(--bkm-pulse-mask)] [color:var(--bkm-pulse-color)]", tip.append(mask), root.append(css, tip), parent.append(root);
  let size = -1;
  return {
    update(frame, color, dotSize, width, innerHeight, margin, enabled) {
      let point = frame.tip;
      if (root.hidden = !enabled || point === void 0 || frame.seed || frame.intro, root.hidden || point === void 0)
        return;
      let [x0, x1] = frame.xDomain, [y0, y1] = frame.yDomain, x = margin.left + (point.t - x0) / (x1 - x0 || 1) * (width - margin.left - margin.right), y = margin.top + (y1 - point.v) / (y1 - y0 || 1) * innerHeight;
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        root.hidden = !0;
        return;
      }
      if (dotSize !== size)
        size = dotSize, css.textContent = pulseCss(size), mask.replaceChildren(...Array.from({ length: 12 }, (_, index) => {
          let slice = document.createElement("div");
          return slice.className = `bkm-pr bkm-pr [width:var(--bkm-pr-size)] [height:var(--bkm-pr-size)] [margin:var(--bkm-pr-margin)] [animation:var(--bkm-pr-animation)_1500ms_linear_infinite]${index}`, slice;
        }));
      tip.className = `bkm-live-pulse-ov bkm-dp [left:var(--bkm-pulse-left)] [top:var(--bkm-pulse-top)]${frame.parity}`, tip.style.setProperty("--bkm-pulse-left", `${x}px`), tip.style.setProperty("--bkm-pulse-top", `${y}px`);
      let hole = dotSize + 1, box = 7 * dotSize + 4;
      mask.style.setProperty("--bkm-pulse-mask-size", `${box}px`), mask.style.setProperty("--bkm-pulse-mask-margin", `${-box / 2}px`), mask.style.setProperty("--bkm-pulse-mask", `radial-gradient(circle at center, transparent ${hole - 0.25}px, #000 ${hole + 0.25}px)`), mask.style.setProperty("--bkm-pulse-color", color);
    },
    hide() {
      root.hidden = !0;
    },
    destroy() {
      root.remove();
    }
  };
}
function createLivePillFilter(parent) {
  let svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "0"), svg.setAttribute("height", "0"), svg.setAttribute("aria-hidden", "true"), svg.classList.add("absolute");
  let add = (tag, attrs, container) => {
    let element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (let [key, value] of Object.entries(attrs))
      element.setAttribute(key, value);
    return container.append(element), element;
  }, filter = add("filter", {
    id: "bkm-live-pill",
    x: "-60%",
    y: "-400%",
    width: "220%",
    height: "900%",
    "color-interpolation-filters": "sRGB"
  }, svg);
  add("feMorphology", { operator: "dilate", radius: "14 0", in: "SourceGraphic", result: "d" }, filter), add("feMorphology", { operator: "erode", radius: "8 0", in: "d", result: "c" }, filter), add("feGaussianBlur", { stdDeviation: "8", in: "c", result: "b" }, filter);
  let transfer = add("feComponentTransfer", { in: "b", result: "t" }, filter);
  return add("feFuncA", { type: "linear", slope: "16", intercept: "-7.2" }, transfer), add("feFlood", { class: "[flood-color:var(--chart-date-pill-background)]", result: "f" }, filter), add("feComposite", { in: "f", in2: "t", operator: "in" }, filter), parent.append(svg), () => svg.remove();
}

// effect-ui/chart-core/live-line/glide.ts
var glideAt = function(a, time) {
  return CROSSHAIR_GLIDE.sample(time - a.start, { from: a.from, to: a.to, velocity: a.velocity });
}, retarget = function(a, to, time) {
  let now = glideAt(a, time);
  a.from = now.value, a.velocity = now.velocity, a.to = to, a.start = time;
}, lineYAt = function(f, r, time, layout, top, height, x) {
  let e = rollEase(r, time), tAt = layout.x0 + (x - (r ? r.x * (1 - e) : 0) - layout.left) / (layout.pxPerMs || 1), pts = f.rows.filter((row) => !row.pad);
  if (f.tip)
    pts.push({ key: "tip", t: f.tip.t, v: f.tip.v, pad: !1 });
  let v = pts[0]?.v ?? 0, lo = 0, hi = pts.length - 1;
  if (pts.length > 1 && tAt > (pts[0]?.t ?? 0)) {
    while (hi - lo > 1) {
      let mid = Math.floor((lo + hi) / 2);
      if ((pts[mid]?.t ?? 0) <= tAt)
        lo = mid;
      else
        hi = mid;
    }
    let a = pts.at(lo), b = pts.at(hi);
    if (a !== void 0 && b !== void 0)
      v = tAt >= b.t ? b.v : a.v + (b.v - a.v) * (tAt - a.t) / (b.t - a.t || 1);
  }
  let [y0, y1] = f.yDomain, ry = rollYAt(r, time);
  return ry.s * (top + (y1 - v) * height / (y1 - y0 || 1)) + ry.t;
}, CROSSHAIR_GLIDE = springOf(CROSSHAIR_SPRING, REST_PX);
function createCrosshairGlide(element, read, clock) {
  let current = null, clear = () => {
    element.removeAttribute("data-bkm-pglide"), element.style.removeProperty("--bkm-pgx"), element.style.removeProperty("--bkm-pgy");
  }, stop = () => {
    if (current !== null)
      cancelAnimationFrame(current.raf);
    current = null, clear();
  };
  return { glideTo: (x) => {
    let view = read(), time = clock();
    if (view.frame === null)
      return;
    let y = lineYAt(view.frame, view.roll, time, view, view.top, view.height, x);
    if (current === null) {
      current = {
        x: { from: x, to: x, velocity: 0, start: time },
        y: { from: y, to: y, velocity: 0, start: time },
        raf: 0
      };
      return;
    }
    let g = current;
    if (retarget(g.x, x, time), retarget(g.y, y, time), element.style.setProperty("--bkm-pgx", (g.x.from - x).toFixed(2)), element.style.setProperty("--bkm-pgy", (g.y.from - y).toFixed(2)), element.dataset.bkmPglide = "", g.raf)
      return;
    let step = (time) => {
      let now = current;
      if (now === null)
        return;
      let x = glideAt(now.x, time), y = glideAt(now.y, time);
      if (x.done && y.done) {
        now.x = { from: now.x.to, to: now.x.to, velocity: 0, start: time }, now.y = { from: now.y.to, to: now.y.to, velocity: 0, start: time }, now.raf = 0, clear();
        return;
      }
      element.style.setProperty("--bkm-pgx", (x.value - now.x.to).toFixed(2)), element.style.setProperty("--bkm-pgy", (y.value - now.y.to).toFixed(2)), element.dataset.bkmPglide = "", now.raf = requestAnimationFrame(step);
    };
    g.raf = requestAnimationFrame(step);
  }, stop, destroy: stop };
}

// effect-ui/chart-core/live-line/focus-resource.ts
function createLiveFocusResource(element, read, clock) {
  let glide = createCrosshairGlide(element, read, clock), priorCursor = null, box = null, previousFrame = null, tickAt = 0, edgeFrame = 0, atEdge = !1, clearVar = (name) => element.style.removeProperty(name), stopEdge = () => {
    cancelAnimationFrame(edgeFrame), edgeFrame = 0, delete element.dataset.bkmKedge, clearVar("--bkm-kex"), clearVar("--bkm-key");
  }, edge = () => {
    let keep = atEdge;
    stopEdge();
    let view = read(), { frame, cursor } = view;
    if (frame === null || frame.seed || cursor === null || cursor.key === "live:cursor") {
      atEdge = !1;
      return;
    }
    let kx = view.left + (cursor.t - view.x0) * view.pxPerMs;
    if (!frame.jump || !element.hasAttribute("data-bkm-jump")) {
      atEdge = kx < view.left;
      return;
    }
    let pinned = keep && kx < view.left;
    if (!pinned && kx >= view.left) {
      atEdge = !1;
      return;
    }
    let yAt = (x) => view.top + (frame.yDomain[1] - drawnValueAt(frame.rows, view.x0 + (x - view.left) / (view.pxPerMs || 1))) * view.height / (frame.yDomain[1] - frame.yDomain[0] || 1), at = yAt(view.left), write = () => {
      let shift = Number.parseFloat(getComputedStyle(element).getPropertyValue("--bkm-fxr")) || 0, x = pinned ? view.left : Math.max(view.left, kx + shift);
      return atEdge = x <= view.left, element.style.setProperty("--bkm-kex", (x - view.left).toFixed(2)), element.style.setProperty("--bkm-key", (yAt(x - shift) - at).toFixed(2)), shift;
    };
    element.dataset.bkmKedge = "", write();
    let step = () => {
      if (write() === 0) {
        edgeFrame = 0;
        return;
      }
      edgeFrame = requestAnimationFrame(step);
    };
    edgeFrame = requestAnimationFrame(step);
  }, apply = () => {
    let view = read(), cursor = view.cursor;
    if (cursor === priorCursor && view.frame === previousFrame)
      return;
    if (priorCursor = cursor, view.frame !== previousFrame) {
      if (previousFrame = view.frame, tickAt = clock(), cursor !== null)
        element.style.setProperty("--bkm-fxd", "0ms");
    }
    if (cursor === null) {
      glide.stop(), stopEdge(), atEdge = !1;
      for (let name of ["--bkm-fx", "--bkm-kx", "--bkm-pl"])
        clearVar(name);
      delete element.dataset.bkmKfx, delete element.dataset.bkmLiveScrubbing;
      return;
    }
    if (element.dataset.bkmLiveScrubbing = "", cursor.key === "live:cursor") {
      stopEdge(), atEdge = !1, delete element.dataset.bkmKfx, clearVar("--bkm-kx"), element.style.setProperty("--bkm-fx", cursor.x.toFixed(1)), glide.glideTo(cursor.x);
      return;
    }
    glide.stop(), clearVar("--bkm-fx"), element.style.setProperty("--bkm-kx", (view.left + (cursor.t - view.x0) * view.pxPerMs).toFixed(2)), element.style.setProperty("--bkm-pl", view.left.toFixed(2)), element.style.setProperty("--bkm-fxd", `${-Math.round(clock() - tickAt)}ms`), element.dataset.bkmKfx = "", edge();
  }, drop = () => {
    box = null;
  }, move = (event) => {
    let view = read();
    box ??= element.getBoundingClientRect();
    let x = event.clientX - box.left, y = event.clientY - box.top;
    if (view.cursor?.key === "live:cursor" && x >= view.left && x <= view.right && y >= view.top && y <= view.bottom)
      element.style.setProperty("--bkm-fx", x.toFixed(1)), glide.glideTo(x);
  }, swallow = (event) => {
    if (event instanceof PointerEvent && event.pointerType === "touch")
      event.stopPropagation();
  }, types = ["pointerdown", "pointermove", "pointerup", "pointerover", "pointerenter", "click"];
  for (let type of types)
    element.addEventListener(type, swallow, !0);
  let resize = new ResizeObserver(drop);
  return resize.observe(element), element.addEventListener("pointermove", move), element.addEventListener("pointerenter", drop), window.addEventListener("scroll", drop, { capture: !0, passive: !0 }), window.addEventListener("resize", drop), {
    apply,
    destroy() {
      glide.destroy(), stopEdge(), resize.disconnect();
      for (let type of types)
        element.removeEventListener(type, swallow, !0);
      element.removeEventListener("pointermove", move), element.removeEventListener("pointerenter", drop), window.removeEventListener("scroll", drop, { capture: !0 }), window.removeEventListener("resize", drop);
    }
  };
}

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

// effect-ui/chart-core/live-line/host.ts
var renderer = motion({ initial: !1 });

class LiveLineHost {
  #props;
  #configuration;
  #state;
  #cursor;
  #observeCursor;
  #focusResource;
  #hold;
  #root = document.createElement("div");
  #surface = document.createElement("div");
  #labels = document.createElement("div");
  #style = document.createElement("style");
  #observer;
  #clock;
  #wallClock;
  #observeClock;
  #id;
  #observeTooltip;
  #lastTooltip = null;
  #pulse;
  #releaseFilter;
  #chart;
  #labelChart;
  #paintedFrame = null;
  #labelDomain;
  #labelInterval = 0;
  #width = 0;
  #frame = 0;
  #resizeFrame = 0;
  #destroyed = !1;
  #clockNeeded = !0;
  #lastTime = 0;
  #displayFrameMs = 16.666666666666668;
  #measureLeft = 8;
  #bestFrame = Number.POSITIVE_INFINITY;
  constructor(element, props, id, state, clock, observeSize, observeClock, wallClock, observeTooltip, observeCursor, cursor, needsClock) {
    this.#clockNeeded = needsClock, this.#cursor = cursor, this.#observeCursor = observeCursor, this.#props = props, this.#configuration = props, this.#id = id, this.#state = state, this.#clock = clock, this.#wallClock = wallClock, this.#observeTooltip = observeTooltip, this.#observeClock = observeClock, this.#root.dataset.bkmChart = "liveline", this.#root.dataset.uid = id, this.#root.classList.add("w-full"), this.#root.classList.add("relative"), this.#labels.dataset.bkmLiveYlabels = "", this.#labels.setAttribute("aria-hidden", "true"), this.#labels.className = "absolute inset-0 pointer-events-none", this.#root.append(this.#style, this.#labels, this.#surface), element.append(this.#root), this.#pulse = createLivePulse(this.#root), this.#releaseFilter = createLivePillFilter(this.#root), this.#observer = new ResizeObserver(() => {
      cancelAnimationFrame(this.#resizeFrame), this.#resizeFrame = requestAnimationFrame(() => {
        let width = Math.round(this.#root.getBoundingClientRect().width);
        if (width !== this.#width) {
          if (this.#width = width, observeSize(width), this.#paint(), this.#clockNeeded && this.#frame === 0)
            this.#frame = requestAnimationFrame(this.#tick);
        }
      });
    }), this.#observer.observe(this.#root), this.#hold = createKeyboardHold(this.#root, () => this.#chart?.interaction), this.#focusResource = createLiveFocusResource(this.#root, () => {
      let { margin, innerHeight, plot } = liveMetrics(this.#props, this.#width, this.#state.state);
      return {
        frame: this.#state.frame,
        roll: this.#state.state.roll,
        cursor: this.#cursor,
        left: margin.left,
        right: this.#width - margin.right,
        bottom: margin.top + innerHeight,
        x0: this.#state.frame?.xDomain[0] ?? 0,
        pxPerMs: plot.pxPerMs,
        top: margin.top,
        height: innerHeight
      };
    }, this.#clock);
  }
  #tick = (time) => {
    if (this.#destroyed)
      return;
    let diff = time - this.#lastTime;
    if (this.#measureLeft > 0) {
      if (this.#lastTime > 0 && diff >= 4)
        this.#bestFrame = Math.min(this.#bestFrame, diff);
      if (this.#measureLeft -= 1, this.#measureLeft === 0 && this.#bestFrame <= 50)
        for (let hz of [30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 240]) {
          let period = 1000 / hz;
          if (Math.abs(period - this.#bestFrame) < Math.abs(this.#displayFrameMs - this.#bestFrame))
            this.#displayFrameMs = period;
        }
    }
    this.#lastTime = time, this.#frame = requestAnimationFrame(this.#tick), this.#observeClock({
      timeOrigin: performance.timeOrigin,
      now: this.#clock(),
      wallNow: this.#wallClock(),
      timelineNow: time,
      displayFrameMs: this.#displayFrameMs
    });
  };
  #focus = (point) => {
    this.#hold.onFocus(point?.datum.key === "live:cursor" ? null : point), this.#observeCursor(point === null ? null : {
      key: point.datum.key,
      t: point.datum.t,
      v: point.datum.v,
      x: point.x,
      y: point.y,
      index: point.datumIndex
    });
  };
  #tooltip = (target) => {
    let point = target?.points[0], next = point === void 0 || target === null ? null : {
      time: point.xValue.getTime(),
      value: point.yValue,
      x: point.x,
      y: point.y,
      pinned: target.pinned
    }, previous = this.#lastTooltip;
    if (previous === null && next === null)
      return;
    if (previous !== null && next !== null && Math.round(previous.x) === Math.round(next.x) && Math.round(previous.y) === Math.round(next.y) && previous.pinned === next.pinned)
      return;
    this.#lastTooltip = next, this.#observeTooltip(next);
  };
  #paint() {
    if (this.#destroyed)
      return;
    let props = this.#props, state = this.#state, frame = state.frame, { margin, height, innerHeight, plot, yAxis } = liveMetrics(props, this.#width, state.state);
    if (this.#root.className = [
      "relative w-full [height:var(--bkm-live-height)]",
      props.className ?? ""
    ].filter(Boolean).join(" "), this.#root.style.setProperty("--bkm-live-height", `${height}px`), applyChartStyle(this.#root, props.style), frame === null) {
      this.#pulse.hide(), this.#chart?.destroy(), this.#chart = void 0, this.#paintedFrame = null, this.#labelChart?.destroy(), this.#labelChart = void 0;
      return;
    }
    let line = props.children.find((c) => c.kind === "liveLine")?.props, xAxis = props.children.find((c) => c.kind === "liveXAxis")?.props, tooltip = props.children.find((c) => c.kind === "tooltip")?.props, stroke = line?.momentumColors?.[frame.momentum] ?? line?.stroke ?? "var(--chart-line-primary)", dotColor = line?.momentumColors?.[frame.momentum] ?? (frame.momentum === "up" ? "var(--chart-1)" : frame.momentum === "down" ? "var(--chart-5)" : stroke), formatValue = line?.formatValue ?? defaultFormatValue, formatTime = xAxis?.formatTime ?? defaultFormatTime;
    if (this.#paintedFrame !== frame) {
      this.#paintedFrame = frame, this.#pulse.update(frame, dotColor, line?.dotSize ?? 4, this.#width, innerHeight, plot.plotMargin, line?.pulse !== !1);
      let result = liveBuilt({
        frame,
        width: this.#width,
        margin,
        plotMargin: plot.plotMargin,
        innerHeight,
        windowSecs: props.window ?? 30,
        numXTicks: props.numXTicks ?? 5,
        lerpSpeed: props.lerpSpeed ?? 0.08,
        pxPerMs: plot.pxPerMs,
        uid: this.#id,
        dataKey: line?.dataKey ?? props.dataKey ?? "value",
        momentumStroke: stroke,
        dotColor,
        line,
        xAxis,
        yAxis,
        tooltipCfg: tooltip,
        tooltipEnabled: tooltip !== void 0,
        formatValue,
        formatTime
      });
      if (result.built === null)
        return;
      if (this.#style.textContent = result.headCss, !frame.seed)
        this.#root.dataset.bkmRolling = "";
      else
        delete this.#root.dataset.bkmRolling;
      if (frame.jump && !frame.seed)
        this.#root.dataset.bkmJump = String(frame.parity);
      else
        delete this.#root.dataset.bkmJump;
      if (!frame.seed)
        this.#root.dataset.bkmRoll = String(frame.parity);
      else
        delete this.#root.dataset.bkmRoll;
      applyChartStyle(this.#root, liveHostVars({
        frame,
        pad: result.pad,
        bklitWidth: plot.bklitWidth,
        plotRight: plot.plotRight,
        plotLeft: margin.left,
        clipExt: plot.clipExt,
        lerpSpeed: props.lerpSpeed ?? 0.08,
        introEaseCss: result.introEaseCss,
        fillRamp: result.built.fillRamp
      }));
      let options = {
        idPrefix: this.#id,
        definition: result.built.definition,
        onFocusChange: this.#focus,
        width: this.#width,
        height,
        renderer,
        onTooltipBodyChange: this.#tooltip,
        ariaLabel: props.ariaLabel ?? "Live line chart",
        ...props.ariaDescription === void 0 ? {} : { ariaDescription: props.ariaDescription }
      };
      if (this.#chart === void 0)
        this.#chart = mountChartRenderer(this.#surface, options);
      else
        this.#chart.update(options);
    }
    if (this.#focusResource.apply(), this.#labelDomain !== state.labelDomain || this.#labelInterval !== state.labelInterval) {
      this.#labelDomain = state.labelDomain, this.#labelInterval = state.labelInterval;
      let ticks = state.labelValues, format = yAxis?.formatValue ?? formatValue, widest = Math.max(0, ...ticks.map((v) => format(v).length)) * 7.2, labelBox = (yAxis?.position === "right" ? margin.right : margin.left) - 8, definition = buildLiveYAxisDefinition({
        xDomain: frame.xDomain,
        yDomain: state.labelDomain,
        margin: plot.plotMargin,
        formatValue: format,
        yPosition: yAxis?.position ?? "left",
        yTicks: [...ticks, ...state.leavingLabels].sort((a, b) => a - b),
        yLeaving: state.leavingLabels,
        yLabelPad: 8 + plot.labelShift - Math.max(0, widest - labelBox),
        plotHeight: innerHeight
      }), options = {
        idPrefix: `${this.#id}-ylabels`,
        definition,
        width: this.#width,
        height,
        renderer,
        ariaLabel: "",
        tabIndex: -1
      };
      if (this.#labelChart === void 0)
        this.#labelChart = mountChartRenderer(this.#labels, options);
      else
        this.#labelChart.update(options);
    }
  }
  configure(props) {
    if (props === this.#configuration)
      return;
    this.#configuration = props, this.#props = props, this.#paintedFrame = null, this.#labelDomain = void 0, this.#paint();
  }
  update(data, _focus, state, cursor, needsClock) {
    if (this.#props = { ...this.#props, data }, this.#clockNeeded = needsClock, needsClock && this.#frame === 0)
      this.#frame = requestAnimationFrame(this.#tick);
    if (!needsClock)
      cancelAnimationFrame(this.#frame), this.#frame = 0;
    this.#state = state, this.#cursor = cursor, this.#paint();
  }
  destroy() {
    if (this.#destroyed)
      return;
    this.#destroyed = !0, cancelAnimationFrame(this.#frame), cancelAnimationFrame(this.#resizeFrame), this.#observer.disconnect(), this.#chart?.destroy(), this.#labelChart?.destroy(), this.#focusResource.destroy(), this.#hold.destroy(), this.#pulse.destroy(), this.#releaseFilter(), this.#root.remove();
  }
}

// effect-ui/charts/live-line-engine-entry.ts
var sourceProps = (props, reduced) => ({
  data: props.data,
  value: props.value,
  ...props.window === void 0 ? {} : { window: props.window },
  ...props.numXTicks === void 0 ? {} : { numXTicks: props.numXTicks },
  ...props.nowOffsetUnits === void 0 ? {} : { nowOffsetUnits: props.nowOffsetUnits },
  ...props.exaggerate === void 0 ? {} : { exaggerate: props.exaggerate },
  ...props.lerpSpeed === void 0 ? {} : { lerpSpeed: props.lerpSpeed },
  paused: reduced || props.paused === !0,
  ...props.margin === void 0 ? {} : { margin: props.margin },
  style: { height: props.height ?? 300 },
  ariaLabel: props.ariaLabel,
  ...props.ariaDescription === void 0 ? {} : { ariaDescription: props.ariaDescription },
  children: [
    {
      kind: "liveLine",
      props: {
        dataKey: "value",
        stroke: props.stroke ?? "var(--chart-1, #6366f1)",
        ...props.strokeWidth === void 0 ? {} : { strokeWidth: props.strokeWidth },
        ...props.fill === void 0 ? {} : { fill: props.fill },
        pulse: !reduced && props.pulse !== !1,
        ...props.dotSize === void 0 ? {} : { dotSize: props.dotSize },
        ...props.badge === void 0 ? {} : { badge: props.badge },
        ...props.momentumColors === void 0 ? {} : { momentumColors: props.momentumColors },
        formatValue: (value) => (props.valuePrefix ?? "") + value.toFixed(props.valueDecimals ?? 2)
      }
    },
    { kind: "liveXAxis", props: {} },
    {
      kind: "liveYAxis",
      props: {
        position: props.yAxisPosition ?? "left",
        allowDecimals: props.allowDecimals !== !1,
        ...props.valuePrefix === void 0 ? {} : {
          formatValue: (value) => props.valuePrefix + value.toFixed(props.valueDecimals ?? 2)
        }
      }
    },
    ...props.tooltip === !1 ? [] : [{ kind: "tooltip", props: {} }]
  ]
});
function mountLiveLine(element, initial, notify) {
  let props = initial, media = element.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)"), presentation = sourceProps(props, media?.matches ?? !1), state = new LiveState, width = 0, revision = 0, signature = JSON.stringify(props), cursor = null, tooltip = null, disposed = !1, clock = () => ({
    timeOrigin: performance.timeOrigin,
    now: performance.now(),
    wallNow: Date.now(),
    timelineNow: performance.now(),
    displayFrameMs: 16.666666666666668
  }), size = () => {
    element.style.width = props.width === void 0 ? "100%" : `${props.width}px`, element.style.height = `${props.height ?? 300}px`, element.style.maxWidth = "100%", element.style.position = "relative";
  };
  size(), state = advanceLive(state, presentation, revision, width, clock(), signature);
  let publish = () => notify({ tooltip, index: cursor?.index ?? null }), host, paint = (time = clock()) => {
    if (disposed)
      return;
    state = advanceLive(state, presentation, revision, width, time, signature), host.update(presentation.data, null, state, cursor, state.clockActive);
  };
  host = new LiveLineHost(element, presentation, `${props.id}-live`, state, () => performance.now(), (next) => {
    width = next, paint();
  }, (time) => paint(time), () => Date.now(), (next) => {
    tooltip = next, publish();
  }, (next) => {
    cursor = next, publish(), paint();
  }, null, state.clockActive), host.update(presentation.data, null, state, cursor, state.clockActive);
  let update = (next) => {
    let nextSignature = JSON.stringify(next);
    if (nextSignature === signature)
      return;
    if (props = next, signature = nextSignature, revision++, presentation = sourceProps(props, media?.matches ?? !1), media?.matches)
      state = new LiveState;
    size(), host.configure(presentation), paint();
  }, reduce = () => {
    if (presentation = sourceProps(props, media?.matches ?? !1), revision++, media?.matches)
      state = new LiveState;
    host.configure(presentation), paint();
  };
  return media?.addEventListener("change", reduce), {
    update,
    destroy() {
      if (disposed)
        return;
      disposed = !0, media?.removeEventListener("change", reduce), host.destroy();
    }
  };
}
export {
  mountLiveLine
};
