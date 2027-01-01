import { expect, test } from '@playwright/test'
import { him, night, open, scene } from './site.ts'

// a reader who has set the browser's text to twice its size
test.use({ launchOptions: { args: ['--blink-settings=defaultFontSize=32'] } })

test('with twice as large text the menu fits and he is clear of the words', async ({ page }) => {
  await open(page)
  for (const width of [320, 390, 1366]) {
    await page.setViewportSize({ width, height: 844 })
    await scene(page, 'hero')
    const show = (block: 'start' | 'end') =>
      page.locator('#top').evaluate((first, block) => {
        first.scrollIntoView({ block, behavior: 'instant' })
        return scrollY
      }, block)
    await show('start')
    // the link that only the keyboard reaches waits above the page, however many lines it needs
    await expect(page.getByRole('link', { name: 'Skip to the apps' })).not.toBeInViewport()
    await expect(night(page)).toBeInViewport({ ratio: 1 })
    const logo = await page.getByRole('link', { name: 'Sloth Studio' }).boundingBox()
    const end = (logo?.x ?? 0) + (logo?.width ?? 0)
    expect(end).toBeLessThan((await night(page).boundingBox())?.x ?? 0)
    const words = await page.locator('.say > *').evaluateAll((all) =>
      all.map((e) => {
        const range = document.createRange()
        range.selectNodeContents(e)
        const { right, bottom } = range.getBoundingClientRect()
        return { right, bottom }
      }),
    )
    // on a wide window he is beside them, on a narrow one below
    if (width > 900) {
      expect((await him(page))?.left).toBeGreaterThan(Math.max(...words.map((b) => b.right)))
    } else {
      const scrolled = await show('end')
      const top = (await him(page))?.top ?? -scrolled
      expect(top + scrolled).toBeGreaterThanOrEqual(Math.max(...words.map((b) => b.bottom)))
    }
  }
})
