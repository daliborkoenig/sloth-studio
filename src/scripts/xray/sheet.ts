// Everything X-ray adds to the page. It is only appended, never put between what React has written.
import { find } from '../find.ts'
import { foldOut, nameInLines, notes, overMap, plate, slider, underName } from './notes.ts'

const SVG = 'http://www.w3.org/2000/svg'

const drawing = (name: string, inside = '') => {
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('class', `draw xray ${name}`)
  svg.setAttribute('aria-hidden', 'true')
  svg.innerHTML = inside
  return svg
}

const element = (tag: string, name: string, inside = '') => {
  const made = document.createElement(tag)
  made.className = `xray ${name}`
  made.innerHTML = inside
  return made
}

/** `trip`: the stage of the sloth further down. All of it goes again with `signal`. */
export const createSheet = (
  hero: HTMLElement,
  trip: Element | undefined,
  stars: number,
  signal: AbortSignal,
) => {
  const forest = document.createElement('canvas')
  forest.className = 'xray forest-lines'
  const tree = document.createElement('canvas')
  tree.className = 'xray tree-lines'
  const air = drawing('air')
  const wires = drawing(
    'wires',
    '<path class="net"/><g class="pulls"></g><path class="sight gold"/><path class="ray gold"/>',
  )
  const ink = drawing('ink-over', '<g class="measures"></g><g class="signs"></g>')
  const day = element('div', 'day', slider)
  hero.append(forest, air, tree, wires, ink, day)

  const around = element('div', 'notes', notes(stars))
  const fold = element('section', 'fold', foldOut)
  hero.after(around, fold)

  const more: Element[] = []
  const pullsBelow = drawing('wires', '<g class="pulls"></g>')
  if (trip) {
    trip.append(pullsBelow)
    const text = trip.closest('.app')?.querySelector('.mark')
    const image = element('span', 'name-lines', nameInLines)
    const under = element('p', 'scribble', underName)
    text?.append(image)
    text?.after(under)
    const over = element('p', 'scribble over-map', overMap)
    trip.closest('.app')?.prepend(over)
    more.push(pullsBelow, image, under, over)
  }
  const title = element('div', 'plate', plate)
  document.querySelector('footer')?.prepend(title)

  const all = [forest, tree, air, wires, ink, day, around, fold, title, ...more]
  signal.addEventListener('abort', () => {
    for (const added of all) {
      added.remove()
    }
  })
  return {
    forest,
    tree,
    air,
    wires,
    ink,
    notes: around,
    pullsBelow: find(pullsBelow, '.pulls', SVGGElement),
    net: find(wires, '.net', SVGPathElement),
    pulls: find(wires, '.pulls', SVGGElement),
    ray: find(wires, '.ray', SVGPathElement),
    sight: find(wires, '.sight', SVGPathElement),
    measures: find(ink, '.measures', SVGGElement),
    signs: find(ink, '.signs', SVGGElement),
    cloth: find(around, '.cloth', SVGPathElement),
    wave: find(around, '.wave', SVGPathElement),
    bob: find(around, '.bob', SVGCircleElement),
    waited: find(around, '.bar em', HTMLElement),
    moon: find(around, '.as-seen', SVGSVGElement),
    dome: find(fold, '.dome', SVGSVGElement),
    above: find(fold, '.above', SVGSVGElement),
    hour: find(day, 'input', HTMLInputElement),
    clock: find(day, 'output', HTMLOutputElement),
    /** Writes a text wherever a place has this class. */
    write: (name: string, text: string) => {
      for (const place of [around, fold, title].flatMap((e) => [
        ...e.getElementsByClassName(name),
      ])) {
        place.textContent = text
      }
    },
  }
}

export type Sheet = ReturnType<typeof createSheet>
