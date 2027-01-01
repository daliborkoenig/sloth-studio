import { describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { live, open, scene } from '../open.tsx'

const label = page.getByText(/\d\d:\d\d/)
const night = page.getByRole('switch', { name: 'Night' })
const morning = { time: '2026-06-21T09:00' }

describe('a sky that runs fast', () => {
  it('stands still in a pause, and goes on after it', async () => {
    open('?sky=day&speed=600', morning)
    await scene('hero')
    const before = label.element().textContent
    live(1000)
    await userEvent.click(page.getByRole('button', { name: 'Pause animation' }))
    const paused = label.element().textContent
    expect(paused).not.toBe(before)
    live(6000) // longer than from one look at the sky to the next
    expect(label.element().textContent).toBe(paused)
    await userEvent.click(page.getByRole('button', { name: 'Play animation' }))
    live(1000)
    expect(label.element().textContent).not.toBe(paused)
  })

  it('stands still where nothing moves', async () => {
    open('?sky=day&speed=600&pose=bent', morning)
    await scene('hero')
    live(6000)
    await expect.element(label).toHaveTextContent('21 Jun, 09:00, 600 times faster')
  })

  it('goes on while the first scene is out of sight: the apps follow day and night too', async () => {
    await page.viewport(1366, 600)
    open('?sky=day&speed=600', { time: '2026-06-21T17:30Z' })
    await scene('hero')
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })
    live(7000)
    await expect.element(night).toBeChecked()
  })

  it('jumps half a day ahead with the switch', async () => {
    open('?sky=day&speed=600', morning)
    await scene('hero')
    await userEvent.click(night)
    await expect.element(night).toBeChecked()
    await expect.poll(() => label.element().textContent).toMatch(/21 Jun, 2[12]:/)
    await userEvent.click(night)
    await expect.element(night).not.toBeChecked()
    await expect.poll(() => label.element().textContent).toMatch(/22 Jun, (09|10):/)
  })
})
