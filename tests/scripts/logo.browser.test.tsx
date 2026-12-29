/* eslint-disable @typescript-eslint/unbound-method -- the browser's own methods are kept and called on their objects */
import { expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { live, open, scene } from './open.tsx'

const name = () => page.getByRole('link', { name: /sloth studio/i }).element()

it('the eyes in the name follow the pointer once a phone is turned, and rest when it is turned back', async () => {
  await page.viewport(390, 844)
  open()
  await scene('hero')
  await vi.waitUntil(() => name().querySelector('svg'), 5000)
  // too small for pupils
  expect(name().querySelectorAll('circle')).toHaveLength(0)
  await page.viewport(844, 390)
  await vi.waitUntil(() => name().querySelector('circle'))
  const look = (clientX: number) => {
    window.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY: 200 }))
    live(1000)
    return [...name().querySelectorAll('circle')].map((c) => c.getBoundingClientRect().x)
  }
  const [left, right] = [look(5), look(840)]
  expect(right.some((x, i) => x > (left[i] ?? x) + 0.5)).toBe(true)
  await page.viewport(390, 844)
  await expect.poll(() => name().querySelectorAll('circle')).toHaveLength(0)
})

it('the name stays as plain words where letters cannot be measured, and he lives', async () => {
  const { getContext } = HTMLCanvasElement.prototype
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
    kind: string,
    how?: unknown,
  ) {
    return kind === '2d' ? null : getContext.call(this, kind, how)
  })
  const told = vi.spyOn(window, 'reportError').mockReturnValue()
  open()
  await scene('hero')
  await vi.waitUntil(() => told.mock.calls.length > 0)
  expect(name().textContent).toBe('sloth studio')
})
