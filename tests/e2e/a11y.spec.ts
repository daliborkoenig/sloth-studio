import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { differ, EVENING, night, NOON, open, scene } from './site.ts'

test('every page meets WCAG 2.2 AA as far as axe can tell, by day and by night', async ({
  page,
}) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    // the start page goes by the clock, the others by the system
    await page.clock.setFixedTime(colorScheme === 'dark' ? EVENING : NOON)
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    for (const address of ['/', '/wandersloth/privacy/', '/nothing-here']) {
      await page.goto(address)
      if (address === '/') {
        await expect(page.locator('#hero')).toHaveClass(/\bready\b/)
      }
      const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
      const { violations } = await new AxeBuilder({ page }).withTags(wcag).analyze()
      const found = violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])
      expect(found, `${address}, ${colorScheme}`).toEqual([])
    }
  }
})

test('the keyboard reaches everything, in order and visibly, and works it', async ({ page }) => {
  await open(page)
  await scene(page, 'hero')
  const focused = page.locator(':focus')
  for (const name of [
    'Skip to the apps',
    'Sloth Studio',
    'Night',
    "See what I'm working on",
    'Pause animation',
    "Wandersloth's privacy policy",
    'privacy@slothstudio.app',
    'How this page works',
  ]) {
    await page.keyboard.press('Tab')
    await expect(focused).toHaveAccessibleName(name)
    await expect(focused).toBeInViewport({ ratio: 1 })
    await expect(focused).not.toHaveCSS('outline-style', 'none')
    await expect(focused).not.toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)')
  }
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Enter')
  await expect(focused).toHaveAccessibleName('Play animation')
  // back over the main button to the switch
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Space')
  await expect(focused).toBeChecked()
})

test('the first link leads past the menu to the apps', async ({ page }) => {
  await open(page)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeInViewport()
  await page.keyboard.press('Tab')
  await expect(page.locator(':focus')).toHaveAccessibleName("Wandersloth's privacy policy")
})

test('when less motion is asked for nothing moves and there is nothing to pause', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, '/?sky=night')
  await scene(page, 'hero')
  await page.waitForLoadState('networkidle')
  await expect(page.getByRole('button')).toHaveText(['How this page works'])
  // what fades in at the start has arrived
  const moving = () => page.evaluate(() => document.getAnimations().length)
  await expect.poll(moving).toBe(0)
  const before = await page.screenshot()
  await page.mouse.move(100, 200)
  await page.clock.runFor(3000)
  expect(await differ(page, before, await page.screenshot())).toBe(0)
  expect(await moving()).toBe(0)
})

test('the pause button stays when less motion is asked for while the page moves', async ({
  page,
}) => {
  await open(page)
  await scene(page, 'hero')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await night(page).click()
  await expect(night(page)).toBeChecked()
  await expect(page.getByRole('button', { name: 'Pause animation' })).toBeVisible()
})
