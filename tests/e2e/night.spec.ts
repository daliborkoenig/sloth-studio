import { expect, test } from '@playwright/test'
import { differ, night as toggle, open, scene } from './site.ts'

for (const id of ['hero', 'trip']) {
  test(`${id}: the night colours come with the switch and go with it`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page, '/?sky=night')
    const picture = async () =>
      (await scene(page, id)).screenshot({
        animations: 'disabled',
        // the pointer is on the switch, and the stars turn from one picture to the next
        style: 'header, #top [style*="box-shadow"] { visibility: hidden }',
      })
    await page.waitForLoadState('networkidle')
    const night = await picture()
    // a filter over a moving picture makes a slow computer stutter: the colours are in the drawing. The tree stands still
    for (const layer of await page.locator(`#${id} > :not(.tree)`).all()) {
      await expect(layer).toHaveCSS('filter', 'none')
    }

    await page.goto('/?sky=day&scene=bay')
    await page.waitForLoadState('networkidle')
    const day = await picture()
    expect(await differ(page, day, night)).toBeGreaterThan(5000)

    // switched before the scene further down has started
    await page.goto('/?sky=day&scene=bay')
    await toggle(page).click()
    await expect.poll(async () => differ(page, night, await picture())).toBe(0)
    await toggle(page).click()
    await expect.poll(async () => differ(page, day, await picture())).toBe(0)
  })
}
