import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { WanderslothApp } from '../../stories/components/AppSection.stories.tsx'

type Stories = Record<string, { run: () => Promise<void> }>

const files = Object.entries(
  import.meta.glob<Stories>('../../stories/**/*.stories.tsx', { eager: true }),
).flatMap(([file, stories]) =>
  Object.entries(stories)
    .filter(([name]) => name !== 'default')
    .map(([name, story]) => ({ name: `${file.replace(/.*\/|\.stories.*/g, '')}: ${name}`, story })),
)

describe('the stories', () => {
  it.each(files)('$name is drawn without a complaint', async ({ story }) => {
    const heard = vi.spyOn(console, 'error')
    await story.run()
    expect(
      document.body.innerText.trim() || document.querySelector('img, canvas, button'),
    ).toBeTruthy()
    expect(heard).not.toHaveBeenCalled()
  })

  it('an app on its own moves, and its button pauses it', async () => {
    await WanderslothApp.run()
    const face = await vi.waitUntil(() => document.querySelector('.ready svg'), 10_000)
    const now = () => face.innerHTML
    const first = now()
    await expect.poll(now).not.toBe(first)
    await page.getByRole('button', { name: 'Pause animation' }).click()
    await expect.element(page.getByRole('button', { name: 'Play animation' })).toBeVisible()
    const still = now()
    await new Promise((done) => setTimeout(done, 300))
    expect(now()).toBe(still)
  })
})
