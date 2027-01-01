import { expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { createClouds } from '../../../src/scripts/sky/clouds.ts'
import { live, open, scene, stage } from '../open.tsx'

/** Where the clouds are in their sky. */
const places = () =>
  [...document.querySelectorAll('.cloud')].map(
    (cloud) =>
      cloud.getBoundingClientRect().left - (cloud.parentElement?.getBoundingClientRect().left ?? 0),
  )

it('drift to the right, and stand still in a pause', async () => {
  open()
  await scene('hero')
  const before = places()
  expect(before.length).toBeGreaterThan(3)
  // in steps nobody can see
  let last = before
  for (let i = 0; i < 40; i++) {
    live(50)
    const now = places()
    expect(now.every((left, k) => left - (last[k] ?? 0) < 0.6)).toBe(true)
    last = now
  }
  const soon = places()
  expect(soon.every((left, i) => left > (before[i] ?? Infinity))).toBe(true)
  live(5000)
  const after = places()
  expect(after.every((left, i) => left > (soon[i] ?? Infinity))).toBe(true)
  await userEvent.click(page.getByRole('button', { name: 'Pause animation' }))
  const paused = places()
  live(5000)
  expect(places()).toEqual(paused)
})

it('stand still for a visitor whose system asks for less motion', async () => {
  const ask = window.matchMedia.bind(window)
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    ask(query === '(prefers-reduced-motion: reduce)' ? 'all' : query),
  )
  open()
  await scene('hero')
  const before = places()
  live(5000)
  expect(places()).toEqual(before)
  // spread over the sky, not all at its edge
  expect(new Set(before.map(Math.round)).size).toBe(before.length)
})

it('take light from him only when they belong to the weather, not while they still fade out', async () => {
  open()
  await scene('hero')
  const [cloud] = document.querySelectorAll<HTMLElement>('.cloud')
  if (!cloud) {
    throw new Error('There is no cloud')
  }
  const clouds = createClouds(stage('top'))
  cloud.style.opacity = '1'
  // the sun stands where the cloud is
  expect(clouds.cover(cloud, 0)).toBe(false)
  expect(clouds.cover(cloud, 1)).toBe(true)
})

it('have five different shapes, and others at another visit', async () => {
  const shapes = async (time: string) => {
    open('?sky=day', { time })
    await scene('hero')
    const clouds = [...document.querySelectorAll<HTMLElement>('.cloud')]
    await vi.waitUntil(() => clouds.every((cloud) => cloud.style.backgroundImage))
    return new Set(clouds.map((cloud) => cloud.style.backgroundImage))
  }
  const first = await shapes('2026-06-21T12:00:00')
  expect(first.size).toBe(5)
  // the light is the same, so only another shape makes another picture
  expect(await shapes('2026-06-21T12:01:00')).not.toEqual(first)
})

/** The mean colour of a cloud, as it is drawn. */
const colourOf = async (cloud: HTMLElement) => {
  const image = new Image()
  image.src = /url\("(.*)"\)/.exec(cloud.style.backgroundImage)?.[1] ?? ''
  await image.decode()
  const canvas = new OffscreenCanvas(1, 1).getContext('2d')
  canvas?.drawImage(image, image.width * 0.4, image.height * 0.6, 40, 20, 0, 0, 1, 1)
  const [red = 0, , blue = 0] = canvas?.getImageData(0, 0, 1, 1).data ?? []
  return { red, blue }
}

it.each([
  ['white at noon', '?sky=day', (red: number, blue: number) => red > 190 && blue > 190],
  ['dark and blue by night', '?sky=night', (red: number, blue: number) => red < 110 && blue > red],
])('have the colour of the light: %s', async (_, address, isSo) => {
  open(address)
  await scene('hero')
  for (const cloud of document.querySelectorAll<HTMLElement>('.cloud')) {
    await vi.waitUntil(() => cloud.style.backgroundImage)
    const { red, blue } = await colourOf(cloud)
    expect(isSo(red, blue), `${String(red)} ${String(blue)}`).toBe(true)
  }
})
