// The sleepy eyes of Sloth Studio. Every measure is a share of the eye's height, H = 100.
// Colours: --eye-mask (ring and lid), --eye-white (the opening), --eye-pupil. On dark ground the mask gets a middle tone,
// so the eye keeps the same expression: light opening, dark pupil.
const FACE = '"Schibsted Grotesk"',
  WEIGHT = 600
let ruler // made on first use: the build loads this file too, where there is no document
export const LID = 0.3
const OPEN = 37,
  PUPIL = 13,
  REACH = 15
let made = 0
const opening = () => {
  const id = `open${made++}`
  return `<clipPath id="${id}"><circle r="${OPEN + 2.5}"/></clipPath><circle r="${OPEN - 0.5}" fill="var(--eye-white)"/><g clip-path="url(#${id})"><circle class="pu" r="${PUPIL}" fill="var(--eye-pupil)"/></g><g clip-path="url(#${id})"><g class="up"><rect x="-40" y="-120" width="80" height="120"/></g><g class="lo"><rect x="-40" y="0" width="80" height="80"/></g></g><path class="arc" d="M-25 -5Q0 21 25 -5" fill="none" stroke="var(--eye-white)" stroke-width="8" stroke-linecap="round" display="none"/><circle r="${OPEN}" fill="none" stroke="var(--eye-mask)" stroke-width="3"/>`
}
const DISC = 'M-50 0A50 50 0 1 1 50 0A50 50 0 1 1 -50 0Z'
const oneEye = (x, side, shape, small) =>
  `<g class="eye" data-side="${side}" fill="var(--eye-mask)" transform="translate(${x} 0) scale(${side} 1)"><path d="${shape}"/>${small ? `<path d="M-31.5 -5H31.5A32 32 0 0 1 -31.5 -5Z" fill="var(--eye-white)"/>` : opening()}</g>`
const TEXT = 'sloth studio',
  font = () => {
    ruler ??= document.createElement('canvas').getContext('2d')
    ruler.font = `${WEIGHT} 200px ${FACE}`
  },
  wide = (t) => ruler.measureText(t).width
const letter = (c, x) =>
  `<text x="${x.toFixed(1)}" font-family='${FACE}' font-weight="${WEIGHT}" font-size="200" fill="currentColor">${c}</text>`
export const nameWithEyes = (small = false) => {
  font()
  const o = ruler.measureText('o'),
    l = ruler.measureText('l').actualBoundingBoxAscent,
    r = (o.actualBoundingBoxAscent + o.actualBoundingBoxDescent) / 2,
    mid = (o.actualBoundingBoxDescent - o.actualBoundingBoxAscent) / 2,
    half = (o.actualBoundingBoxRight + o.actualBoundingBoxLeft) / 2,
    extra = Math.max(0, r - half)
  let push = 0
  const parts = [...TEXT]
    .map((c, i) => {
      const x = wide(TEXT.slice(0, i + 1)) - wide(c) + push
      if (c !== 'o') return c === ' ' ? '' : letter(c, x)
      push += 2 * extra
      return `<g transform="translate(${(x - o.actualBoundingBoxLeft + r).toFixed(1)} ${mid}) scale(${(r / 50).toFixed(3)})">${oneEye(0, 1, DISC, small)}</g>`
    })
    .join('')
  return `<svg class="eyes" viewBox="0 ${-l - 8} ${(wide(TEXT) + push).toFixed(0)} ${(l + 16).toFixed(0)}" role="img" aria-label="Sloth Studio">${parts}</svg>`
}
// x and y from -1 to 1, lid as a share of the opening, sleep from 0 to 1
export const pose = (eye, x, y, lid, sleep) => {
  const pu = eye.querySelector('.pu')
  if (!pu) return
  const rest = -OPEN + 2 * OPEN * LID,
    line = 7
  pu.setAttribute('cx', (+eye.dataset.side * x * REACH).toFixed(2))
  pu.setAttribute('cy', (rest + PUPIL * 0.92 + y * 6).toFixed(2))
  const shut = sleep > 0.82
  eye.querySelector('.arc').setAttribute('display', shut ? 'inline' : 'none')
  const edge = -OPEN + 2 * OPEN * lid
  eye
    .querySelector('.up')
    .setAttribute(
      'transform',
      `translate(0 ${(shut ? OPEN + 4 : edge + (line - edge) * sleep).toFixed(2)})`,
    )
  eye
    .querySelector('.lo')
    .setAttribute('transform', `translate(0 ${(OPEN + (line + 5.5 - OPEN) * sleep).toFixed(2)})`)
}
export const poseAll = (root, x = 0, y = 0, lid = LID, sleep = 0) =>
  root.querySelectorAll('.eye').forEach((e) => pose(e, x, y, lid, sleep))
export const eyesReady = () => document.fonts.load(`${WEIGHT} 40px ${FACE}`, 'sloth udi')
