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

// effect-ui/chart-core/pie/private/host.ts
import { mountChartRenderer } from "@tanstack/charts/renderer";

// effect-ui/chart-core/pie/private/center.ts
import NumberFlowLite, { define, formatToData } from "number-flow/lite";
var defaultCenterStatFormat = {
  maximumFractionDigits: 0,
  notation: "standard"
};

class PolarNumber extends NumberFlowLite {
}
function createPolarCenter() {
  define("fk-polar-number", PolarNumber);
  let node = document.createElement("div"), flow = new PolarNumber;
  flow.batched = !1, flow.dataset.willChange = "";
  let value = document.createElement("span");
  value.append(flow);
  let label = document.createElement("span");
  node.dataset.slot = "center-stat";
  let signature = "", committed = !1, currentData;
  return {
    node,
    setReducedMotion(reducedMotion) {
      flow.animated = !reducedMotion;
    },
    update(options, radius, reading, caption, custom = !1) {
      let side = radius * 2 - 16;
      if (node.className = [
        "ts-bkm-center-stat [[data-bkm-chart]_&]:[width:var(--bkm-center-side,100%)] [[data-bkm-chart]_&]:[height:var(--bkm-center-side,100%)]",
        "items-center justify-center",
        custom ? "hidden" : "flex flex-col text-center",
        options.className ?? ""
      ].filter(Boolean).join(" "), node.style.cssText = `--bkm-center-side:${Number.isFinite(side) && side >= 0 ? `${side}px` : "100%"}`, value.parentElement !== node)
        node.replaceChildren(value, label);
      value.className = options.valueClassName ?? "ts-bkm-center-stat-value", label.className = options.labelClassName ?? "ts-bkm-center-stat-label", label.textContent = caption;
      let next = JSON.stringify([reading, options.formatOptions, options.prefix, options.suffix]);
      if (next !== signature)
        signature = next, currentData = formatToData(reading, new Intl.NumberFormat(void 0, options.formatOptions ?? defaultCenterStatFormat), options.prefix, options.suffix), flow.data = currentData;
    },
    commit() {
      if (!committed)
        committed = !0, flow.data = currentData;
    },
    destroy() {
      flow.animated = !1, node.remove();
    }
  };
}

// effect-ui/chart-core/pie/private/host.ts
var mountPolar = function(element, initialData, initialFocus, observe, clock, initial, observeSize) {
  let root = document.createElement("div"), surface = document.createElement("div"), overlay = document.createElement("div"), motionPreference = element.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)");
  root.dataset.bkmChart = initial.family, root.dataset.slot = "chart", surface.className = "ts-chart-host relative w-full h-full", overlay.className = "items-center flex inset-0 justify-center pointer-events-none absolute", root.append(surface, overlay), element.append(root);
  let frame = initial, data = initialData, focused = initialFocus, size = 0, chart, interaction, previous = null, destroyed = !1, resizeFrame = 0, measured = !1, centers = [], reading = () => {
    let records = frame.centers(data, size, focused);
    while (centers.length > records.length)
      centers.pop()?.destroy();
    records.forEach((r, i) => {
      let center = centers[i];
      if (center === void 0)
        center = createPolarCenter(), centers.push(center), overlay.append(center.node);
      center.setReducedMotion(motionPreference?.matches ?? !1), center.update(r.options, r.radius, r.value, r.label, r.custom), center.commit();
    });
  }, applyHover = () => {
    let next = frame.scrubbing ? null : focused;
    if (next === previous) {
      reading();
      return;
    }
    let prior = previous;
    if (previous = next, next === null)
      delete root.dataset.hover;
    else
      root.dataset.hover = String(next);
    frame.hover(root, prior, next), reading();
  }, report = (index) => {
    observe(index), frame.onHoverChange?.(index);
  }, paint = () => {
    if (destroyed)
      return;
    let fixed = frame.size !== void 0 && frame.size !== 0, nextSize = fixed ? frame.size ?? 640 : root.getBoundingClientRect().width, priorSize = size;
    if (size = nextSize < 10 ? 0 : nextSize, !measured || size !== priorSize)
      measured = !0, observeSize(size);
    if (root.className = [
      "items-center flex justify-center relative",
      fixed ? "[width:var(--bkm-polar-size)] [height:var(--bkm-polar-size)]" : "[aspect-ratio:1_/_1] w-full",
      frame.className ?? ""
    ].filter(Boolean).join(" "), root.style.cssText = fixed ? `--bkm-polar-size:${frame.size}px` : "", applyChartStyle(root, frame.style), size < 10) {
      chart?.destroy(), chart = void 0, surface.hidden = !0, overlay.hidden = !0;
      return;
    }
    surface.hidden = !1, overlay.hidden = !1;
    let reducedMotion = motionPreference?.matches ?? !1;
    frame.geometry(root, data, size, reducedMotion);
    let options = {
      ...frame.definition(data, size, reducedMotion),
      width: size,
      height: size,
      measureText: () => ({ width: 0, height: 0, x: 0, y: 0 }),
      onFocusChange: (p) => {
        hold.onFocus(p), report(p === null ? null : frame.indexOf(p.datum));
      },
      onRender: (ctx) => {
        interaction = ctx.interaction;
      }
    };
    if (chart === void 0)
      chart = mountChartRenderer(surface, options);
    else
      chart.update(options);
    applyHover();
  }, hold = createKeyboardHold(root, () => interaction), releaseTap = mountTapFocus(root, () => interaction), observer = new ResizeObserver(() => {
    if (frame.size !== void 0 && frame.size !== 0)
      return;
    cancelAnimationFrame(resizeFrame), resizeFrame = requestAnimationFrame(() => {
      let width = root.getBoundingClientRect().width;
      if (Math.abs(width - size) >= 0.5)
        paint();
    });
  });
  return observer.observe(root), motionPreference?.addEventListener("change", paint), paint(), {
    configure(next) {
      frame = next, paint();
    },
    update(next, index) {
      let changed = data !== next;
      if (data = next, focused = index, changed)
        paint();
      else
        applyHover();
    },
    destroy() {
      if (destroyed)
        return;
      destroyed = !0, motionPreference?.removeEventListener("change", paint), observer.disconnect(), cancelAnimationFrame(resizeFrame), hold.destroy(), releaseTap(), chart?.destroy();
      for (let center of centers)
        center.destroy();
      frame.cleanup(), root.remove();
    }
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

// effect-ui/chart-core/kit/motion/springs.ts
var CROSSHAIR_SPRING = { damping: 30, mass: 1, stiffness: 300 }, TOOLTIP_BOX_SPRING = { damping: 20, mass: 1, stiffness: 100 }, HIGHLIGHT_SPRING = { damping: 28, mass: 1, stiffness: 180 }, DATE_PILL_SPRING = { damping: 35, mass: 1, stiffness: 400 }, HOVER_SPRING = { damping: 25, mass: 1, stiffness: 400 }, LIVE_Y_TICK_SPRING = { damping: 24, mass: 1, stiffness: 180 }, GAUGE_NOTCH_ENTER_SPRING = { damping: 20, mass: 1, stiffness: 300 }, MARKER_BODY_SPRING = { damping: 25, mass: 1, stiffness: 300 }, MARKER_BADGE_SPRING = { damping: 20, mass: 1, stiffness: 400 }, MARKER_ITEM_SPRING = { damping: 22, mass: 1, stiffness: 400 }, MARKER_ACT_SPRING = { damping: 17, mass: 1, stiffness: 400 };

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

// effect-ui/chart-core/pie/private/hover.ts
var baseCss = (host, fade) => `${host}[data-hover] g.bkm-pie-arc{--bkm-pie-opacity:${fade}}`, PIE_HOST = '[data-bkm-chart="pie"]', buildPieCss = (fade, rows, host = PIE_HOST) => {
  let css = baseCss(host, fade);
  for (let row of rows) {
    let slice = `g.bkm-pie-role${row.roleIndex}`;
    if (css += `${host}[data-hover="${row.sliceIndex}"] ${slice}{--bkm-pie-opacity:1}`, row.effect === "translate")
      css += `${host}[data-hover="${row.sliceIndex}"] ${slice}{--bkm-pie-transform:var(--bkm-tf${row.roleIndex})}`;
  }
  return css;
}, pieHoverVars = (rows, geometry) => {
  let vars = {}, grow = [];
  for (let row of rows) {
    if (vars[`--bkm-glow${row.roleIndex}`] = row.glowColor, row.offset === 0)
      continue;
    switch (row.effect) {
      case "translate": {
        let mid = (row.startAngle + row.endAngle) / 2;
        vars[`--bkm-tf${row.roleIndex}`] = `translate(${Math.sin(mid) * row.offset}px,${-Math.cos(mid) * row.offset}px)`;
        break;
      }
      case "grow": {
        if (geometry.isDonut)
          grow.push(row.roleIndex), vars[`--bkm-gd${row.roleIndex}`] = `path("${geometry.pathAt(row, geometry.outerRadius + row.offset)}")`;
        else
          vars[`--bkm-tf${row.roleIndex}`] = `scale(${(geometry.outerRadius + row.offset) / geometry.outerRadius})`;
        break;
      }
      default:
        break;
    }
  }
  return { grow: grow.join(" "), vars };
}, createPieHoverSprings = (rows, springDriver) => {
  let byIndex = /* @__PURE__ */ new Map;
  for (let row of rows)
    if (row.offset !== 0 && row.effect === "translate")
      byIndex.set(row.sliceIndex, [...byIndex.get(row.sliceIndex) ?? [], row]);
  let groups = /* @__PURE__ */ new Map, groupOf = (host, index) => {
    let cached = groups.get(index);
    if (cached?.isConnected === !0)
      return cached;
    let found = host.querySelector(`g.bkm-pie-role${index}`);
    if (found === null)
      groups.delete(index);
    else
      groups.set(index, found);
    return found;
  }, retarget = (host, row, hovered, previous) => {
    let index = row.sliceIndex, group = groupOf(host, row.roleIndex);
    if (group === null || isMotionNode(group))
      return;
    let hot = (state) => state === index;
    if (row.effect === "translate") {
      let mid = (row.startAngle + row.endAngle) / 2, dx = Math.sin(mid), dy = -Math.cos(mid);
      springDriver.play({
        affine: !0,
        el: group,
        frames: !0,
        frame: (value) => ({ transform: `translate(${dx * value}px,${dy * value}px)` }),
        rest: hot(previous) ? row.offset : 0,
        spring: HOVER_SPRING,
        target: hot(hovered) ? row.offset : 0
      });
    }
  };
  return (host, previous, next) => {
    for (let index of /* @__PURE__ */ new Set([previous, next]))
      if (index !== null)
        for (let row of byIndex.get(index) ?? [])
          retarget(host, row, next, previous);
  };
};

// effect-ui/chart-core/pie/entrance-renderer.ts
import { constUndefined } from "effect/Function";
import { animateSingleValue, motionValue } from "motion-dom-effect-ui-charts";
import { createSvgChartRenderer } from "@tanstack/charts/svg/renderer";

// effect-ui/chart-core/pie/grow-motion.ts
import { createAnimationState, springValue, SVGVisualElement } from "motion-dom-effect-ui-charts";
function createPieGrowMotion(initialRadius, paint) {
  let radius = springValue(initialRadius, { stiffness: 400, damping: 25 }), target = initialRadius, visual, animation, element, release = radius.on("change", paint), destroyVisual = () => {
    if (visual === void 0)
      return;
    for (let value of visual.values.values())
      value.stop();
    visual.unmount(), visual = void 0, animation = void 0, element = void 0;
  };
  return {
    radius: () => radius.get(),
    retarget(next) {
      if (target === next)
        return;
      target = next, radius.set(next);
    },
    paintComplete(path, d) {
      if (element !== path)
        destroyVisual();
      let props = {
        animate: { d },
        transition: { d: { type: "spring", stiffness: 400, damping: 25 } }
      };
      if (visual === void 0)
        visual = new SVGVisualElement({
          visualState: {
            latestValues: { d },
            renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {}, attrs: {} }
          },
          props,
          presenceContext: null,
          reducedMotionConfig: "never"
        }), animation = createAnimationState(visual), visual.animationState = animation, visual.mount(path), element = path;
      visual.update(props, null), visual.render(), animation?.animateChanges();
    },
    destroy() {
      release(), radius.destroy(), destroyVisual();
    }
  };
}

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

// effect-ui/chart-core/pie/entrance-renderer.ts
function createPieEntranceRenderer() {
  let base = createSvgChartRenderer(), geometry, props, hovered = null, reducedMotion = !1, hoverListeners = /* @__PURE__ */ new Set, currentGeometry = () => geometry, filterOf = (row) => row.showGlow && hovered === row.sliceIndex ? `drop-shadow(0 0 12px ${row.glowColor})` : "none", createSlice = (row, path, delay, complete, initialRadius, enterTransition, initialFilter = filterOf(row)) => {
    let progress = motionValue(0), grow, state = {
      row,
      path,
      progress,
      complete,
      delay,
      reducedMotion,
      initialFilter,
      stop: constUndefined,
      draw: () => {
        let current = currentGeometry();
        if (current === void 0)
          return;
        state.path.style.filter = reducedMotion ? filterOf(state.row) : state.initialFilter;
        let hot = hovered === state.row.sliceIndex, targetRadius = current.outerRadius + (hot ? state.row.offset : 0);
        if (grow?.retarget(targetRadius), state.complete && grow !== void 0) {
          grow.paintComplete(state.path, current.pathAt(state.row, targetRadius));
          return;
        }
        let value = state.complete ? 1 : progress.get(), arc = state.row, endAngle = arc.startAngle + (arc.endAngle - arc.startAngle) * value;
        if (state.complete)
          state.path.setAttribute("d", current.pathAt(arc, current.outerRadius));
        else {
          let pathString = endAngle <= arc.startAngle + 0.01 ? "" : current.pathAt({ ...arc, endAngle }, grow?.radius() ?? current.outerRadius);
          state.path.setAttribute("d", pathString);
        }
      }
    };
    if (row.effect === "grow")
      grow = createPieGrowMotion(initialRadius, state.draw);
    let release = progress.on("change", (value) => {
      if (value >= 1 && !state.complete)
        state.initialFilter = filterOf(state.row), state.complete = !0;
      state.draw();
    }), controls = row.animate && !complete ? animateSingleValue(progress, 1, {
      ...mountProgressOptions(enterTransition),
      delay
    }) : void 0;
    return state.stop = () => {
      controls?.stop(), release(), progress.destroy(), grow?.destroy();
    }, state.draw(), state;
  }, renderer = {
    ...base,
    mount(container, options) {
      let surface = base.mount(container, options), roles = /* @__PURE__ */ new Map, retainedFilter = (prior, row, sameComponent) => {
        if (prior !== void 0 && prior.row.animate === row.animate && (!row.animate || sameComponent && (prior.complete || prior.row.sliceIndex === row.sliceIndex)))
          return prior.initialFilter;
        return filterOf(row);
      }, paintHover = () => {
        for (let state of roles.values())
          state.draw();
      };
      hoverListeners.add(paintHover);
      let { render } = surface, { destroy } = surface;
      return surface.render = (scene, ...args) => {
        render(scene, ...args);
        let { element } = surface;
        if (element instanceof SVGElement)
          element.classList.add("[contain:layout_style_paint]"), element.classList.add("overflow-hidden!");
        if (geometry === void 0 || props === void 0)
          return;
        let seen = /* @__PURE__ */ new Set;
        for (let row of geometry.rows) {
          let path = surface.element.querySelector(`g.bkm-pie-role${row.roleIndex} path`);
          if (path === null)
            continue;
          seen.add(row.roleIndex);
          let delay = (0.1 + row.sliceIndex * 0.08) * (props.enterStaggerScale ?? 1), prior = roles.get(row.roleIndex), sameComponent = prior !== void 0 && prior.reducedMotion === reducedMotion && prior.row.animate === row.animate && prior.row.effect === "grow" === (row.effect === "grow");
          if (sameComponent && prior.row.sliceIndex === row.sliceIndex && prior.row.animate === row.animate && prior.delay === delay) {
            prior.row = row, prior.path = path, prior.draw();
            continue;
          }
          prior?.stop();
          let state = createSlice(row, path, delay, !row.animate || prior?.complete === !0 && (sameComponent || prior.reducedMotion), geometry.outerRadius, props.enterTransition, retainedFilter(prior, row, sameComponent));
          roles.set(row.roleIndex, state);
        }
        for (let [index, state] of roles)
          if (!seen.has(index))
            state.stop(), roles.delete(index);
      }, surface.destroy = () => {
        for (let role of roles.values())
          role.stop();
        roles.clear(), hoverListeners.delete(paintHover), destroy();
      }, {
        renderer,
        get element() {
          return surface.element;
        },
        supportsStateFocus: !0,
        render: surface.render,
        paintFocus: (...args) => surface.paintFocus(...args),
        clientToScene: (scene, x, y) => surface.clientToScene?.(scene, x, y) ?? null,
        destroy: surface.destroy
      };
    }
  };
  return {
    renderer,
    hover(index) {
      hovered = index;
      for (let listener of hoverListeners)
        listener();
    },
    configure(nextGeometry, nextProps, focused, reduce = !1) {
      geometry = nextGeometry, props = nextProps, hovered = focused, reducedMotion = reduce;
    }
  };
}

// effect-ui/chart-core/pie/definition.ts
import { pie as d3Pie } from "d3-shape";
import { defineChart } from "@tanstack/charts/scene";
import { polar, radialArc } from "@tanstack/charts/polar";

// effect-ui/chart-core/pie/arc.ts
import { arc as d3Arc } from "d3-shape";
var buildBaseArc = (row, outerRadius) => d3Arc().startAngle((datum) => datum.startAngle).endAngle((datum) => datum.endAngle).padAngle((datum) => datum.padAngle).innerRadius(row.innerRadius).outerRadius(outerRadius).cornerRadius(row.cornerRadius), pieArcGenerator = (options) => (layout) => buildBaseArc(options, layout.radius), pieArcPath = (options, outerRadius, row) => buildBaseArc(options, outerRadius)(row) ?? "";

// effect-ui/chart-core/pie/private/focus.ts
var TAU = Math.PI * 2;
var insideSector = (target, radius, angle) => {
  if (radius < target.innerRadius || radius > target.outerRadius)
    return !1;
  if (radius < 0.000000001)
    return !0;
  let sweep = target.endAngle - target.startAngle;
  if (sweep >= TAU)
    return !0;
  let wrapped = ((angle - target.startAngle) % TAU + TAU) % TAU;
  return (wrapped > TAU - 0.000000001 ? 0 : wrapped) <= sweep + 0.000000001;
}, createAnnularFocus = (options) => {
  let { center, targets, indexOf, focusable, navigable, scaleOf, hovered } = options, bucketed = null, buckets = /* @__PURE__ */ new Map, ofIndex = (points, index) => {
    if (bucketed !== points) {
      buckets = /* @__PURE__ */ new Map;
      for (let point of points) {
        if (!focusable(point))
          continue;
        let key = indexOf(point.datum), bucket = buckets.get(key);
        if (bucket)
          bucket.push(point);
        else
          buckets.set(key, [point]);
      }
      bucketed = points;
    }
    return buckets.get(index)?.slice() ?? [];
  }, reversed = targets.toReversed();
  return {
    group: (points, { point }) => ofIndex(points, indexOf(point.datum)),
    navigation: (points) => points.filter(navigable).filter((point, index, all) => all.findIndex((candidate) => indexOf(candidate.datum) === indexOf(point.datum)) === index).toSorted((left, right) => indexOf(left.datum) - indexOf(right.datum)),
    resolve: (points, { x, y }) => {
      let dx = x - center, dy = y - center, radius = Math.hypot(dx, dy), angle = Math.atan2(dx, -dy), current = hovered?.() ?? null;
      for (let target of reversed) {
        let scale = scaleOf ? scaleOf(target.index, current) : 1, scaled = scale === 1 ? target : {
          ...target,
          innerRadius: target.innerRadius * scale,
          outerRadius: target.outerRadius * scale
        };
        if (insideSector(scaled, radius, angle))
          return ofIndex(points, target.index);
      }
      return [];
    }
  };
};

// effect-ui/chart-core/pie/options.ts
import { Schema } from "effect";
var PieData = Schema.Struct({
  label: Schema.String,
  value: Schema.Number,
  color: Schema.optionalKey(Schema.String),
  fill: Schema.optionalKey(Schema.String)
});
var defaultPieColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)"
];

// effect-ui/chart-core/pie/definition.ts
var scopePaint = (paint, id) => paint.replace(/url\(#([^)]*)\)/g, `url(#${id}-$1)`);
function pieGeometry(props, size, id, reducedMotion = !1) {
  let hoverOffset = props.hoverOffset ?? 10, innerRadius = props.innerRadius ?? 0, cornerRadius = props.cornerRadius ?? 0, arcs = d3Pie().value((d) => d.value).startAngle(props.startAngle ?? -Math.PI / 2).endAngle(props.endAngle ?? 3 * Math.PI / 2).padAngle(props.padAngle ?? 0).sort(null)([...props.data]).map((a, index) => ({
    data: a.data,
    index,
    startAngle: a.startAngle,
    endAngle: a.endAngle,
    padAngle: a.padAngle,
    value: a.value
  })), configByIndex = new Map(props.geometryScrubbing ? [] : props.children.flatMap((child) => child.kind === "slice" ? [[child.props.index, child.props]] : [])), configs = arcs.map((arc) => props.geometryScrubbing ? { index: arc.index, animate: !1, showGlow: !1, hoverEffect: "none" } : configByIndex.get(arc.index) ?? { index: arc.index }), color = (index) => props.data[index]?.color || defaultPieColors[index % 5] || "var(--chart-1)", fill = (index) => {
    let paint = props.data[index]?.fill;
    return paint ? scopePaint(paint, id) : color(index);
  };
  return {
    rows: configs.flatMap((config, roleIndex) => {
      let arc = arcs[config.index];
      if (arc === void 0)
        return [];
      let effect = reducedMotion ? "none" : config.hoverEffect ?? "translate";
      return [
        {
          roleIndex,
          sliceIndex: arc.index,
          startAngle: arc.startAngle,
          endAngle: arc.endAngle,
          padAngle: arc.padAngle,
          fill: config.fill ? scopePaint(config.fill, id) : fill(arc.index),
          effect,
          offset: effect === "none" ? 0 : config.hoverOffset ?? hoverOffset,
          animate: !reducedMotion && config.animate !== !1,
          glowColor: config.color || color(arc.index),
          showGlow: config.showGlow !== !1,
          className: config.className ?? ""
        }
      ];
    }),
    arcs,
    hoverOffset,
    innerRadius,
    cornerRadius,
    outerRadius: size / 2 - hoverOffset,
    color,
    fill,
    totalValue: props.data.reduce((a, d) => a + d.value, 0),
    pathAt: (row, radius) => pieArcPath({ innerRadius, cornerRadius }, radius, row)
  };
}
function buildPieDefinition(props, size, id, reducedMotion = !1) {
  let geometry = pieGeometry(props, size, id, reducedMotion), { rows, innerRadius, cornerRadius, hoverOffset } = geometry, slices = rows.map((row) => radialArc([row], {
    className: `bkm-pie-arc bkm-pie-s${row.sliceIndex} bkm-pie-role${row.roleIndex} ${row.className}`.trim(),
    fill: (d) => d.fill,
    generator: pieArcGenerator({ innerRadius, cornerRadius }),
    id: `pie:slice-${row.sliceIndex}:role-${row.roleIndex}`,
    key: (d) => `pie:slice-${d.sliceIndex}`,
    motion: !1
  })), spec = {
    focus: createAnnularFocus({
      center: size / 2,
      indexOf: (d) => d.sliceIndex,
      focusable: (p) => p.markId.startsWith("pie:slice-"),
      navigable: (p) => p.markId.startsWith("pie:slice-"),
      targets: rows.map((r) => ({
        index: r.sliceIndex,
        innerRadius,
        outerRadius: size / 2 - hoverOffset,
        startAngle: r.startAngle,
        endAngle: r.endAngle
      }))
    }),
    focusRing: !1,
    guides: !1,
    marks: [
      polar({
        id: "pie",
        inset: hoverOffset,
        marks: slices,
        radiusRatio: 1,
        scales: { angle: null, radius: null }
      })
    ],
    scales: { x: null, y: null },
    theme: { palette: defaultPieColors },
    tooltip: !1
  };
  return defineChart(spec, { focus: spec.focus });
}

// effect-ui/chart-core/pie/host.ts
class PieHost {
  #host;
  #entrance = createPieEntranceRenderer();
  #driver;
  #focused;
  #props;
  #hover;
  #reducedMotion = !1;
  #style;
  #containerRef;
  #id;
  constructor(element, props, id, data, focused, observe, clock, observeSize, containerRef) {
    this.#driver = createSpringDriver(clock), this.#containerRef = containerRef, this.#props = props, this.#focused = focused, this.#id = id, this.#host = mountPolar(element, data, focused, observe, clock, this.#frame(), observeSize);
  }
  #frame() {
    let props = this.#props, id = this.#id, frame = {
      family: "pie",
      scrubbing: props.geometryScrubbing ?? !1,
      indexOf: (r) => r.sliceIndex,
      definition: (data, size, reducedMotion) => {
        let definition = {
          definition: buildPieDefinition({ ...props, data }, size, id, reducedMotion),
          renderer: this.#entrance.renderer,
          ariaLabel: props.ariaLabel ?? "Pie chart",
          idPrefix: id
        };
        return props.ariaDescription === void 0 ? definition : { ...definition, ariaDescription: props.ariaDescription };
      },
      geometry: (root, data, size, reducedMotion) => {
        if (root instanceof HTMLDivElement)
          this.#containerRef.current = root;
        if (reducedMotion && !this.#reducedMotion)
          this.#driver.destroy();
        this.#reducedMotion = reducedMotion;
        let g = pieGeometry({ ...props, data }, size, id, reducedMotion);
        if (this.#entrance.configure(g, props, this.#focused, reducedMotion), this.#style === void 0)
          this.#style = document.createElement("style"), root.append(this.#style);
        root.dataset.bkmPieScope = id, this.#style.textContent = buildPieCss(0.4, g.rows, `[data-bkm-pie-scope="${CSS.escape(id)}"]`);
        let geometry = {
          isDonut: g.innerRadius >= 1,
          outerRadius: g.outerRadius,
          pathAt: g.pathAt
        }, vars = pieHoverVars(g.rows, geometry), previousStyles = [...root.style];
        for (let key of previousStyles)
          if (key.startsWith("--bkm-tf") || key.startsWith("--bkm-gd") || key.startsWith("--bkm-glow"))
            root.style.removeProperty(key);
        for (let [key, value] of Object.entries(vars.vars))
          root.style.setProperty(key, value);
        if (vars.grow)
          root.dataset.bkmGrow = vars.grow;
        else
          delete root.dataset.bkmGrow;
        this.#hover = createPieHoverSprings(g.rows, this.#driver), root.querySelector("[data-polar-resources]")?.remove();
        let resources = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        resources.dataset.polarResources = "", resources.setAttribute("aria-hidden", "true"), resources.setAttribute("class", "h-0 overflow-hidden pointer-events-none absolute w-0");
        let defs = document.createElementNS(resources.namespaceURI, "defs");
        for (let child of props.children)
          if (child.kind === "resource")
            defs.append(child.render(id));
        resources.append(defs), root.append(resources);
      },
      hover: (root, previous, next) => {
        this.#hover?.(root, previous, next), this.#entrance.hover(next);
      },
      centers: (data, _size, index) => (props.innerRadius ?? 0) <= 0 ? [] : props.children.flatMap((child) => {
        if (child.kind !== "center")
          return [];
        let datum = props.geometryScrubbing === !0 || index === null ? void 0 : data[index];
        return [
          {
            options: child.props,
            radius: props.innerRadius ?? 0,
            value: datum?.value ?? data.reduce((a, d) => a + d.value, 0),
            label: datum?.label ?? child.props.defaultLabel ?? "Total",
            custom: datum !== void 0 && child.props.children !== void 0
          }
        ];
      }),
      cleanup: () => {
        this.#containerRef.current = null, this.#driver.destroy();
      }
    }, sized = props.size === void 0 ? frame : { ...frame, size: props.size }, named = props.className === void 0 ? sized : { ...sized, className: props.className }, styled = props.style === void 0 ? named : { ...named, style: props.style };
    return props.onHoverChange === void 0 ? styled : { ...styled, onHoverChange: props.onHoverChange };
  }
  configure(props) {
    if (props === this.#props)
      return;
    this.#props = props, this.#host.configure(this.#frame());
  }
  update(data, focused) {
    this.#focused = focused, this.#host.update(data, focused);
  }
  destroy() {
    this.#host.destroy();
  }
}

// effect-ui/chart-core/ring/host.ts
import { createSvgChartRenderer as createSvgChartRenderer2 } from "@tanstack/charts/svg/renderer";

// effect-ui/chart-core/ring/options.ts
import { Schema as Schema2 } from "effect";
var RingData = Schema2.Struct({
  label: Schema2.String,
  value: Schema2.Number,
  maxValue: Schema2.Number,
  color: Schema2.optionalKey(Schema2.String)
});
var defaultRingColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)"
];

// effect-ui/chart-core/ring/geometry.ts
var ringColor = function(data, config) {
  if (config.color !== void 0 && config.color !== "")
    return config.color;
  let color = data[config.index]?.color;
  if (color !== void 0 && color !== "")
    return color;
  return defaultRingColors[config.index % 5] ?? "var(--chart-1)";
};
function ringGeometry(props, size) {
  let strokeWidth = props.strokeWidth ?? 12, ringGap = props.ringGap ?? 6, baseInnerRadius = props.baseInnerRadius ?? 60, designOuter = baseInnerRadius + props.data.length * strokeWidth + Math.max(0, props.data.length - 1) * ringGap, fit = designOuter > 0 ? Math.min(1, (size / 2 - 8) / designOuter) : 1, startAngle = props.startAngle ?? -Math.PI / 2, endAngle = props.endAngle ?? 3 * Math.PI / 2, configByIndex = new Map(props.geometryScrubbing === !0 ? [] : props.children.flatMap((child) => child.kind === "ring" ? [[child.props.index, child.props]] : [])), rings = props.data.map((_, index) => props.geometryScrubbing === !0 ? { index, animate: !1 } : configByIndex.get(index) ?? { index }), color = (index) => ringColor(props.data, { index }), rows = rings.flatMap((config, roleIndex) => {
    let { index } = config, d = props.data[index];
    if (d === void 0)
      return [];
    let innerRadius = baseInnerRadius + index * (strokeWidth + ringGap), progress = d.value / d.maxValue, progressEndAngle = startAngle + (endAngle - startAngle) * progress, common = {
      animate: config.animate !== !1,
      cornerRadius: config.lineCap === "butt" ? 0 : strokeWidth / 2,
      innerRadius,
      outerRadius: innerRadius + strokeWidth,
      roleIndex,
      ringIndex: index,
      startAngle
    }, track = {
      ...common,
      endAngle,
      fill: "var(--bkm-border)",
      key: `ring-${index}-role-${roleIndex}-track`,
      kind: "track"
    };
    return progressEndAngle <= startAngle + 0.01 ? [track] : [
      track,
      {
        ...common,
        endAngle: progressEndAngle,
        fill: ringColor(props.data, config),
        key: `ring-${index}-role-${roleIndex}-progress`,
        kind: "progress"
      }
    ];
  });
  return {
    rings,
    rows,
    fit,
    startAngle,
    endAngle,
    strokeWidth: strokeWidth * fit,
    ringGap: ringGap * fit,
    baseInnerRadius: baseInnerRadius * fit,
    totalValue: props.data.reduce((a, d) => a + d.value, 0),
    color,
    getRingRadii: (index) => ({
      innerRadius: (baseInnerRadius + index * (strokeWidth + ringGap)) * fit,
      outerRadius: (baseInnerRadius + index * (strokeWidth + ringGap) + strokeWidth) * fit
    })
  };
}

// effect-ui/chart-core/ring/definition.ts
import { defineChart as defineChart2 } from "@tanstack/charts/scene";
import { polar as polar2, radialArc as radialArc2 } from "@tanstack/charts/polar";

// effect-ui/chart-core/ring/arc.ts
import { arc as d3Arc2 } from "d3-shape";
var ringArcGenerator = (fit) => () => d3Arc2().startAngle((row) => row.startAngle).endAngle((row) => row.endAngle).innerRadius((row) => row.innerRadius * fit).outerRadius((row) => row.outerRadius * fit).cornerRadius((row) => row.cornerRadius * fit);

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

// effect-ui/chart-core/ring/visual.ts
import { animateSingleValue as animateSingleValue2, createAnimationState as createAnimationState2, motionValue as motionValue2, SVGVisualElement as SVGVisualElement2 } from "motion-dom-effect-ui-charts";
import { Option, Schema as Schema3 } from "effect";
var SVG_NS2 = "http://www.w3.org/2000/svg", decodeScale = Schema3.decodeUnknownOption(Schema3.Number);
function createRingVisual(initialProps, initialRing, initialFocus = null) {
  let element = document.createElementNS(SVG_NS2, "g"), track = document.createElementNS(SVG_NS2, "path"), path = document.createElementNS(SVG_NS2, "path"), expand = motionValue2(0), progress = motionValue2(0), props = initialProps, ring = initialRing, hovered = initialFocus, reducedMotion = !1, initialFilter, trackRow, progressRow, fit = 1, expandComplete = !1, progressComplete = !1, lastExpandDelay, lastProgressDelay, lastIndex, visual, animation;
  element.classList.add("cursor-pointer"), element.append(track);
  let hoverScale = () => {
    if (hovered === ring.index)
      return 1.03;
    return hovered !== null && hovered < ring.index ? 1.02 : 1;
  }, opacity = () => hovered !== null && hovered !== ring.index ? 0.35 : 1, motionProps = () => ({
    animate: { scale: hoverScale(), opacity: opacity() },
    transition: {
      scale: { type: "spring", stiffness: 400, damping: 25 },
      opacity: { duration: 0.15 }
    }
  }), stopVisual = () => {
    if (visual === void 0)
      return;
    for (let value of visual.values.values())
      value.stop();
    visual.unmount(), visual = void 0, animation = void 0;
  }, paintPaths = (row, enterDone) => {
    let arc = ringArcGenerator(fit)();
    track.setAttribute("d", arc(row) ?? ""), track.setAttribute("fill", row.fill);
    let canSweep = enterDone || expandComplete, value = enterDone || progressComplete ? 1 : progress.get(), end = progressRow === void 0 ? 0 : progressRow.startAngle + (progressRow.endAngle - progressRow.startAngle) * value, d = progressRow === void 0 || !canSweep || end <= progressRow.startAngle + 0.01 ? "" : arc({ ...progressRow, endAngle: end }) ?? "";
    if (d === "" && (enterDone || !expandComplete))
      path.remove();
    else
      path.setAttribute("d", d), path.setAttribute("fill", progressRow?.fill ?? ""), element.append(path);
    let filter = ring.showGlow !== !1 && hovered === ring.index ? `drop-shadow(0 0 12px ${ringColor(props.data, ring)})` : "none";
    initialFilter ??= filter, element.style.filter = reducedMotion ? filter : initialFilter;
  }, paintMotion = (enterDone) => {
    if (props.geometryScrubbing === !0) {
      stopVisual(), element.style.removeProperty("scale"), element.style.removeProperty("transform"), element.style.removeProperty("opacity");
      return;
    }
    if (reducedMotion) {
      stopVisual(), element.style.removeProperty("scale"), element.style.removeProperty("transform"), element.style.opacity = String(opacity());
      return;
    }
    if (!enterDone && !expandComplete) {
      stopVisual(), element.style.transform = "", element.classList.add("[transform-origin:0px_0px]"), element.style.scale = String(Math.max(0, Math.min(1, expand.get()))), element.style.opacity = String(opacity());
      return;
    }
    if (element.style.removeProperty("scale"), visual === void 0) {
      let scale = enterDone ? hoverScale() : 1;
      visual = new SVGVisualElement2({
        visualState: {
          latestValues: { scale, opacity: opacity() },
          renderState: { style: {}, transform: {}, transformOrigin: {}, vars: {}, attrs: {} }
        },
        props: motionProps(),
        presenceContext: null,
        reducedMotionConfig: "never"
      }), animation = createAnimationState2(visual), visual.animationState = animation, visual.mount(element);
    }
    visual.update(motionProps(), null), visual.render(), animation?.animateChanges();
  }, paint = () => {
    if (trackRow === void 0) {
      initialFilter = void 0, stopVisual(), element.remove();
      return;
    }
    let enterDone = ring.animate === !1 || expandComplete && progressComplete;
    paintPaths(trackRow, enterDone), paintMotion(enterDone);
  }, releaseExpand = expand.on("change", (value) => {
    expandComplete ||= value >= 1, paint();
  }), releaseProgress = progress.on("change", (value) => {
    progressComplete ||= value >= 1, paint();
  });
  return {
    element,
    configure: (nextProps, nextRing, nextTrack, nextProgress, nextFit, reduce = !1) => {
      props = nextProps, ring = nextRing, trackRow = nextTrack, progressRow = nextProgress, fit = nextFit, reducedMotion = reduce;
      let stagger = props.enterStaggerScale ?? 1, expandDelay = ring.index * 0.08 * stagger, progressDelay = (0.6 + ring.index * 0.1) * stagger, changedIndex = ring.index !== lastIndex;
      if (reducedMotion || props.geometryScrubbing === !0) {
        expand.stop(), progress.stop(), expandComplete = !0, progressComplete = !0, lastIndex = ring.index, lastExpandDelay = expandDelay, lastProgressDelay = progressDelay, paint();
        return;
      }
      if (changedIndex || expandDelay !== lastExpandDelay)
        expand.stop(), expand.set(0), animateSingleValue2(expand, 1, {
          ...mountProgressOptions(props.enterTransition),
          delay: expandDelay
        }), lastExpandDelay = expandDelay;
      if (changedIndex || progressDelay !== lastProgressDelay)
        progress.stop(), progress.set(0), animateSingleValue2(progress, 1, {
          ...mountProgressOptions(props.enterTransition),
          delay: progressDelay
        }), lastProgressDelay = progressDelay;
      lastIndex = ring.index, paint();
    },
    hover(index) {
      hovered = index, paint();
    },
    scale() {
      if (reducedMotion)
        return 1;
      return Option.getOrElse(decodeScale(visual?.getValue("scale")?.get()), () => Math.max(0, Math.min(1, expand.get())));
    },
    destroy() {
      releaseExpand(), releaseProgress(), stopVisual(), expand.destroy(), progress.destroy(), element.remove();
    }
  };
}

// effect-ui/chart-core/ring/layer.ts
function createRingLayer(retained = !1) {
  let visuals = /* @__PURE__ */ new Map, composed = /* @__PURE__ */ new WeakMap, props, size = 0, active = !1, hovered = null, reducedMotion = !1, destroy = () => {
    for (let visual of visuals.values())
      visual.destroy();
    visuals.clear(), active = !1;
  }, sync = () => {
    if (props === void 0 || !active)
      return;
    let geometry = ringGeometry(props, size), { rings } = geometry;
    for (let [role, ring] of rings.entries()) {
      let visual = visuals.get(role);
      if (visual === void 0)
        visual = createRingVisual(props, ring, props.geometryScrubbing === !0 ? null : hovered), visuals.set(role, visual);
      visual.configure(props, ring, geometry.rows.find((row) => row.roleIndex === role && row.kind === "track"), geometry.rows.find((row) => row.roleIndex === role && row.kind === "progress"), geometry.fit, reducedMotion), visual.hover(props.geometryScrubbing === !0 ? null : hovered);
    }
    for (let [role, visual] of visuals)
      if (role >= rings.length)
        visual.destroy(), visuals.delete(role);
  }, start = () => {
    active = !0, sync();
  }, raw = createSvgLayer("ring-source-roles", (svg) => {
    svg.classList.add("[contain:layout_style_paint]"), svg.classList.remove("overflow-visible"), svg.classList.add("overflow-hidden!"), start();
    let root = document.createElementNS("http://www.w3.org/2000/svg", "g");
    return svg.append(root), {
      destroy() {
        if (root.remove(), !retained)
          destroy();
      },
      render(scene) {
        root.setAttribute("transform", `translate(${scene.width / 2} ${scene.height / 2})`);
        let geometry = props === void 0 ? void 0 : ringGeometry(props, size);
        for (let [role, visual] of visuals)
          if (geometry?.rows.some((row) => row.roleIndex === role && row.kind === "track") === !0)
            root.append(visual.element);
          else if (visual.element.parentNode === root)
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
      let renderer = composeLayers(defaultRenderer, layer);
      return composed.set(defaultRenderer, renderer), renderer;
    }
  };
  return {
    renderer: layer,
    configure(next, nextSize, reduce = !1) {
      if (props?.geometryScrubbing === !0 !== (next.geometryScrubbing === !0) && active)
        destroy(), active = !0;
      props = next, size = nextSize, reducedMotion = reduce, sync();
    },
    start,
    hover(index) {
      hovered = index;
      for (let visual of visuals.values())
        visual.hover(props?.geometryScrubbing === !0 ? null : index);
    },
    scale(index) {
      if (props === void 0 || props.geometryScrubbing === !0)
        return 1;
      return visuals.get(index)?.scale() ?? 1;
    },
    destroy
  };
}

// effect-ui/chart-core/ring/definition.ts
function buildRingDefinition(props, size, runtime) {
  let { rows, fit } = ringGeometry(props, size), generator = ringArcGenerator(fit), resource = runtime.layer ?? createRingLayer();
  resource.configure(props, size, runtime.reducedMotion);
  let layer = resource.renderer, marks = rows.map((row) => radialArc2([row], {
    className: `bkm-rg-arc bkm-rg-${row.ringIndex} bkm-rg-${row.kind}`,
    fill: (d) => d.fill,
    generator,
    id: `ring:${row.key}`,
    key: (d) => `ring:${d.key}`,
    motion: !1,
    renderer: layer
  })), spec = {
    focus: createAnnularFocus({
      center: size / 2,
      indexOf: (d) => d.ringIndex,
      focusable: (p) => p.markId.startsWith("ring:ring-"),
      navigable: (p) => p.markId.endsWith("-track"),
      hovered: runtime.hovered,
      scaleOf: runtime.scaleOf,
      targets: rows.flatMap((r) => r.kind === "track" ? [
        {
          index: r.ringIndex,
          innerRadius: r.innerRadius * fit,
          outerRadius: r.outerRadius * fit,
          startAngle: r.startAngle,
          endAngle: r.endAngle
        }
      ] : [])
    }),
    focusRing: !1,
    guides: !1,
    marks: [
      polar2({ id: "ring", inset: 8, marks, radiusRatio: 1, scales: { angle: null, radius: null } })
    ],
    scales: { x: null, y: null },
    theme: { palette: defaultRingColors },
    tooltip: !1
  };
  return defineChart2(spec, { focus: spec.focus });
}

// effect-ui/chart-core/ring/host.ts
var ringRenderer = createSvgChartRenderer2();

class RingHost {
  #host;
  #layer = createRingLayer(!0);
  #clock;
  #start;
  #claim = { current: null };
  #containerRef;
  #id;
  #props;
  #focused = null;
  constructor(element, props, id, data, focused, observe, clock, observeSize, containerRef) {
    this.#containerRef = containerRef, this.#props = props, this.#clock = clock, this.#start = { current: clock() }, this.#id = id, this.#focused = focused, this.#host = mountPolar(element, data, focused, observe, clock, this.#frame(), observeSize);
  }
  #frame() {
    let props = this.#props, frame = {
      family: "ring",
      scrubbing: props.geometryScrubbing ?? !1,
      indexOf: (r) => r.ringIndex,
      definition: (data, size, reducedMotion) => {
        this.#layer.hover(this.#focused);
        let scene = buildRingDefinition({ ...props, data }, size, {
          layer: this.#layer,
          reducedMotion,
          clock: this.#clock,
          renderStart: this.#start,
          claim: this.#claim,
          hovered: () => this.#focused,
          scaleOf: (index) => this.#layer.scale(index)
        });
        this.#layer.start();
        let definition = {
          renderer: ringRenderer,
          definition: scene,
          ariaLabel: props.ariaLabel ?? "Ring chart",
          idPrefix: this.#id
        };
        return props.ariaDescription === void 0 ? definition : { ...definition, ariaDescription: props.ariaDescription };
      },
      geometry: (root) => {
        if (root instanceof HTMLDivElement)
          this.#containerRef.current = root;
      },
      hover: (_root, _previous, next) => {
        this.#layer.hover(next);
      },
      centers: (data, size, index) => props.children.flatMap((child) => {
        if (child.kind !== "center")
          return [];
        let datum = index === null ? void 0 : data[index], g = ringGeometry({ ...props, data }, size);
        return [
          {
            options: child.props,
            radius: g.baseInnerRadius,
            value: datum?.value ?? g.totalValue,
            label: datum?.label ?? child.props.defaultLabel ?? "Total",
            custom: datum !== void 0 && child.props.children !== void 0
          }
        ];
      }),
      cleanup: () => {
        this.#containerRef.current = null, this.#layer.destroy();
      }
    };
    if (props.size !== void 0)
      frame = { ...frame, size: props.size };
    if (props.className !== void 0)
      frame = { ...frame, className: props.className };
    if (props.style !== void 0)
      frame = { ...frame, style: props.style };
    if (props.onHoverChange !== void 0)
      frame = { ...frame, onHoverChange: props.onHoverChange };
    return frame;
  }
  configure(props) {
    if (props === this.#props)
      return;
    this.#props = props, this.#host.configure(this.#frame());
  }
  update(data, focused) {
    this.#focused = focused, this.#host.update(data, focused);
  }
  destroy() {
    this.#host.destroy();
  }
}

// effect-ui/charts/pie-ring-engine-entry.ts
import { createChartRuntime } from "@tanstack/charts/runtime";
function pieProps(props) {
  let children = [
    ...(props.slices ?? []).map((props) => ({ kind: "slice", props })),
    ...(props.centers ?? []).map((props) => ({ kind: "center", props })),
    ...(props.resources ?? []).map((resource) => ({
      kind: "resource",
      render: (prefix) => {
        let gradient = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
        gradient.id = `${prefix}-${resource.id}`;
        for (let name of ["x1", "x2", "y1", "y2"]) {
          let value = resource[name];
          if (value !== void 0)
            gradient.setAttribute(name, value);
        }
        for (let value of resource.stops) {
          let stop = document.createElementNS(gradient.namespaceURI, "stop");
          if (stop.setAttribute("offset", value.offset), stop.setAttribute("stop-color", value.color), value.opacity !== void 0)
            stop.setAttribute("stop-opacity", String(value.opacity));
          gradient.append(stop);
        }
        return gradient;
      }
    }))
  ];
  return { ...props, children };
}
function ringProps(props) {
  let children = [
    ...(props.rings ?? []).map((props) => ({ kind: "ring", props })),
    ...(props.centers ?? []).map((props) => ({ kind: "center", props }))
  ];
  return { ...props, children };
}
function mountPie(element, initial, observe) {
  let props = initial, focused = props.hoveredIndex ?? null, host, focus = (index) => {
    if (props.hoveredIndex === void 0)
      focused = index, host?.update(props.data, focused);
    observe(index);
  };
  return host = new PieHost(element, pieProps(props), `${props.id}-live`, props.data, focused, focus, () => performance.now(), () => {}, { current: null }), {
    update(next) {
      if (next.id !== initial.id)
        throw TypeError("Pie chart id must remain stable");
      if (props = next, props.hoveredIndex !== void 0)
        focused = props.hoveredIndex;
      host?.configure(pieProps(props)), host?.update(props.data, focused);
    },
    destroy() {
      host?.destroy(), host = void 0;
    }
  };
}
function mountRing(element, initial, observe) {
  let props = initial, focused = props.hoveredIndex ?? null, host, focus = (index) => {
    if (props.hoveredIndex === void 0)
      focused = index, host?.update(props.data, focused);
    observe(index);
  };
  return host = new RingHost(element, ringProps(props), `${props.id}-live`, props.data, focused, focus, () => performance.now(), () => {}, { current: null }), {
    update(next) {
      if (next.id !== initial.id)
        throw TypeError("Ring chart id must remain stable");
      if (props = next, props.hoveredIndex !== void 0)
        focused = props.hoveredIndex;
      host?.configure(ringProps(props)), host?.update(props.data, focused);
    },
    destroy() {
      host?.destroy(), host = void 0;
    }
  };
}
function pieScene(props) {
  let runtime = createChartRuntime();
  try {
    return runtime.render(buildPieDefinition(pieProps(props), props.size || 640, props.id), {
      width: props.size || 640,
      height: props.size || 640
    });
  } finally {
    runtime.destroy();
  }
}
function ringScene(props) {
  let runtime = createChartRuntime(), definition = buildRingDefinition(ringProps(props), props.size || 640, {
    clock: () => 0,
    renderStart: { current: null },
    claim: { current: null },
    hovered: () => props.hoveredIndex ?? null,
    scaleOf: () => 1
  });
  try {
    return runtime.render(definition, { width: props.size || 640, height: props.size || 640 });
  } finally {
    runtime.destroy();
  }
}
function ringCenterRadius(props) {
  return ringGeometry(ringProps(props), props.size || 640).baseInnerRadius;
}
export {
  mountPie,
  mountRing,
  pieScene,
  ringCenterRadius,
  ringScene
};
