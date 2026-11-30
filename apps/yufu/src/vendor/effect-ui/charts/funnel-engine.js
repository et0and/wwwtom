// Built from shared Bklit TypeScript geometry, drawing and scoped lifecycles. MIT; see NOTICE.
// effect-ui/chart-core/funnel/host.ts
import { constUndefined as constUndefined2 } from "effect/Function";
import { mountChartRenderer } from "@tanstack/charts/renderer";
import { motion } from "@tanstack/charts/motion";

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

// effect-ui/chart-core/funnel/entrance-resource.ts
import { animateSingleValue, motionValue } from "motion-dom-effect-ui-charts";
import { constUndefined } from "effect/Function";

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

// effect-ui/chart-core/funnel/entrance-resource.ts
function createFunnelEntrance(onComplete) {
  let stages = /* @__PURE__ */ new Map;
  return {
    clear: () => {
      for (let stage of stages.values())
        stage.stop();
      stages.clear();
    },
    sync(root, data, props, reduced = !1) {
      let horizontal = props.orientation !== "vertical", groups = root.querySelector(".bkm-stages")?.children, seen = /* @__PURE__ */ new Set, occurrences = /* @__PURE__ */ new Map;
      for (let [index, datum] of data.entries()) {
        let element = groups?.[index]?.querySelector(".bkm-fr");
        if (element === null || element === void 0)
          continue;
        let occurrence = occurrences.get(datum.label) ?? 0;
        occurrences.set(datum.label, occurrence + 1);
        let key = `${datum.label}\x00${occurrence}`;
        seen.add(key);
        let delay = reduced ? 0 : index * (props.staggerDelay ?? 0.12), existing = stages.get(key);
        if (element.classList.add("[animation:none]"), existing !== void 0 && existing.index === index && existing.delay === delay && existing.horizontal === horizontal) {
          existing.element = element, existing.draw();
          continue;
        }
        existing?.stop();
        let progress = motionValue(0), stage = {
          label: datum.label,
          index,
          delay,
          horizontal,
          progress,
          element,
          complete: reduced || existing?.horizontal === horizontal && existing.complete,
          stop: constUndefined,
          draw: () => {
            if (stage.complete)
              stage.element.style.removeProperty("scale");
            else
              stage.element.style.scale = String(Math.max(0, Math.min(1, progress.get())));
          }
        }, release = progress.on("change", (value) => {
          let completed = !stage.complete && value >= 1;
          if (completed)
            stage.complete = !0;
          if (stage.draw(), completed)
            onComplete(index);
        });
        animateSingleValue(progress, 1, {
          ...mountProgressOptions(reduced ? { type: "tween", duration: 0 } : props.enterTransition),
          delay
        }), stage.stop = () => {
          release(), progress.destroy();
        }, stages.set(key, stage), stage.draw();
      }
      for (let [key, stage] of stages)
        if (!seen.has(key))
          stage.stop(), stages.delete(key);
    }
  };
}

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

// effect-ui/chart-core/funnel/definition.ts
import { defineChart } from "@tanstack/charts/scene";
import { scaleLinear } from "@tanstack/charts/scales/linear";

// effect-ui/chart-core/funnel/focus.ts
var FUNNEL_FOCUS_LAYER = 0, createFunnelFocus = (horizontal) => {
  let axis = (point) => horizontal ? point.x : point.y, outer = (points) => points.filter((point) => point.datum.layer === 0);
  return {
    group: (_points, context) => [context.point],
    navigation: (points) => outer(points).filter((point, index, all) => all.findIndex((other) => other.datum.stage === point.datum.stage) === index),
    resolve: (points, { x, y }) => {
      let pointer = horizontal ? x : y, spans = /* @__PURE__ */ new Map;
      for (let point of outer(points)) {
        let span = spans.get(point.datum.stage), position = axis(point);
        if (span)
          span.lo = Math.min(span.lo, position), span.hi = Math.max(span.hi, position);
        else
          spans.set(point.datum.stage, { hi: position, lo: position, point });
      }
      for (let span of spans.values())
        if (pointer >= span.lo && pointer <= span.hi)
          return [span.point];
      return [];
    }
  };
};

// effect-ui/chart-core/funnel/marks.ts
import { createMark } from "@tanstack/charts";

// effect-ui/chart-core/funnel/private/text-width.ts
var fontContext = (fontSize, fontWeight, fontFamily) => {
  let canvasContext = typeof document > "u" ? null : document.createElement("canvas").getContext("2d");
  if (canvasContext)
    canvasContext.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  return canvasContext;
}, textWidth = (value, fontSize, fontWeight, fontFamily, fallbackRatio) => fontContext(fontSize, fontWeight, fontFamily)?.measureText(value).width ?? value.length * fontSize * fallbackRatio;

// effect-ui/chart-core/funnel/labels.ts
var SSR_WIDTH_RATIO = 0.58, LABEL_FONT = {
  name: { size: 12, weight: 500 },
  pct: { size: 12, weight: 700 },
  value: { size: 14, weight: 600 }
}, VALUE_LINE = 20, SMALL_LINE = 16, PILL_PAD_X = 12, PILL_PAD_Y = 4, GROUP_GAP = 6, GROUP_PAD = 0.08, SPREAD_BAND = 0.16, fontMetrics = (fontSize, fontWeight, fontFamily, measure) => {
  let metrics = measure ? fontContext(fontSize, fontWeight, fontFamily)?.measureText("x") : void 0;
  return metrics ? {
    ascent: metrics.fontBoundingBoxAscent,
    descent: metrics.fontBoundingBoxDescent,
    xHeight: metrics.actualBoundingBoxAscent
  } : { ascent: fontSize, descent: fontSize / 3, xHeight: fontSize * 0.53 };
}, labelItems = (config, fontFamily, stage, pct) => {
  let items = [], width = (t, size, weight) => config.measureText ? textWidth(t, size, weight, fontFamily, SSR_WIDTH_RATIO) : t.length * size * SSR_WIDTH_RATIO;
  if (config.showValues) {
    let t = stage.displayValue ?? config.formatValue(stage.value);
    items.push({ height: VALUE_LINE, kind: "value", text: t, width: width(t, 14, 600) });
  }
  if (config.showPercentage) {
    let t = config.formatPercentage(pct);
    items.push({
      height: SMALL_LINE + PILL_PAD_Y * 2,
      kind: "pct",
      text: t,
      width: width(t, 12, 700) + PILL_PAD_X * 2
    });
  }
  if (config.showLabels)
    items.push({
      height: SMALL_LINE,
      kind: "name",
      text: stage.label,
      width: width(stage.label, 12, 500)
    });
  return items;
}, findItem = (items, kind) => items.find((it) => it.kind === kind), placeSpread = (items, box, horizontal, put) => {
  let value = findItem(items, "value"), pctItem = findItem(items, "pct"), name = findItem(items, "name"), { cxPx, cyPx, cellPxStart, cellPyStart, cellW, cellH } = box;
  if (horizontal) {
    if (value)
      put(value, cxPx, cellPyStart + cellH * SPREAD_BAND - 4 - VALUE_LINE / 2, "middle");
    if (pctItem)
      put(pctItem, cxPx, cyPx, "middle");
    if (name)
      put(name, cxPx, cellPyStart + cellH * (1 - SPREAD_BAND) + 4 + SMALL_LINE / 2, "middle");
  } else {
    if (value)
      put(value, cellPxStart + cellW * SPREAD_BAND - 8, cyPx, "end");
    if (pctItem)
      put(pctItem, cxPx, cyPx, "middle");
    if (name)
      put(name, cellPxStart + cellW * (1 - SPREAD_BAND) + 8, cyPx, "start");
  }
}, groupOffset = (align, size, total, cellW) => {
  let pad = cellW * GROUP_PAD;
  if (align === "start")
    return pad;
  if (align === "end")
    return total - pad - size;
  return (total - size) / 2;
}, alignedLeft = (align, left, groupWidth, width) => {
  if (align === "start")
    return left;
  return align === "end" ? left + groupWidth - width : left + (groupWidth - width) / 2;
}, placeGrouped = (items, box, config, put) => {
  let { horizontal, labelAlign } = config, { cxPx, cyPx, cellPxStart, cellPyStart, cellW, cellH } = box, stackVertical = (config.labelOrientation ?? (horizontal ? "vertical" : "horizontal")) === "vertical", gapTotal = GROUP_GAP * Math.max(0, items.length - 1), gw = stackVertical ? Math.max(0, ...items.map((it) => it.width)) : items.reduce((sum, it) => sum + it.width, 0) + gapTotal, gh = stackVertical ? items.reduce((sum, it) => sum + it.height, 0) + gapTotal : Math.max(0, ...items.map((it) => it.height)), left = horizontal ? cxPx - gw / 2 : cellPxStart + groupOffset(labelAlign, gw, cellW, cellW), top = horizontal ? cellPyStart + groupOffset(labelAlign, gh, cellH, cellW) : cyPx - gh / 2, itemAlign = horizontal ? "center" : labelAlign, cursor = stackVertical ? top : left;
  for (let item of items)
    if (stackVertical)
      put(item, alignedLeft(itemAlign, left, gw, item.width) + item.width / 2, cursor + item.height / 2, "middle"), cursor += item.height + GROUP_GAP;
    else
      put(item, cursor + item.width / 2, top + (gh - item.height) / 2 + item.height / 2, "middle"), cursor += item.width + GROUP_GAP;
}, labelNodes = (config, geo, frame, fonts, index, items) => {
  let { horizontal } = config, cellPxStart = horizontal ? geo.cellStart(index) : 0, cellW = horizontal ? geo.cellPx : geo.W, cellPyStart = horizontal ? 0 : geo.cellStart(index), cellH = horizontal ? geo.H : geo.cellPx, box = {
    cellH,
    cellPxStart,
    cellPyStart,
    cellW,
    cxPx: cellPxStart + cellW / 2,
    cyPx: cellPyStart + cellH / 2
  }, placed = [], put = (item, px, py, anchor) => {
    placed.push({ anchor, item, px, py });
  };
  if (config.labelLayout === "spread")
    placeSpread(items, box, horizontal, put);
  else
    placeGrouped(items, box, config, put);
  let textY = (kind, centre) => {
    let metrics = fonts[kind];
    return Math.round(centre + (metrics.ascent - metrics.descent) / 2) - metrics.xHeight / 2;
  }, FILL = {
    name: "var(--bkm-muted-foreground)",
    pct: "var(--bkm-background)",
    value: "var(--bkm-foreground)"
  }, nodes = [], pill = placed.find((entry) => entry.item.kind === "pct");
  if (pill) {
    let { item, px, py } = pill;
    nodes.push({
      className: "bkm-pill",
      height: Math.round(py + item.height / 2) - Math.round(py - item.height / 2),
      key: `funnel-pill-${index}`,
      kind: "rect",
      radius: (PILL_PAD_Y * 2 + SMALL_LINE) / 2,
      style: { fill: "var(--bkm-foreground)" },
      width: Math.round(px + item.width / 2) - Math.round(px - item.width / 2),
      x: frame.x + Math.round(px - item.width / 2),
      y: frame.y + Math.round(py - item.height / 2)
    });
  }
  for (let kind of ["value", "pct", "name"]) {
    let entry = placed.find((candidate) => candidate.item.kind === kind);
    if (entry)
      nodes.push({
        anchor: entry.anchor,
        baseline: "middle",
        fontSize: LABEL_FONT[kind].size,
        fontWeight: LABEL_FONT[kind].weight,
        key: `funnel-${kind}-${index}`,
        kind: "label",
        style: { fill: FILL[kind] },
        text: entry.item.text,
        x: frame.x + entry.px,
        y: frame.y + textY(kind, entry.py)
      });
  }
  return nodes;
};

// effect-ui/chart-core/funnel/marks.ts
var FALLBACK_FONT = "ui-sans-serif, system-ui, sans-serif", BKLIT_CONTROL = 0.55, edgeRun = (points, axis, first) => {
  let d = "";
  for (let i = 0;i < points.length; i++) {
    let point = points[i];
    if (point === void 0)
      continue;
    let [x, y] = point;
    if (i === 0) {
      d = `${first}${x},${y}`;
      continue;
    }
    let previous = points[i - 1];
    if (previous === void 0)
      continue;
    let [px, py] = previous, dx = (x - px) * BKLIT_CONTROL, dy = (y - py) * BKLIT_CONTROL;
    d += axis === "x" ? `C${px + dx},${py},${x - dx},${y},${x},${y}` : `C${px},${py + dy},${x},${y - dy},${x},${y}`;
  }
  return d;
}, edgeArea = (forward, back, axis) => `${edgeRun(forward, axis, "M")}${edgeRun([...back].reverse(), axis, "L")}Z`, HALF_EXTENT = 0.44, RING_SHRINK = 0.35, HOVER_POP = 0.12, BAND_INSET = 0.75, funnelGradientId = (stage) => `funnel-stage-${stage}`, ringOpacity = (layer, layers) => 0.18 + layer / (layers - 1 || 1) * 0.65, ringScale = (layer, layers) => 1 - layer / layers * RING_SHRINK, popExtra = (layer, layers) => layer / Math.max(layers - 1, 1) * HOVER_POP, stageColor = (stage, fallback) => stage.gradient?.[0]?.color ?? stage.color ?? fallback, buildFunnelGradients = (stages, horizontal) => stages.flatMap((stage, index) => {
  let stops = stage.gradient;
  if (!stops || stops.length === 0)
    return [];
  return [
    {
      id: funnelGradientId(index),
      stops: stops.map((stop) => ({
        color: stop.color,
        offset: typeof stop.offset === "string" ? Number.parseFloat(stop.offset) / 100 : stop.offset
      })),
      x1: 0,
      x2: horizontal ? 1 : 0,
      y1: 0,
      y2: horizontal ? 0 : 1
    }
  ];
}), ringFill = ({
  base,
  gradientId,
  index,
  innermost,
  patternPrefix
}) => {
  if (innermost && patternPrefix !== void 0)
    return `url(#${patternPrefix}-${index})`;
  if (innermost && gradientId !== void 0)
    return `url(#${gradientId})`;
  return base;
}, funnelGeometry = (config, width, height) => {
  let { stages, horizontal } = config, W = Math.max(1, width), H = Math.max(1, height), count = stages.length, first = stages[0]?.value ?? 1, norms = stages.map((stage) => {
    let norm = stage.value / first;
    return Number.isFinite(norm) && norm > 0 ? norm : 0;
  }), unitPx = (horizontal ? W : H) / count, gapData = Math.min(0.5, config.gapPx / unitPx), cellPx = (1 - gapData * (count - 1) / count) * unitPx, gapPx = gapData * unitPx, cellStart = (index) => index * (cellPx + gapPx);
  return {
    H,
    W,
    cellPx,
    cellStart,
    count,
    gapPx,
    norms,
    stageStart: (index) => Math.round(cellStart(index))
  };
}, group = (key, className, children) => ({
  children,
  className,
  key,
  kind: "group"
}), ringArea = ({
  config,
  geo,
  frame,
  index,
  layer
}) => {
  let { horizontal, layers, curved } = config, stage = config.stages[index];
  if (stage === void 0)
    throw RangeError("Funnel stage outside data");
  let startNorm = geo.norms[index] ?? 0, endNorm = index < geo.count - 1 ? geo.norms[index + 1] ?? startNorm : startNorm, gradientId = stage.gradient && stage.gradient.length > 0 ? funnelGradientId(index) : void 0, scale = ringScale(layer, layers) * HALF_EXTENT * (horizontal ? geo.H : geo.W), mid = (horizontal ? geo.H : geo.W) / 2, pos0 = geo.stageStart(index), pos1 = pos0 + geo.cellPx, half0 = startNorm * scale, half1 = endNorm * scale, at = (pos, cross) => horizontal ? [frame.x + pos, frame.y + cross] : [frame.x + cross, frame.y + pos], first = [at(pos0, mid - half0), at(pos1, mid - half1)], second = [at(pos0, mid + half0), at(pos1, mid + half1)];
  return {
    className: `bkm-ring bkm-l${layer}`,
    key: `funnel-s${index}-l${layer}`,
    kind: "area",
    ...curved ? { path: edgeArea(first, second, horizontal ? "x" : "y") } : {},
    points: [...first, ...[...second].reverse()],
    style: {
      fill: ringFill({
        base: stageColor(stage, config.color),
        gradientId,
        index,
        innermost: layer === layers - 1,
        patternPrefix: config.patternPrefix
      }),
      fillOpacity: ringOpacity(layer, layers)
    }
  };
}, stagePoints = (config, geo, frame, id, index) => {
  let stage = config.stages[index];
  if (stage === void 0)
    throw RangeError("Funnel stage outside data");
  let mid = (config.horizontal ? geo.H : geo.W) / 2, pos0 = geo.stageStart(index);
  return [pos0, pos0 + geo.cellPx].map((pos, end) => ({
    color: stageColor(stage, config.color),
    datum: { layer: 0, stage: index },
    datumIndex: index * 2 + end,
    group: null,
    groupLabel: stage.label,
    key: `${id}:${index}:${end}`,
    markId: id,
    x: config.horizontal ? frame.x + pos : frame.x + mid,
    xValue: pos,
    y: config.horizontal ? frame.y + mid : frame.y + pos,
    yValue: mid
  }));
}, gridNodes = (config, geo, frame) => {
  let { grid, horizontal } = config, bands = [], lines = [];
  if (grid?.bands === !0)
    for (let index = 0;index < geo.count; index += 2) {
      let start = geo.cellStart(index);
      bands.push(horizontal ? {
        height: geo.H - BAND_INSET * 2,
        key: `funnel-band-${index}`,
        kind: "rect",
        style: { fill: grid.bandColor },
        width: geo.cellPx - BAND_INSET * 2,
        x: frame.x + start + BAND_INSET,
        y: frame.y + BAND_INSET
      } : {
        height: geo.cellPx - BAND_INSET * 2,
        key: `funnel-band-${index}`,
        kind: "rect",
        style: { fill: grid.bandColor },
        width: geo.W - BAND_INSET * 2,
        x: frame.x + BAND_INSET,
        y: frame.y + start + BAND_INSET
      });
    }
  if (grid?.lines === !0)
    for (let index = 0;index < geo.count - 1; index += 1) {
      let centre = geo.cellStart(index) + geo.cellPx + geo.gapPx / 2, style = {
        stroke: grid.lineColor,
        strokeOpacity: grid.lineOpacity,
        strokeWidth: grid.lineWidth
      };
      lines.push(horizontal ? {
        key: `funnel-line-${index}`,
        kind: "rule",
        style,
        x1: frame.x + centre,
        x2: frame.x + centre,
        y1: frame.y,
        y2: frame.y + geo.H
      } : {
        key: `funnel-line-${index}`,
        kind: "rule",
        style,
        x1: frame.x,
        x2: frame.x + geo.W,
        y1: frame.y + centre,
        y2: frame.y + centre
      });
    }
  return { bands, lines };
}, funnelScene = (config, id, chart, layout) => {
  let geo = funnelGeometry(config, chart.width, chart.height), frame = { x: chart.x, y: chart.y }, fontFamily = layout.typography?.fontFamily ?? FALLBACK_FONT, fonts = {
    name: fontMetrics(LABEL_FONT.name.size, LABEL_FONT.name.weight, fontFamily, config.measureText),
    pct: fontMetrics(LABEL_FONT.pct.size, LABEL_FONT.pct.weight, fontFamily, config.measureText),
    value: fontMetrics(LABEL_FONT.value.size, LABEL_FONT.value.weight, fontFamily, config.measureText)
  }, points = [], stages = config.stages.map((_stage, index) => {
    let rings = [];
    for (let layer = 0;layer < config.layers; layer += 1)
      rings.push(ringArea({ config, frame, geo, index, layer }));
    points.push(...stagePoints(config, geo, frame, id, index));
    let labels = labelNodes(config, geo, frame, fonts, index, labelItems(config, fontFamily, _stage, (geo.norms[index] ?? 0) * 100));
    return group(`funnel-s${index}`, "bkm-fs", labels.length === 0 ? [
      group(`funnel-s${index}:rings`, "bkm-fr [[data-bkm-chart='funnel'][data-hover]_&]:[opacity:var(--bkm-funnel-opacity,0.4)]", rings)
    ] : [
      group(`funnel-s${index}:rings`, "bkm-fr [[data-bkm-chart='funnel'][data-hover]_&]:[opacity:var(--bkm-funnel-opacity,0.4)]", rings),
      group(`funnel-s${index}:labels`, "bkm-fl [[data-bkm-chart='funnel'][data-hover]_&]:[opacity:var(--bkm-funnel-opacity,0.4)]", labels)
    ]);
  }), { bands, lines } = gridNodes(config, geo, frame);
  return {
    nodes: [
      {
        ariaHidden: !0,
        children: [...bands, group(`${id}:stages`, "bkm-stages", stages), ...lines],
        className: "bkm-funnel",
        key: id,
        kind: "group"
      }
    ],
    points
  };
}, createFunnelMark = (config) => createMark(() => ({
  channels: {},
  id: "funnel",
  resolveLayout: ({ chart, layout }) => ({
    render: (_context) => funnelScene(config, "funnel", chart, layout)
  })
}), !1);

// effect-ui/chart-core/funnel/definition.ts
function funnelDefinition(props, id, measureText) {
  let horizontal = props.orientation !== "vertical", stage = scaleLinear().domain(horizontal ? [0, props.data.length] : [props.data.length, 0]), cross = scaleLinear().domain([-0.5, 0.5]), g = props.grid === !0 ? {} : props.grid || void 0, grid = g === void 0 ? null : {
    bands: g.bands ?? !0,
    bandColor: g.bandColor ?? "var(--bkm-muted)",
    lines: g.lines ?? !0,
    lineColor: g.lineColor ?? "var(--chart-grid)",
    lineOpacity: g.lineOpacity ?? 1,
    lineWidth: g.lineWidth ?? 1
  }, spec = {
    focus: createFunnelFocus(horizontal),
    focusRing: !1,
    gradients: buildFunnelGradients(props.data, horizontal),
    guides: !1,
    margin: { bottom: 0, left: 0, right: 0, top: 0 },
    marks: [
      createFunnelMark({
        color: props.color ?? "var(--chart-1)",
        curved: props.edges !== "straight",
        formatPercentage: props.formatPercentage ?? ((pct) => `${Math.round(pct)}%`),
        formatValue: props.formatValue ?? ((value) => value.toLocaleString("en-US")),
        gapPx: props.gap ?? 4,
        grid,
        horizontal,
        labelAlign: props.labelAlign ?? "center",
        labelLayout: props.labelLayout ?? "spread",
        labelOrientation: props.labelOrientation,
        layers: Math.max(1, props.layers ?? 3),
        measureText,
        patternPrefix: props.renderPattern === void 0 ? void 0 : `${id}-fp`,
        showLabels: props.showLabels ?? !0,
        showPercentage: props.showPercentage ?? !0,
        showValues: props.showValues ?? !0,
        stages: props.data
      })
    ],
    scales: horizontal ? { x: { scale: stage }, y: { scale: cross } } : { x: { scale: cross }, y: { scale: stage } }
  };
  return defineChart(spec, { focus: spec.focus });
}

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

// effect-ui/chart-core/funnel/host-vars.ts
var range = (n) => Array.from({ length: n }, (_, i) => i), funnelHoverVars = (layers, horizontal, pop) => {
  let vars = [];
  for (let layer of range(layers)) {
    let scale = 1 + pop(layer, layers);
    vars.push([`--bkm-hot${layer}`, horizontal ? `scale(1, ${scale})` : `scale(${scale}, 1)`]);
  }
  return Object.fromEntries(vars);
}, funnelEntranceVars = (input) => Object.fromEntries([
  ["--bkm-e-dur", `${Math.round(input.durationSec * 1000)}ms`],
  ["--bkm-e-ease", toCssEase(input.ease)],
  ["--bkm-e-origin", input.horizontal ? "0% 50%" : "50% 0%"],
  ["--bkm-e-stagger", `${Math.round(input.staggerDelaySec * 1000)}ms`]
]), funnelStageCss = (id, stages, layers) => {
  let host = `[data-bkm-funnel-id="${encodeURIComponent(id)}"]`, stageRules = range(stages).map((index) => {
    let stage = `.bkm-fs:nth-child(${index + 1})`, active = `${host}[data-hover="${index}"] ${stage}`;
    return `${host} ${stage}{--bkm-fi:${index}}${active}>.bkm-fr,${active}>.bkm-fl{--bkm-funnel-opacity:1}${active} .bkm-ring{--bkm-funnel-transform:var(--bkm-ring-hot)}`;
  }), layerRules = range(layers).map((layer) => `${host} .bkm-l${layer}{--bkm-ring-hot:var(--bkm-hot${layer})}`);
  return [...stageRules, ...layerRules].join("");
};

// effect-ui/chart-core/funnel/pop-spring.ts
var readHoverIndex = (host) => host.dataset.hover === void 0 ? null : Number(host.dataset.hover), range2 = (n) => Array.from({ length: n }, (_, i) => i);
var LABEL_SPRING = { damping: 24, mass: 1, stiffness: 300 }, ringSpring = (layer) => ({
  damping: Math.max(6, 24 - layer * 3),
  mass: 1,
  stiffness: Math.max(60, 300 - layer * 60)
}), stageGroup = (host, stage) => host.querySelector(".bkm-stages")?.children[stage], ringsOf = (host, stage, layers) => {
  let rings = [], group = stageGroup(host, stage);
  for (let layer = 0;layer < layers; layer += 1)
    for (let el of group?.querySelectorAll(`.bkm-l${layer}`) ?? [])
      rings.push({ el, layer });
  return rings;
}, dimOf = (stage, hovered) => hovered !== null && hovered !== stage ? 1 : 0, createFunnelPop = (host, options, driver) => {
  let current = readHoverIndex(host), targetOf = (stage, layer, hovered) => stage === hovered ? options.popOf(layer, options.layers) : 0, scaleOf = (value) => options.horizontal ? `scale(1,${1 + value})` : `scale(${1 + value},1)`, play = (el, layer, rest, target, from) => {
    let job = {
      affine: !0,
      el,
      frame: (value) => ({ transform: scaleOf(value) }),
      rest,
      spring: ringSpring(layer),
      target
    };
    driver.play(from === void 0 ? job : { ...job, from });
  }, playLabels = (stage, previous, next) => {
    let el = stageGroup(host, stage)?.querySelector(".bkm-fl");
    if (el)
      driver.play({
        affine: !0,
        el,
        frame: (value) => ({ opacity: String(1 - value * 60 / 100) }),
        rest: dimOf(stage, previous),
        spring: LABEL_SPRING,
        target: dimOf(stage, next)
      });
  };
  return {
    dispose: () => {
      current = null;
    },
    restart: (stage) => {
      if (stage !== current)
        return;
      for (let { el, layer } of ringsOf(host, stage, options.layers))
        play(el, layer, 0, targetOf(stage, layer, current), 0);
    },
    to: (stage) => {
      let previous = current;
      if (stage === previous)
        return;
      current = stage;
      let labelled = previous === null || stage === null ? range2(host.querySelector(".bkm-stages")?.children.length ?? 0) : [previous, stage];
      for (let label of labelled)
        playLabels(label, previous, stage);
      for (let touched of /* @__PURE__ */ new Set([previous, stage]))
        if (touched !== null)
          for (let { el, layer } of ringsOf(host, touched, options.layers))
            play(el, layer, targetOf(touched, layer, previous), targetOf(touched, layer, current));
    }
  };
};

// effect-ui/chart-core/funnel/host.ts
var renderer = motion({
  initial: "always",
  respectReducedMotion: !1,
  transition: { duration: 200, easing: "ease-out", type: "tween" }
});

class FunnelHost {
  #props;
  #data;
  #focus;
  #lastReported = null;
  #chart;
  #interaction;
  #points = [];
  #id;
  #root = document.createElement("div");
  #surface = document.createElement("div");
  #stageStyles = document.createElement("style");
  #resources = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  #driver;
  #pop;
  #hold;
  #releaseTap;
  #observer;
  #entrance = createFunnelEntrance((index) => this.#pop?.restart(index));
  #releaseEntrance = constUndefined2;
  #width = 0;
  #height = 0;
  #layoutReady = !1;
  #hasObservedLayout = !1;
  #destroyed = !1;
  #reducedMotion;
  #renderer;
  #releaseReducedMotion = constUndefined2;
  #clock;
  #observe;
  #observeSize;
  constructor(element, props, id, data, focus, observe, clock, observeSize, options = {}) {
    this.#props = props, this.#id = id, this.#data = data, this.#focus = focus, this.#observe = observe, this.#clock = clock, this.#observeSize = observeSize, this.#reducedMotion = options.respectReducedMotion ? element.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)") : void 0, this.#renderer = options.respectReducedMotion ? motion({
      initial: "always",
      respectReducedMotion: !0,
      transition: { duration: 200, easing: "ease-out", type: "tween" }
    }) : renderer, this.#driver = createSpringDriver(clock, () => this.#reducedMotion?.matches ?? !1);
    let settle = () => {
      if (!this.#reducedMotion?.matches)
        return;
      this.#entrance.clear(), this.#driver.destroy();
      for (let animation of this.#root.getAnimations({ subtree: !0 }))
        animation.cancel();
      for (let stage of this.#root.querySelectorAll(".bkm-fr"))
        stage.style.removeProperty("scale");
    };
    this.#reducedMotion?.addEventListener("change", settle), this.#releaseReducedMotion = () => this.#reducedMotion?.removeEventListener("change", settle), this.#root.dataset.bkmChart = "funnel", this.#root.dataset.bkmFunnelId = encodeURIComponent(id), this.#root.dataset.slot = "chart", this.#surface.className = "inset-0 overflow-visible absolute [width:var(--bkm-funnel-width,100%)] [height:var(--bkm-funnel-height)]", this.#resources.classList.add("[height:0]", "overflow-hidden", "pointer-events-none", "absolute", "[width:0]"), this.#resources.setAttribute("aria-hidden", "true"), this.#resources.setAttribute("focusable", "false"), this.#resources.setAttribute("height", "0"), this.#resources.setAttribute("width", "0"), this.#resources.id = `${id}-fp-resources`, this.#root.append(this.#surface, this.#resources, this.#stageStyles), element.append(this.#root), this.#hold = createKeyboardHold(this.#root, () => this.#interaction), this.#releaseTap = mountTapFocus(this.#root, () => this.#interaction), this.#observer = new ResizeObserver(() => {
      this.#measure();
    }), this.#observer.observe(this.#root), this.#paint();
  }
  #hover() {
    let index = this.#focus === null || this.#focus < 0 || this.#focus >= this.#data.length ? null : this.#focus;
    if (index === null)
      delete this.#root.dataset.hover;
    else
      this.#root.dataset.hover = String(index);
    this.#pop?.to(index);
  }
  #patterns(width, height) {
    this.#resources.replaceChildren();
    let render = this.#props.renderPattern;
    if (render === void 0)
      return;
    let horizontal = this.#props.orientation !== "vertical", prefix = `${this.#id}-fp`, step = ((horizontal ? width : height) + (this.#props.gap ?? 4)) / Math.max(1, this.#data.length), defs = document.createElementNS(this.#resources.namespaceURI, "defs");
    for (let [index, stage] of this.#data.entries()) {
      let resource = render(`${prefix}-${index}`, stageColor(stage, this.#props.color ?? "var(--chart-1)"));
      for (let node of [resource, ...resource.querySelectorAll("[id]")]) {
        let old = node.getAttribute("id");
        if (old !== null && !old.startsWith(`${prefix}-`))
          node.setAttribute("id", `${prefix}-${old}`);
      }
      for (let node of [resource, ...resource.querySelectorAll("*")])
        for (let name of ["href", "xlink:href"]) {
          let attr = node.getAttributeNode(name);
          if (attr?.value.startsWith("#") === !0) {
            let key = attr.value.slice(1);
            attr.value = `#${key.startsWith(`${prefix}-`) ? key : `${prefix}-${key}`}`;
          }
        }
      let patterns = resource.tagName.toLowerCase() === "pattern" ? [resource] : [...resource.querySelectorAll("pattern")];
      for (let pattern of patterns)
        pattern.setAttribute("patternTransform", `translate(${horizontal ? index * step : 0} ${horizontal ? 0 : index * step}) ${pattern.getAttribute("patternTransform") ?? ""}`);
      defs.append(resource);
    }
    this.#resources.append(defs);
  }
  #measure() {
    let measured = this.#root.getBoundingClientRect();
    if (measured.width > 0 && measured.height > 0 && (!this.#hasObservedLayout || measured.width !== this.#width || measured.height !== this.#height))
      this.#hasObservedLayout = !0, this.#width = measured.width, this.#height = measured.height, this.#layoutReady = !1, this.#observeSize(this.#width);
  }
  #applyStyles() {
    let p = this.#props, horizontal = p.orientation !== "vertical", aspect = horizontal ? 2.2 : 0.5555555555555556;
    this.#root.className = [
      "[aspect-ratio:var(--bkm-funnel-aspect)] relative select-none w-full",
      p.className ?? ""
    ].filter(Boolean).join(" "), this.#root.style.cssText = `--bkm-funnel-aspect:${aspect}`, applyChartStyle(this.#root, funnelHoverVars(Math.max(1, p.layers ?? 3), horizontal, popExtra)), applyChartStyle(this.#root, funnelEntranceVars({
      durationSec: p.enterTransition?.duration ?? 1.1,
      ease: Array.isArray(p.enterTransition?.ease) ? p.enterTransition.ease : void 0,
      horizontal,
      staggerDelaySec: p.staggerDelay ?? 0.12
    })), applyChartStyle(this.#root, p.style);
  }
  #paint() {
    if (this.#destroyed)
      return;
    let p = this.#props, horizontal = p.orientation !== "vertical";
    if (this.#applyStyles(), this.#root.hidden = this.#data.length === 0, this.#data.length === 0) {
      this.#chart?.destroy(), this.#chart = void 0, this.#entrance.clear(), this.#stageStyles.textContent = "";
      return;
    }
    if (!this.#layoutReady)
      return;
    let height = this.#height;
    this.#surface.style.setProperty("--bkm-funnel-width", `${this.#width}px`), this.#surface.style.setProperty("--bkm-funnel-height", `${height}px`), this.#pop ??= createFunnelPop(this.#root, { horizontal, layers: Math.max(1, p.layers ?? 3), popOf: popExtra }, this.#driver);
    let fresh = this.#chart === void 0, options = {
      definition: funnelDefinition({ ...p, data: this.#data }, this.#id, !0),
      width: this.#width,
      height,
      idPrefix: this.#id,
      renderer: this.#renderer,
      ariaLabel: p.ariaLabel ?? "Funnel chart",
      onFocusChange: (point) => {
        this.#hold.onFocus(point);
        let index = point?.datum.stage ?? null;
        if (index === this.#lastReported)
          return;
        this.#lastReported = index, this.#observe(index), p.onHoverChange?.(index);
      },
      onRender: (ctx) => {
        this.#interaction = ctx.interaction, this.#points = ctx.scene.points;
      }
    }, describedOptions = p.ariaDescription === void 0 ? options : { ...options, ariaDescription: p.ariaDescription };
    if (fresh)
      this.#chart = mountChartRenderer(this.#surface, describedOptions);
    else
      this.#chart?.update(describedOptions);
    if (this.#stageStyles.textContent = funnelStageCss(this.#id, this.#root.querySelector(".bkm-stages")?.children.length ?? 0, Math.max(1, p.layers ?? 3)), this.#patterns(this.#width, height), this.#entrance.sync(this.#root, this.#data, p, this.#reducedMotion?.matches ?? !1), fresh)
      this.#releaseEntrance(), this.#releaseEntrance = alignEntranceStart(this.#root, { "bkm-funnel-label-in": "frame" }, this.#clock(), !1, this.#clock);
    this.#controlled(), this.#hover();
  }
  #controlled() {
    let target = this.#props.hoveredIndex;
    if (target === void 0)
      return;
    this.#interaction?.setControlledFocus(target === null ? null : this.#points.find((p) => p.datum.stage === target && p.datum.layer === FUNNEL_FOCUS_LAYER) ?? null);
  }
  configure(props) {
    if (props === this.#props)
      return;
    if (props.orientation !== this.#props.orientation || props.layers !== this.#props.layers)
      this.#pop?.dispose(), this.#pop = void 0;
    this.#props = props, this.#paint();
  }
  acceptLayout(size, ready) {
    if (!this.#hasObservedLayout || !ready || size !== this.#width || this.#layoutReady)
      return;
    this.#layoutReady = !0, this.#paint();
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
    this.#destroyed = !0, this.#releaseReducedMotion(), this.#observer.disconnect(), this.#entrance.clear(), this.#releaseEntrance(), this.#hold.destroy(), this.#releaseTap(), this.#pop?.dispose(), this.#chart?.destroy(), this.#driver.destroy(), this.#root.remove();
  }
}

// effect-ui/charts/funnel-engine-entry.ts
import { createChartRuntime } from "@tanstack/charts/runtime";
function sourceProps(props) {
  let format = new Intl.NumberFormat(props.locale ?? "en-US", props.valueFormat);
  return {
    ...props,
    formatValue: (value) => format.format(value),
    formatPercentage: (value) => props.percentageFormat === void 0 ? `${Math.round(value)}%` : new Intl.NumberFormat(props.locale ?? "en-US", props.percentageFormat).format(props.percentageFormat.style === "percent" ? value / 100 : value)
  };
}
function mountFunnel(element, initial, observe) {
  let props = initial, focused = props.hoveredIndex ?? null, host;
  return host = new FunnelHost(element, sourceProps(props), `${props.id}-live`, props.data, focused, (index) => {
    if (props.hoveredIndex === void 0)
      focused = index, host?.update(props.data, focused);
    observe(index);
  }, () => performance.now(), (size) => host?.acceptLayout(size, !0), { respectReducedMotion: !0 }), {
    update(next) {
      if (next.id !== initial.id)
        throw TypeError("Funnel chart id must remain stable");
      if (props = next, props.hoveredIndex !== void 0)
        focused = props.hoveredIndex;
      host?.configure(sourceProps(props)), host?.update(props.data, focused);
    },
    destroy() {
      host?.destroy(), host = void 0;
    }
  };
}
function funnelScene2(props) {
  let runtime = createChartRuntime();
  try {
    return runtime.render(funnelDefinition(sourceProps(props), props.id, !1), {
      width: 640,
      height: 640 / (props.orientation === "vertical" ? 0.5555555555555556 : 2.2)
    });
  } finally {
    runtime.destroy();
  }
}
export {
  funnelEntranceVars,
  funnelHoverVars,
  funnelScene2 as funnelScene,
  funnelStageCss,
  mountFunnel,
  popExtra
};
