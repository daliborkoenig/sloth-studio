import person from '../../assets/toon/person.webp'
import portrait from '../../assets/toon/portrait.webp'
import { find } from '../find.ts'
import { markup } from '../markup.ts'
import { clamp } from '../numbers.ts'
import { group } from '../sloth/face.ts'

/** The places on a face the camera finds, in the pixels of the screen. */
const DOTS = [
  [46, 88],
  [88, 86],
  [122, 86],
  [164, 88],
  [70, 113],
  [139, 113],
  [104, 130],
  [70, 160],
  [138, 160],
  [104, 180],
  [30, 122],
  [178, 122],
  [48, 182],
  [160, 182],
  [104, 205],
] as const

const SCREEN = `<g transform="matrix(.9958 -.025 -.0559 .997 753 99)"><clipPath id="screen-edge"><rect width="480" height="340"/></clipPath><clipPath id="screen-wipe"><rect class="screen-cut" width="0" height="340"/></clipPath><g clip-path="url(#screen-edge)"><rect width="480" height="340" fill="#F3EFE2"/><image href="${person}" x="-66" y="-2" width="616" height="350"/><g clip-path="url(#screen-wipe)"><rect width="480" height="340" fill="#E4EFD9"/><image href="${portrait}" x="-66" y="-2" width="616" height="350"/></g><rect class="screen-line" y="0" width="5" height="340" fill="#2FA56F"/><g class="screen-track" fill="none" stroke="#2FA56F" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M0 34V0H34M176 0H210V34M210 206V240H176M34 240H0V206"/><g fill="#2FA56F" stroke="none">${DOTS.map(([x, y]) => markup`<circle cx="${x}" cy="${y}" r="4.6"/>`).join('')}</g></g><rect x="14" y="296" width="150" height="32" rx="16" fill="#0F2F27"/><text x="89" y="318" text-anchor="middle" fill="#F5F9F0" font-size="18" font-weight="600" font-family="Schibsted Grotesk, sans-serif"></text></g></g>`

/** From 0 to 1, slowly at both ends. */
const smooth = (share: number) => {
  const k = clamp(share, 0, 1)
  return k * k * (3 - 2 * k)
}

/** What is on his computer: every nine seconds a person is found, turns into a sloth, and back again. */
export const createComputerScreen = () => {
  const element = group('sloth-screen', SCREEN)
  const cut = find(element, '.screen-cut', SVGRectElement)
  const line = find(element, '.screen-line', SVGRectElement)
  const track = find(element, '.screen-track', SVGGElement)
  const words = find(element, 'text', SVGTextElement)
  return {
    element,
    show: (seconds: number) => {
      const beat = seconds % 9
      const share = beat < 6.6 ? smooth((beat - 2.6) / 1.5) : 1 - smooth((beat - 7.2) / 1.1)
      const [x, y] = [135 + Math.sin(seconds * 1.3) * 3, 42 + Math.cos(seconds * 1.7) * 3]
      const looking = beat < 0.7 ? 'Looking' : 'Face found'
      cut.setAttribute('width', String(480 * share))
      line.setAttribute('x', String(480 * share - 2.5))
      line.setAttribute('opacity', share > 0.02 && share < 0.98 ? '1' : '0')
      track.setAttribute('transform', markup`translate(${x} ${y})`)
      track.setAttribute('opacity', String(smooth((beat - 0.5) / 0.5)))
      words.textContent = share > 0.5 ? 'Sloth found' : looking
    },
  }
}
