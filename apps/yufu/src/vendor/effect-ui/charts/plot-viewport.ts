interface PlotViewport {
  readonly width?: number
  readonly height?: number
  readonly responsive?: boolean
  readonly aspectRatio?: number
}

const responsive = (props: PlotViewport) => props.responsive === true && props.width === undefined
const ratio = (props: PlotViewport) => (props.height === undefined ? props.aspectRatio : undefined)

export function plotServerSize(props: PlotViewport, defaultHeight: number) {
  const width = props.width ?? 640
  const aspect = ratio(props)
  const height = props.height ?? (aspect === undefined ? defaultHeight : width / aspect)
  return { width, height }
}

export function plotHostSize(props: PlotViewport, defaultHeight: number) {
  const aspect = ratio(props)
  return {
    ...(responsive(props) ? {} : { width: props.width ?? 640 }),
    ...(aspect === undefined ? { height: props.height ?? defaultHeight } : { aspectRatio: aspect }),
  }
}

export function plotStyle(props: PlotViewport, defaultHeight: number) {
  const aspect = ratio(props)
  return {
    width: responsive(props) ? '100%' : `${props.width ?? 640}px`,
    height: aspect === undefined ? `${props.height ?? defaultHeight}px` : '',
    aspectRatio: aspect === undefined ? '' : String(aspect),
    maxWidth: '100%',
  }
}

export const squarePatternId = (id: string, index: number) =>
  `square-pattern-${Array.from(id, (character) => character.codePointAt(0)?.toString(16)).join('-')}-${index}`
