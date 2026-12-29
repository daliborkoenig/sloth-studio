import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { afterEach, vi } from 'vitest'
import { page } from 'vitest/browser'
import { Hero } from '../../src/components/Hero.tsx'
import frame from '../../src/index.html?raw'
import { withHome } from '../../src/scripts/render.tsx'
import '../../src/styles/home.css'

const between = (start: string, end: string) => frame.split(start)[1]?.split(end)[0] ?? ''

// the script in the head of the page, which the scenes use
const head = document.createElement('script')
head.textContent = between('<script>', '</script>')
// fades take real time, which the stopped clock does not have
const still = document.createElement('style')
still.textContent = '* { transition: none !important }'
document.head.append(head, still)

let end = () => {}
afterEach(async () => {
  end()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  await page.viewport(1366, 768)
})

export const stage = (id = 'hero') => {
  const found = document.getElementById(id)
  if (!found) {
    throw new Error(`There is no #${id}`)
  }
  return found
}

/** Lets the page live on, sixty pictures a second. */
export const live = (milliseconds: number) => {
  vi.advanceTimersByTime(milliseconds)
}

/** Brings a scene into view and waits for its sloth, who must be drawn (`ready`) or a still picture (`flat`). */
export const scene = async (id: string, state: 'ready' | 'flat' = 'ready') => {
  stage(id).scrollIntoView({ block: 'center', behavior: 'instant' })
  // every look moves the clock on a little
  const there = await vi.waitUntil(
    () => ['ready', 'flat'].find((name) => stage(id).classList.contains(name)),
    10_000,
  )
  if (there !== state) {
    throw new Error(`The sloth of #${id} is ${there}, not ${state}`)
  }
  return stage(id)
}

/**
 * Opens the finished home page as the browser gets it, on a clock that stands still: only `live` moves it on.
 * React starts everything twice here, as in development.
 */
export const open = (
  address = '?sky=day',
  { time = '2026-06-21T12:00', show = '' }: { time?: string; show?: string } = {},
) => {
  vi.useFakeTimers({ now: new Date(time) })
  history.replaceState(null, '', address)
  const root = document.documentElement
  root.dataset.sky = new URLSearchParams(address).get('sky') ?? 'day'
  root.className = `js ${root.dataset.sky === 'night' ? 'dusk' : 'dawn'}`
  document.body.innerHTML = withHome(between('<body>', '</body>'))
  // moves an app out of the template, as a person will on the day it is shown
  const later = document.querySelector('template')
  const app = later?.content.querySelector(`section:has(#${show || 'none'})`)
  if (app) {
    later?.before(app)
  }
  const react = hydrateRoot(
    stage('top'),
    <StrictMode>
      <Hero />
    </StrictMode>,
  )
  end = () => {
    react.unmount()
  }
}

/** Where an element shows a colour that is so. */
export const look = async (
  element: Element,
  isSo: (red: number, green: number, blue: number) => boolean,
) => {
  const picture = await page.screenshot({ element, save: false })
  const image = await createImageBitmap(
    await (await fetch(`data:image/png;base64,${picture}`)).blob(),
  )
  const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d')
  canvas?.drawImage(image, 0, 0)
  const data = canvas?.getImageData(0, 0, image.width, image.height).data ?? []
  const found: { x: number; y: number }[] = []
  for (let i = 0; i < data.length; i += 4) {
    if (isSo(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0)) {
      found.push({ x: (i / 4) % image.width, y: Math.floor(i / 4 / image.width) })
    }
  }
  return found
}
