/* @license Derived from Bklit UI 76299da. MIT. See NOTICE. */
import {
  GLOW_BLUR,
  GLOW_OPACITY,
  GLOW_WIDTH_SCALE,
  type EffectPreset,
} from './particle-line-presets'
import { PARTICLE_STRIDE, RIBBON_STRIDE, type Bezier } from './particle-line-geometry'
import {
  RIBBON_VS,
  STROKE_FS,
  BLOOM_FS,
  QUAD_VS,
  BLUR_FS,
  COMPOSITE_FS,
  PARTICLE_VS,
  PARTICLE_FS,
  FLARE_VS,
  FLARE_FS,
} from './particle-line-shaders'

const HOT_ON_DARK: [number, number, number] = [1, 0.97, 0.88]

interface Program {
  program: WebGLProgram
  uniform: (name: string) => WebGLUniformLocation | null
  attrib: (name: string) => number
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) {
    return null
  }
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function link(gl: WebGLRenderingContext, vsSource: string, fsSource: string): Program | null {
  const vs = compile(gl, gl.VERTEX_SHADER, vsSource)
  const fs = compile(gl, gl.FRAGMENT_SHADER, fsSource)
  const program = gl.createProgram()
  if (!(vs && fs && program)) {
    if (vs) gl.deleteShader(vs)
    if (fs) gl.deleteShader(fs)
    if (program) gl.deleteProgram(program)
    return null
  }
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  const uniforms = new Map<string, WebGLUniformLocation | null>()
  return {
    program,
    uniform: (name) => {
      if (!uniforms.has(name)) {
        uniforms.set(name, gl.getUniformLocation(program, name))
      }
      return uniforms.get(name) ?? null
    },
    attrib: (name) => gl.getAttribLocation(program, name),
  }
}

/** Bind an interleaved float layout; returns the enabled locations to disable after drawing. */
function bindAttribs(
  gl: WebGLRenderingContext,
  program: Program,
  layout: [name: string, size: number][],
): number[] {
  const stride = layout.reduce((sum, [, size]) => sum + size, 0) * 4
  const enabled: number[] = []
  let offset = 0
  for (const [name, size] of layout) {
    const loc = program.attrib(name)
    if (loc >= 0) {
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset)
      enabled.push(loc)
    }
    offset += size * 4
  }
  return enabled
}

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace('#', '')
  if (h.length === 3) {
    h = [...h].map((c) => c + c).join('')
  }
  const rgb = [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16))
  if (rgb.some(Number.isNaN)) {
    return [1, 1, 1]
  }
  return [(rgb[0] ?? 255) / 255, (rgb[1] ?? 255) / 255, (rgb[2] ?? 255) / 255]
}

export interface RenderSettings {
  delay: number
  duration: number
  spread: number
  trail: number
  strokeWidth: number
  halfWidth: number
  /** Half-width of the narrow stroke / glow-source ribbon. */
  narrowHalfWidth: number
  effect: EffectPreset
  ease: Bezier
}

export interface HoverFrame {
  /** 0 = not hovering, 1 = fully hovered (springs in and out). */
  amount: number
  /** Segment left / right in canvas px. */
  start: number
  end: number
  /** Soft-end width in px. */
  fade: number
  dim: number
}

export interface Frame {
  hover: HoverFrame
  /** Plot left edge and width in canvas px (gradient + hover space). */
  xStart: number
  xSpan: number
  time: number
  front: number
  total: number
  heat: number
  head: [number, number]
  flareAlpha: number
}

interface Renderer {
  setSize: (width: number, height: number, dpr: number) => void
  setGeometry: (
    narrowRibbon: Float32Array,
    wideRibbon: Float32Array,
    particles: Float32Array,
  ) => void
  setColors: (colors: readonly string[], darkSurface: boolean) => void
  draw: (frame: Frame) => void
  dispose: () => void
}

interface Target {
  texture: WebGLTexture
  framebuffer: WebGLFramebuffer
}

function createTarget(gl: WebGLRenderingContext): Target | null {
  const texture = gl.createTexture()
  const framebuffer = gl.createFramebuffer()
  if (!(texture && framebuffer)) {
    if (texture) gl.deleteTexture(texture)
    if (framebuffer) gl.deleteFramebuffer(framebuffer)
    return null
  }
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return { texture, framebuffer }
}

const RIBBON_LAYOUT: [string, number][] = [
  ['a_pos', 2],
  ['a_s', 1],
  ['a_side', 1],
  ['a_cx', 1],
]

export function createParticleRenderer(
  canvas: HTMLCanvasElement,
  settings: RenderSettings,
): Renderer | null {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  })
  if (!gl) {
    return null
  }
  // MAX blending makes overlapping ribbon triangles (inside of tight bends)
  // idempotent. Universally supported; fall back to "over" just in case.
  const minmax = gl.getExtension('EXT_blend_minmax')
  const stroke = link(gl, RIBBON_VS, STROKE_FS)
  const bloom = link(gl, RIBBON_VS, BLOOM_FS)
  const blur = link(gl, QUAD_VS, BLUR_FS)
  const composite = link(gl, QUAD_VS, COMPOSITE_FS)
  const particles = link(gl, PARTICLE_VS, PARTICLE_FS)
  const flare = link(gl, FLARE_VS, FLARE_FS)
  const narrowBuffer = gl.createBuffer()
  const wideBuffer = gl.createBuffer()
  const quadBuffer = gl.createBuffer()
  const particleBuffer = gl.createBuffer()
  const flareBuffer = gl.createBuffer()
  const coreTarget = createTarget(gl)
  const glowTarget = createTarget(gl)
  const scratchTarget = createTarget(gl)
  if (
    !(
      stroke &&
      bloom &&
      blur &&
      composite &&
      particles &&
      flare &&
      narrowBuffer &&
      wideBuffer &&
      quadBuffer &&
      particleBuffer &&
      flareBuffer &&
      coreTarget &&
      glowTarget &&
      scratchTarget
    )
  ) {
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return null
  }
  const targets = [coreTarget, glowTarget, scratchTarget]

  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

  const headData = new Float32Array(2)
  let narrowCount = 0
  let wideCount = 0
  let particleCount = 0
  let cssWidth = 1
  let cssHeight = 1
  let dpr = 1
  let palette: [number, number, number][] = []
  let hot = HOT_ON_DARK

  const usePalette = (program: Program) => {
    gl.uniform3f(program.uniform('u_hot'), hot[0], hot[1], hot[2])
    palette.forEach(([r, g, b], i) => {
      gl.uniform3f(program.uniform(`u_c${i}`), r, g, b)
    })
  }
  const disable = (locations: number[]) => {
    for (const loc of locations) {
      gl.disableVertexAttribArray(loc)
    }
  }
  const bindTarget = (target: Target | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }
  const drawQuad = (program: Program) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer)
    const enabled = bindAttribs(gl, program, [['a_pos', 2]])
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    disable(enabled)
  }
  const bindTexture = (program: Program, name: string, unit: number, target: Target) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, target.texture)
    gl.uniform1i(program.uniform(name), unit)
  }

  /** Stroke pass into `target` (MAX blend). */
  const drawStroke = (
    target: Target,
    frame: Frame,
    s: RenderSettings,
    radius: number,
    heatMix: number,
  ) => {
    bindTarget(target)
    gl.enable(gl.BLEND)
    if (minmax) {
      gl.blendEquation(minmax.MAX_EXT)
      gl.blendFunc(gl.ONE, gl.ONE)
    } else {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    }
    gl.useProgram(stroke.program)
    gl.bindBuffer(gl.ARRAY_BUFFER, narrowBuffer)
    const enabled = bindAttribs(gl, stroke, RIBBON_LAYOUT)
    const u = stroke.uniform
    gl.uniform2f(u('u_res'), cssWidth, cssHeight)
    gl.uniform1f(u('u_front'), frame.front)
    gl.uniform1f(u('u_total'), frame.total)
    gl.uniform1f(u('u_trail'), s.trail)
    gl.uniform1f(u('u_heat'), frame.heat * s.effect.heatGain)
    gl.uniform1f(u('u_heatMix'), heatMix)
    gl.uniform1f(u('u_radius'), radius)
    gl.uniform1f(u('u_halfW'), s.narrowHalfWidth)
    gl.uniform1f(u('u_dpr'), dpr)
    gl.uniform1f(u('u_xStart'), frame.xStart)
    gl.uniform1f(u('u_xSpan'), Math.max(frame.xSpan, 1))
    usePalette(stroke)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, narrowCount)
    disable(enabled)
    gl.blendEquation(gl.FUNC_ADD)
  }

  const drawBlur = (from: Target, to: Target, dx: number, dy: number) => {
    bindTarget(to)
    gl.disable(gl.BLEND)
    gl.useProgram(blur.program)
    bindTexture(blur, 'u_tex', 0, from)
    gl.uniform2f(blur.uniform('u_step'), dx / canvas.width, dy / canvas.height)
    gl.uniform1f(blur.uniform('u_sigma'), Math.min(GLOW_BLUR * dpr, 16))
    drawQuad(blur)
  }

  const drawComposite = (frame: Frame) => {
    bindTarget(null)
    gl.disable(gl.BLEND)
    gl.useProgram(composite.program)
    bindTexture(composite, 'u_core', 0, coreTarget)
    bindTexture(composite, 'u_glow', 1, glowTarget)
    const u = composite.uniform
    gl.uniform2f(u('u_res'), cssWidth, cssHeight)
    gl.uniform1f(u('u_glowOpacity'), GLOW_OPACITY)
    gl.uniform1f(u('u_hover'), frame.hover.amount)
    gl.uniform2f(u('u_seg'), frame.hover.start, frame.hover.end)
    gl.uniform1f(u('u_segFade'), frame.hover.fade)
    gl.uniform1f(u('u_dim'), frame.hover.dim)
    drawQuad(composite)
  }

  const drawBloom = (frame: Frame, s: RenderSettings) => {
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.useProgram(bloom.program)
    gl.bindBuffer(gl.ARRAY_BUFFER, wideBuffer)
    const enabled = bindAttribs(gl, bloom, RIBBON_LAYOUT)
    const u = bloom.uniform
    gl.uniform2f(u('u_res'), cssWidth, cssHeight)
    gl.uniform1f(u('u_front'), frame.front)
    gl.uniform1f(u('u_total'), frame.total)
    gl.uniform1f(u('u_trail'), s.trail)
    gl.uniform1f(u('u_heat'), frame.heat * s.effect.heatGain)
    gl.uniform1f(u('u_halfW'), s.halfWidth)
    usePalette(bloom)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, wideCount)
    disable(enabled)
  }

  const drawParticles = (frame: Frame, s: RenderSettings) => {
    const fx = s.effect
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.useProgram(particles.program)
    gl.bindBuffer(gl.ARRAY_BUFFER, particleBuffer)
    const enabled = bindAttribs(gl, particles, [
      ['a_target', 2],
      ['a_s', 1],
      ['a_tan', 2],
      ['a_rand', 4],
      ['a_when', 1],
    ])
    const u = particles.uniform
    gl.uniform2f(u('u_res'), cssWidth, cssHeight)
    gl.uniform1f(u('u_time'), frame.time)
    gl.uniform1f(u('u_delay'), s.delay)
    gl.uniform1f(u('u_duration'), s.duration)
    gl.uniform1f(u('u_spread'), s.spread)
    gl.uniform1f(u('u_dpr'), dpr)
    gl.uniform1f(u('u_mode'), fx.mode)
    gl.uniform2f(u('u_life'), fx.life[0], fx.life[1])
    gl.uniform2f(u('u_speed'), fx.speed[0], fx.speed[1])
    gl.uniform2f(u('u_size'), fx.size[0], fx.size[1])
    gl.uniform1f(u('u_backward'), fx.backward)
    gl.uniform1f(u('u_gravity'), fx.gravity)
    gl.uniform1f(u('u_drag'), fx.drag)
    gl.uniform1f(u('u_twinkle'), fx.twinkle)
    gl.uniform1f(u('u_cooling'), fx.cooling)
    usePalette(particles)
    gl.drawArrays(gl.POINTS, 0, particleCount)
    disable(enabled)
  }

  const drawFlare = (frame: Frame, s: RenderSettings) => {
    headData[0] = frame.head[0]
    headData[1] = frame.head[1]
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.useProgram(flare.program)
    gl.bindBuffer(gl.ARRAY_BUFFER, flareBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, headData, gl.DYNAMIC_DRAW)
    const enabled = bindAttribs(gl, flare, [['a_pos', 2]])
    gl.uniform2f(flare.uniform('u_res'), cssWidth, cssHeight)
    gl.uniform1f(flare.uniform('u_size'), s.effect.flare)
    gl.uniform1f(flare.uniform('u_dpr'), dpr)
    gl.uniform1f(flare.uniform('u_alpha'), frame.flareAlpha)
    gl.uniform1f(flare.uniform('u_time'), frame.time)
    gl.uniform1f(flare.uniform('u_tint'), frame.total > 0 ? frame.front / frame.total : 0)
    usePalette(flare)
    gl.drawArrays(gl.POINTS, 0, 1)
    disable(enabled)
  }

  return {
    setSize: (width, height, ratio) => {
      cssWidth = width
      cssHeight = height
      dpr = ratio
      canvas.width = Math.max(1, Math.round(width * ratio))
      canvas.height = Math.max(1, Math.round(height * ratio))
      for (const target of targets) {
        gl.bindTexture(gl.TEXTURE_2D, target.texture)
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          canvas.width,
          canvas.height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          null,
        )
      }
    },
    setGeometry: (narrowData, wideData, particleData) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, narrowBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, narrowData, gl.STATIC_DRAW)
      narrowCount = narrowData.length / RIBBON_STRIDE
      gl.bindBuffer(gl.ARRAY_BUFFER, wideBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, wideData, gl.STATIC_DRAW)
      wideCount = wideData.length / RIBBON_STRIDE
      gl.bindBuffer(gl.ARRAY_BUFFER, particleBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, particleData, gl.STATIC_DRAW)
      particleCount = particleData.length / PARTICLE_STRIDE
    },
    setColors: (colors, darkSurface) => {
      palette = [0, 1, 2, 3].map((i) =>
        hexToRgb(colors[i % Math.max(colors.length, 1)] ?? '#ffffff'),
      )
      hot = darkSurface ? HOT_ON_DARK : (palette[0] ?? HOT_ON_DARK)
    },
    draw: (frame) => {
      const s = settings
      // Line: stroke + glow source offscreen, blur the glow, composite.
      drawStroke(coreTarget, frame, s, s.strokeWidth / 2, 1)
      drawStroke(glowTarget, frame, s, (s.strokeWidth * GLOW_WIDTH_SCALE) / 2, 0)
      drawBlur(glowTarget, scratchTarget, 1, 0)
      drawBlur(scratchTarget, glowTarget, 0, 1)
      drawComposite(frame)
      // Reveal extras on top, additive.
      if (frame.heat > 0) {
        drawBloom(frame, s)
      }
      if (frame.time < s.delay + s.duration + s.effect.life[1]) {
        drawParticles(frame, s)
      }
      if (s.effect.flare > 0 && frame.flareAlpha > 0) {
        drawFlare(frame, s)
      }
    },
    dispose: () => {
      for (const buffer of [narrowBuffer, wideBuffer, quadBuffer, particleBuffer, flareBuffer]) {
        gl.deleteBuffer(buffer)
      }
      for (const target of targets) {
        gl.deleteFramebuffer(target.framebuffer)
        gl.deleteTexture(target.texture)
      }
      for (const program of [stroke, bloom, blur, composite, particles, flare]) {
        gl.deleteProgram(program.program)
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
