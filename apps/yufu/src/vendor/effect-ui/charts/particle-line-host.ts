/* @license Derived from Bklit UI 76299da. MIT. See NOTICE. */
import {
  DEFAULT_EASE,
  buildParticles,
  buildRibbon,
  easeAt,
  lengthAtXFraction,
  pointAt,
  sampleLine,
  timeAtProgress,
  type LineSamples,
} from './particle-line-geometry'
import { GLOW_WIDTH_SCALE, PARTICLE_EFFECTS, RIBBON_PAD } from './particle-line-presets'
import {
  particlePalette,
  type ParticleLineProps,
  type ParticleLineSeries,
} from './particle-line-props'
import { createParticleRenderer, type HoverFrame, type RenderSettings } from './particle-line-webgl'

import { clamp, createLineSvg, svgElement } from './particle-line-paint'

const HEAT_FADE = 0.9

const paletteId = (id: string, index: number) =>
  `particle-${Array.from(id, (part) => part.codePointAt(0)?.toString(16)).join('-')}-${index}`

function seriesGeometry(surface: HTMLElement, configuration: ParticleLineProps) {
  const groups = [...surface.querySelectorAll<SVGGElement>('g.ts-chart__line[data-ts-key]')]
  return configuration.particles.map((series) => {
    const prefix = `line:${series.dataKey}:string:`
    const paths = groups
      .filter((group) => group.dataset.tsKey?.startsWith(prefix))
      .flatMap((group) => [...group.querySelectorAll<SVGPathElement>('path[d]')])
    const transform = paths[0]?.parentElement?.getAttribute('transform') ?? ''
    return { paths, transform, d: paths.map((path) => path.getAttribute('d') ?? '').join(' ') }
  })
}

function settingsOf(series: ParticleLineSeries, configuration: ParticleLineProps): RenderSettings {
  const strokeWidth = Math.max(0, series.strokeWidth ?? 2.5)
  return {
    delay: Math.max(0, series.delay ?? 0) / 1000,
    duration: Math.max(0, series.duration ?? configuration.chart.animationDuration ?? 1100) / 1000,
    spread: Math.max(0, series.spread ?? 150),
    trail: Math.max(0, series.trail ?? 90),
    strokeWidth,
    halfWidth: (strokeWidth * GLOW_WIDTH_SCALE) / 2 + RIBBON_PAD,
    narrowHalfWidth: (strokeWidth * GLOW_WIDTH_SCALE) / 2 + 1.5,
    effect: PARTICLE_EFFECTS[series.effect ?? 'assemble'],
    ease: series.easing ?? DEFAULT_EASE,
  }
}

function renderFrame(
  renderer: NonNullable<ReturnType<typeof createParticleRenderer>>,
  samples: LineSamples,
  settings: RenderSettings,
  time: number,
  hover: HoverFrame,
) {
  const progress = easeAt(settings.ease, clamp((time - settings.delay) / settings.duration, 0, 1))
  const front = progress >= 1 ? samples.total : lengthAtXFraction(samples, progress)
  const cooldown = clamp(1 - (time - settings.delay - settings.duration) / HEAT_FADE, 0, 1)
  renderer.draw({
    time,
    total: samples.total,
    front: time > settings.delay ? front : -1e4,
    heat: cooldown,
    head: pointAt(samples, front),
    flareAlpha: clamp((time - settings.delay) / 0.15, 0, 1) * cooldown ** 2,
    hover,
    xStart: samples.xStart,
    xSpan: samples.xEnd - samples.xStart,
  })
}

function startReveal(
  layer: HTMLElement,
  path: SVGPathElement,
  series: ParticleLineSeries,
  settings: RenderSettings,
  width: number,
  height: number,
  xStart: number,
  xEnd: number,
  dark: boolean,
) {
  if (settings.duration <= 0) return null
  const document = layer.ownerDocument
  const canvas = document.createElement('canvas')
  canvas.dataset.particleCanvas = series.dataKey
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
  const matrix = path.getScreenCTM()
  const rect = layer.getBoundingClientRect()
  if (matrix !== null) {
    matrix.e -= rect.x
    matrix.f -= rect.y
  }
  const samples = sampleLine(path, xStart, xEnd - xStart, matrix)
  if (samples === null) return null
  const renderer = createParticleRenderer(canvas, settings)
  if (renderer === null) return null
  renderer.setSize(width, height, Math.min(document.defaultView?.devicePixelRatio ?? 1, 2))
  renderer.setColors(particlePalette(series), dark)
  renderer.setGeometry(
    buildRibbon(samples, settings.narrowHalfWidth),
    buildRibbon(samples, settings.halfWidth),
    buildParticles(
      samples,
      clamp(series.density ?? 7, 0.01, 14_000),
      settings.strokeWidth,
      (progress) => timeAtProgress(settings.ease, progress),
    ),
  )
  layer.append(canvas)
  return {
    draw: (time: number, hover: HoverFrame) =>
      renderFrame(renderer, samples, settings, time, hover),
    dispose() {
      renderer.dispose()
      canvas.remove()
    },
    get lost() {
      return canvas.getContext('webgl')?.isContextLost() === true
    },
  }
}

function chartHover(
  configuration: ParticleLineProps,
  series: ParticleLineSeries,
  index: number | null,
  width: number,
): HoverFrame {
  const data = configuration.chart.data
  const first = configuration.chart.xDomain?.[0] ?? data[0]?.date ?? 0
  const last = configuration.chart.xDomain?.[1] ?? data.at(-1)?.date ?? first
  const left = configuration.chart.margin?.left ?? 24
  const right = configuration.chart.margin?.right ?? 24
  const span = Math.max(width - left - right, 1)
  const x = (key: number) => left + clamp((key - first) / Math.max(1, last - first), 0, 1) * span
  const highlight = series.highlight || undefined
  const radius = highlight?.span ?? 3
  const start = x(index === null ? first : (data[Math.max(0, index - radius)]?.date ?? first))
  const end = x(
    index === null ? last : (data[Math.min(data.length - 1, index + radius)]?.date ?? last),
  )
  return {
    amount: series.highlight === false || index === null ? 0 : 1,
    start,
    end,
    fade: Math.max(0.5, ((end - start) * clamp(highlight?.fadeLength ?? 40, 0, 50)) / 100),
    dim: clamp(highlight?.dimOpacity ?? 0.25, 0, 1),
  }
}

type LineResource = ReturnType<typeof createLineSvg> & {
  readonly definition: ParticleLineSeries
  readonly settings: RenderSettings
  reveal: ReturnType<typeof startReveal>
  opacity: number
}

export function mountParticleLine(
  node: HTMLElement,
  initial: ParticleLineProps,
  firstIndex: number | null,
) {
  const layer = node.querySelector<HTMLElement>(':scope > [data-particle-layer]')
  const document = node.ownerDocument
  const win = document.defaultView
  if (win === null || layer === null) return { destroy() {}, update() {} }
  const media = win.matchMedia('(prefers-reduced-motion: reduce)')
  const chart = node.querySelector<HTMLElement>(':scope > [data-effect-chart]')
  let config = initial
  let configurationKey = JSON.stringify(initial)
  let index = firstIndex
  let frame = 0
  let destroyed = false
  let inViewport = false
  let startedAt: number | undefined
  let lastTick = 0
  let width = 0
  let height = 0
  let geometryKey = ''
  let lines: LineResource[] = []
  let previousOpacity = new Map<SVGPathElement, string>()
  const cancelReveal = (line: LineResource) => {
    line.reveal?.dispose()
    line.reveal = null
    line.setHidden(false)
  }
  const clear = () => {
    for (const line of lines) cancelReveal(line)
    lines = []
    for (const [path, opacity] of previousOpacity) path.style.opacity = opacity
    previousOpacity = new Map()
    layer.replaceChildren()
  }

  const draw = (now: number) => {
    frame = 0
    const elapsed = Math.max(0, now - (startedAt ?? now)) / 1000
    const dt = lastTick === 0 ? 16 : now - lastTick
    lastTick = now
    let pending = false
    let revealing = false
    for (const line of lines) {
      const goal = chartHover(config, line.definition, index, width)
      if (media.matches || Math.abs(goal.amount - line.opacity) < 0.005) line.opacity = goal.amount
      else line.opacity += (goal.amount - line.opacity) * Math.min(1, dt / 75)
      const hover = { ...goal, amount: line.opacity }
      line.paintHover(hover)
      pending ||= line.opacity !== goal.amount
      const stopAt =
        line.settings.delay + line.settings.duration + line.settings.effect.life[1] + HEAT_FADE
      if (line.reveal?.lost === true || elapsed >= stopAt || media.matches) cancelReveal(line)
      if (line.reveal !== null) {
        line.reveal.draw(elapsed, hover)
        revealing = true
      }
    }
    node.dataset.particlePhase = revealing ? 'revealing' : 'ready'
    if (pending || revealing) frame = win.requestAnimationFrame(draw)
  }
  const scheduleDraw = () => {
    if (frame === 0) frame = win.requestAnimationFrame(draw)
  }

  const paint = () => {
    if (media.matches) {
      win.cancelAnimationFrame(frame)
      draw(win.performance.now())
    } else scheduleDraw()
  }

  const playVisibleLines = (restart: boolean) => {
    if (!inViewport || media.matches || lines.length === 0) return
    if (!restart && startedAt !== undefined) return
    const now = win.performance.now()
    startedAt ??= now
    const elapsed = (now - startedAt) / 1000
    const xStart = config.chart.margin?.left ?? 24
    const xEnd = Math.max(xStart + 1, width - (config.chart.margin?.right ?? 24))
    const text = win.getComputedStyle(node).color
    const oklch = /^oklch\(([\d.]+)/u.exec(text)
    const [r = 255, g = 255, b = 255] = text.match(/[\d.]+/gu)?.map(Number) ?? []
    const dark =
      oklch === null ? 0.2126 * r + 0.7152 * g + 0.0722 * b > 127.5 : Number(oklch[1]) > 0.5
    for (const line of lines) {
      const { definition, settings, path } = line
      if (elapsed >= settings.delay + settings.duration + settings.effect.life[1] + HEAT_FADE)
        continue
      line.reveal = startReveal(
        layer,
        path,
        definition,
        settings,
        width,
        height,
        xStart,
        xEnd,
        dark,
      )
      line.setHidden(line.reveal !== null)
      line.reveal?.draw(elapsed, chartHover(config, definition, index, width))
    }
    paint()
  }

  const reconcile = () => {
    if (destroyed) return
    const surface = chart?.querySelector<HTMLElement>('[data-chart-surface]')
    const scene = surface?.querySelector<SVGSVGElement>('svg.ts-chart')
    if (!surface || !scene) return
    const geometry = seriesGeometry(surface, config)
    if (!geometry.some(({ d }) => d !== '')) {
      if (geometryKey !== '') {
        clear()
        geometryKey = ''
      }
      return
    }
    const rect = scene.getBoundingClientRect()
    if (rect.width < 1 || rect.height < 1) return
    const key = JSON.stringify([
      configurationKey,
      rect.width,
      rect.height,
      geometry.map(({ d, transform }) => [d, transform]),
    ])
    const sameNodes = geometry
      .flatMap(({ paths }) => paths)
      .every((path) => previousOpacity.has(path))
    if (geometryKey === key && sameNodes) return
    geometryKey = key
    width = rect.width
    height = rect.height
    clear()
    const svg = svgElement(document, 'svg', {
      'data-particle-svg': '',
      viewBox: scene.getAttribute('viewBox') ?? `0 0 ${width} ${height}`,
      width: '100%',
      height,
    })
    svg.style.display = 'block'
    layer.append(svg)
    const xStart = config.chart.margin?.left ?? 24
    const xEnd = Math.max(xStart + 1, width - (config.chart.margin?.right ?? 24))
    lines = geometry.flatMap((shape, i) => {
      const definition = config.particles[i]
      if (definition === undefined || shape.d === '') return []
      const settings = settingsOf(definition, config)
      const line = createLineSvg(
        svg,
        shape,
        settings,
        definition,
        paletteId(config.chart.id, i),
        xStart,
        xEnd,
      )
      for (const source of shape.paths) {
        previousOpacity.set(source, source.style.opacity)
        source.style.opacity = '0'
      }
      return [{ ...line, definition, settings, reveal: null, opacity: 0 }]
    })
    node.dataset.particlePhase = 'ready'
    playVisibleLines(true)
    paint()
  }

  const visibility = new IntersectionObserver((entries) => {
    if (destroyed) return
    inViewport = entries[0]?.isIntersecting === true
    if (inViewport) playVisibleLines(false)
    else {
      for (const line of lines) cancelReveal(line)
      paint()
    }
  })
  visibility.observe(node)

  const observer = new MutationObserver(reconcile)
  if (chart)
    observer.observe(chart, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['d', 'viewBox', 'transform'],
    })
  const resize = new ResizeObserver(reconcile)
  resize.observe(node)
  const motion = () => {
    if (media.matches) paint()
  }
  media.addEventListener('change', motion)
  reconcile()

  return {
    update(next: ParticleLineProps, focus: number | null) {
      const nextKey = JSON.stringify(next)
      if (config.replay !== next.replay) startedAt = undefined
      config = next
      index = focus
      if (nextKey !== configurationKey) {
        configurationKey = nextKey
        reconcile()
      }
      paint()
    },
    destroy() {
      destroyed = true
      visibility.disconnect()
      observer.disconnect()
      resize.disconnect()
      media.removeEventListener('change', motion)
      win.cancelAnimationFrame(frame)
      clear()
      delete node.dataset.particlePhase
    },
  }
}
