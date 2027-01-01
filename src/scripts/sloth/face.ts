import { find } from '../find.ts'
import { markup } from '../markup.ts'
import { placeOf, type View } from './bend.ts'
import { tinted, type Matrix } from './colours.ts'
import { mouthPaths } from './mouth.ts'
import type { Box, Point, Pose, Rig } from './types.ts'
import { write } from '../write.ts'

const SVG = 'http://www.w3.org/2000/svg'
const [DARK, LINE, SHINE] = ['#1D0D07', '#2B130B', '#FFFDF8']

const EYE = `<g class="sloth-ball"><circle r="37" fill="${DARK}"/><circle r="32" fill="#6E3C1D"/><path d="M-28 8A29 29 0 0 0 28 8A33 33 0 0 1 -28 8Z" fill="#A9652F"/><g class="sloth-pupil"><circle r="23" fill="${DARK}"/><circle cx="-9" cy="-10" r="10.5" fill="${SHINE}"/><circle cx="9" cy="10" r="4.5" fill="${SHINE}" opacity=".9"/></g></g><path class="sloth-lid" fill="none" stroke="#F3DCC0" stroke-width="7" stroke-linecap="round"/>`

const mouthMarkup = (id: string) =>
  `<clipPath id="${id}"><path class="sloth-inside"/></clipPath><path class="sloth-inside" fill="#4A1512"/><g clip-path="url(#${id})"><ellipse class="sloth-tongue" rx="44" ry="30" fill="#E58A7B"/></g><path d="M0 -26V0" fill="none" stroke="${LINE}" stroke-width="9.5" stroke-linecap="round"/><path class="sloth-bow" fill="none" stroke="${LINE}" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/>`

const LETTERS =
  '<text class="sloth-letter">z</text><text class="sloth-letter" x="14">z</text><text class="sloth-letter" x="28">z</text>'

/** A part of a drawing, under a name that only the style sheet of the sloth uses. */
export const group = (name: string, inside: string) => {
  const made = document.createElementNS(SVG, 'g')
  made.setAttribute('class', name)
  made.innerHTML = inside
  return made
}

const pointsOf = (outline: string) =>
  outline.split(',').map((pair): Point => {
    const [x = 0, y = 0] = pair.split(' ').map(Number)
    return [x, y]
  })

let count = 0

/** His live face, drawn over the painting. `screen`: a picture that lies flat on the painting, under his outline. */
export const createFace = (rig: Rig, screen?: SVGGElement) => {
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('class', 'sloth-face')
  const eyes = rig.eyes.map((eye) => {
    const all = group('sloth-eye', EYE)
    return {
      eye,
      all,
      ball: find(all, '.sloth-ball', SVGGElement),
      pupil: find(all, '.sloth-pupil', SVGGElement),
      lid: find(all, '.sloth-lid', SVGPathElement),
    }
  })
  const mouth = group('sloth-mouth', mouthMarkup(`sloth-mouth-${String(count++)}`))
  const insides = mouth.querySelectorAll('.sloth-inside')
  const bow = find(mouth, '.sloth-bow', SVGPathElement)
  const tongue = find(mouth, '.sloth-tongue', SVGEllipseElement)
  const letters = rig.letters && group('sloth-letters', LETTERS)
  // on top of all that is drawn and never seen: the browser decides with it whether the pointer is on him
  const outline = document.createElementNS(SVG, 'polygon')
  outline.setAttribute('class', 'sloth-outline')
  outline.setAttribute('fill', 'none')
  const points = pointsOf(rig.outline)
  svg.append(...eyes.map(({ all }) => all), mouth)
  // every painted part with its colour by day; the picture on the screen has the CSS filter by night
  const paints = ['fill', 'stroke'].flatMap((name) =>
    [...svg.querySelectorAll(`[${name}^="#"]`)].map((element) => ({
      element,
      name,
      day: element.getAttribute(name) ?? '',
    })),
  )
  svg.append(...[letters, screen].filter((part) => part !== undefined), outline)

  const draw = (pose: Pose, view: View) => {
    const { box, scale } = view
    const put = (element: Element, at: Point, size: number, turn = 0) => {
      const to = placeOf(view, at)
      write(
        element,
        'transform',
        markup`translate(${to.x} ${to.y}) rotate(${to.turn + turn}) scale(${size * scale})`,
      )
    }
    const shut = pose.open < 0.34
    const [corners, middle] = [pose.happy > 0.5 ? 9 : -3, -20 + 38 * (1 - pose.happy)]
    for (const { eye, all, ball, pupil, lid } of eyes) {
      put(all, eye.at, eye.radius / 36, eye.turn)
      write(
        ball,
        'transform',
        markup`translate(${pose.eyeX * 15} ${pose.eyeY * 11}) scale(1 ${pose.open})`,
      )
      write(pupil, 'transform', markup`translate(${pose.eyeX * 9} ${pose.eyeY * 8})`)
      ball.style.display = shut ? 'none' : ''
      lid.style.display = shut ? '' : 'none'
      write(lid, 'd', markup`M-27 ${corners}Q0 ${middle} 27 ${corners}`)
    }
    put(mouth, rig.mouth.at, rig.mouth.scale, rig.mouth.turn)
    const paths = mouthPaths(pose.mouth)
    write(bow, 'd', paths.bow)
    insides.forEach((inside) => {
      write(inside, 'd', paths.open)
    })
    write(tongue, 'cy', String(36 + pose.mouth.open * 48))
    if (letters) {
      const to = placeOf(view, rig.letters)
      write(letters, 'transform', markup`translate(${to.x} ${to.y}) scale(${scale * 1.2})`)
    }
    if (screen) {
      write(screen, 'transform', markup`translate(${box.x} ${box.y}) scale(${scale})`)
    }
    write(
      outline,
      'points',
      points
        .map((point) => {
          const to = placeOf(view, point)
          return markup`${to.x} ${to.y}`
        })
        .join(),
    )
  }

  return {
    svg,
    outline,
    draw,
    /** The part of the stage the drawing covers. */
    cover: ({ x, y, width, height }: Box) => {
      svg.setAttribute('viewBox', markup`${x} ${y} ${width} ${height}`)
    },
    paint: (colours: Matrix) => {
      for (const { element, name, day } of paints) {
        element.setAttribute(name, tinted(day, colours))
      }
    },
    /** Letters rise from his head while he sleeps. */
    dream: (asleep: boolean) => {
      letters?.classList.toggle('sloth-dreams', asleep)
    },
  }
}
