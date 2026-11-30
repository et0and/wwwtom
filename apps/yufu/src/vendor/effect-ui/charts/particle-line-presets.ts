/* @license Derived from Bklit UI 76299da. MIT. See NOTICE. */
import type { ParticleLineEffect } from './particle-line-props'

export interface EffectPreset {
  /** 0 = converge onto the line, 1 = emit from the head. */
  mode: 0 | 1
  /** Particle life in s (assemble: linger after landing). */
  life: [number, number]
  /** Emit speed in px/s at `spread = 150`. */
  speed: [number, number]
  /** 0 = sprays in every direction, 1 = streams straight back along the line. */
  backward: number
  /** px/s², positive falls. */
  gravity: number
  drag: number
  size: [number, number]
  twinkle: number
  /** How fast a particle cools from white-hot (1/s). */
  cooling: number
  /** Head flare diameter in px; 0 hides it. */
  flare: number
  /** Brightness of the freshly-drawn trail on the line. */
  heatGain: number
}

export const PARTICLE_EFFECTS: Record<ParticleLineEffect, EffectPreset> = {
  assemble: {
    mode: 0,
    life: [0.1, 0.7],
    speed: [0, 0],
    backward: 0,
    gravity: 0,
    drag: 0,
    size: [1.2, 3.6],
    twinkle: 0.45,
    cooling: 0,
    flare: 0,
    heatGain: 1,
  },
  comet: {
    mode: 1,
    life: [0.8, 1.9],
    speed: [50, 190],
    backward: 0.93,
    gravity: -12,
    drag: 0.9,
    size: [1.6, 5.2],
    twinkle: 0.3,
    cooling: 2.4,
    flare: 38,
    heatGain: 2.1,
  },
  stardust: {
    mode: 1,
    life: [1, 2.4],
    speed: [8, 45],
    backward: 0.25,
    gravity: -30,
    drag: 0.9,
    size: [1, 3.4],
    twinkle: 1,
    cooling: 1.3,
    flare: 22,
    heatGain: 1.3,
  },
}

/** Resting glow: a stroke this many times the line width, blurred, at this opacity. */
export const GLOW_WIDTH_SCALE = 1.5
export const GLOW_BLUR = 3.5
export const GLOW_OPACITY = 0.6
/** Ribbon half-width must hold the blurred glow (stroke/2 + ~3σ). */
export const RIBBON_PAD = 12
