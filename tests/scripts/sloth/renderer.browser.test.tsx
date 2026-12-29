import { afterEach, expect, it, vi } from 'vitest'
import { createRenderer } from '../../../src/scripts/sloth/renderer.ts'
import { TRIP } from '../../../src/scripts/sloth/rigs.ts'

afterEach(() => {
  vi.restoreAllMocks()
})

/** The width of the unpacked painting: nothing once it is closed. */
const width = async (made: { mock: { results: { value: unknown }[] } }) => {
  const painting = await made.mock.results[0]?.value
  return painting instanceof ImageBitmap ? painting.width : undefined
}

it('gives the memory of the unpacked painting back once the graphics card has it', async () => {
  const unpacked = vi.spyOn(window, 'createImageBitmap')
  const ended = new AbortController()
  expect(await createRenderer(document.createElement('canvas'), TRIP, ended.signal)).toBeDefined()
  expect(await width(unpacked)).toBe(0)
  ended.abort()
})

it('gives it back too when it comes too late', async () => {
  const ended = new AbortController()
  const unpack = window.createImageBitmap.bind(window)
  const unpacked = vi
    .spyOn(window, 'createImageBitmap')
    .mockImplementation((from: ImageBitmapSource) => {
      ended.abort()
      return unpack(from)
    })
  expect(await createRenderer(document.createElement('canvas'), TRIP, ended.signal)).toBeUndefined()
  expect(await width(unpacked)).toBe(0)
})
