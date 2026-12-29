import { spyOn, waitFor } from 'storybook/test'
import preview from '../../.storybook/preview.tsx'
import { Hero } from '../../src/components/Hero.tsx'
import { find } from '../../src/scripts/find.ts'

const meta = preview.meta({
  title: 'First scene',
  render: () => (
    <section className="hero" id="top">
      <Hero />
    </section>
  ),
})

export const Moving = meta.story()

export const Paused = meta.story({
  play: async ({ canvas, canvasElement }) => {
    // not before he is there: until then the butterfly has no place yet
    await waitFor(() => find(canvasElement, '.stage.ready', HTMLElement), { timeout: 10_000 })
    // where the system asks for less motion there is no button, and nothing to pause
    canvas.queryByRole('button', { name: 'Pause animation' })?.click()
  },
})

const matches = window.matchMedia.bind(window)

/** For a visitor whose system asks for less motion. */
export const LessMotion = meta.story({
  beforeEach: () => {
    spyOn(window, 'matchMedia').mockImplementation((query) =>
      matches(query === '(prefers-reduced-motion: reduce)' ? 'all' : query),
    )
  },
})
