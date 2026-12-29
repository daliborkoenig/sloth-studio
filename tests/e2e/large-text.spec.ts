import { expect, test } from '@playwright/test'
import { him, night, open, scene } from './site.ts'

// a reader who has set the browser's text to twice its size
test.use({ launchOptions: { args: ['--blink-settings=defaultFontSize=32'] } })

test('with twice as large text the menu fits and he is under the words', async ({ page }) => {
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
    const contact = await page.getByRole('link', { name: 'Contact' }).evaluate((link) => {
      const letters = document.createRange()
      letters.selectNodeContents(link)
      return letters.getBoundingClientRect().right
    })
    expect(contact).toBeLessThan(((await night(page).boundingBox())?.x ?? 0) + 2)
    const words = await page.getByRole('link', { name: "See what's coming" }).boundingBox()
    const scrolled = await show('end')
    const top = (await him(page))?.top ?? -scrolled
    expect(top + scrolled).toBeGreaterThanOrEqual((words?.y ?? 0) + (words?.height ?? 0))
  }
})
