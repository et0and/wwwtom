import { Schema } from 'effect'
import NumberFlowLite, { define, formatToData } from 'number-flow/lite'
import {
  ChartStatFlowFormat,
  defaultChartStatFlowFormat,
  type ChartStatFlowProps,
} from './props.js'

export const STAT_HOST = 'fk-bklit-stat-value'
const sameFormat = Schema.toEquivalence(ChartStatFlowFormat)

export function mountStatNumber(element: HTMLElement, initial: ChartStatFlowProps) {
  if (element.localName !== STAT_HOST) {
    throw new TypeError('ChartStatFlow requires its value element')
  }

  if (customElements.get(NUMBER_TAG) === undefined) {
    define(NUMBER_TAG, class extends NumberFlowLite {})
  }

  const shadow = element.shadowRoot ?? element.attachShadow({ mode: 'open' })
  const number = element.ownerDocument.createElement(NUMBER_TAG)

  if (!(number instanceof NumberFlowLite)) {
    throw new TypeError('ChartStatFlow requires its native NumberFlow element')
  }

  number.setAttribute('aria-hidden', 'true')
  number.batched = false
  number.dataset.willChange = ''
  let previous = initial

  const update = (props: ChartStatFlowProps, force = false) => {
    if (
      !force &&
      Object.is(props.value, previous.value) &&
      props.prefix === previous.prefix &&
      props.suffix === previous.suffix &&
      sameFormat(
        props.formatOptions ?? defaultChartStatFlowFormat,
        previous.formatOptions ?? defaultChartStatFlowFormat,
      )
    ) {
      return
    }

    number.data = formatToData(
      props.value,
      new Intl.NumberFormat(undefined, props.formatOptions ?? defaultChartStatFlowFormat),
      props.prefix,
      props.suffix,
    )
    previous = props
  }

  try {
    update(initial, true)
    shadow.replaceChildren(number)

    update(initial, true)
  } catch (error) {
    number.animated = false
    number.remove()
    shadow.replaceChildren(element.ownerDocument.createElement('slot'))
    throw error
  }

  return {
    update,
    destroy: () => {
      number.animated = false
      number.remove()
      shadow.replaceChildren(element.ownerDocument.createElement('slot'))
    },
  }
}

const NUMBER_TAG = 'fk-bklit-stat-number'
