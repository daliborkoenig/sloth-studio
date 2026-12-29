import { expect, test } from '@playwright/test'
import { differ, night as toggle, open, scene, withCard } from './site.ts'

// Letters are drawn a little differently on every system, and the forest is tested with the loading.
const ONLY_HIM = `
  body * { visibility: hidden !important }
  :is(#hero, #trip), :is(#hero, #trip) * { visibility: visible !important }`

for (const id of ['hero', 'trip']) {
  test(`${id} looks as he did, bent and laughing, by day and by night`, async ({ page }) => {
    await withCard(page)
    await open(page, '/')
    for (const [pose, sky] of [
      ['bent', 'day'],
      ['left', 'day'],
      ['bent', 'night'],
      ['laugh', 'night'],
    ] as const) {
      await page.goto(`/?sky=${sky}&pose=${pose}&at=2026-06-21T${sky === 'day' ? '12' : '22'}:00`)
      const stage = await scene(page, id)
      await page.addStyleTag({ content: ONLY_HIM })
      // how many dots may differ (the shine in his eyes is 130), and how much one must differ to count
      await expect.soft(stage).toHaveScreenshot(`${id}-${pose}-${sky}.png`, {
        maxDiffPixels: 50,
        threshold: 0.03,
      })
    }
  })
}

// If he were not bent, the pictures above would all show the same and prove nothing.
test('he is really bent for the pictures', async ({ page }) => {
  await withCard(page)
  await open(page, '/?sky=day&pose=bent')
  const bent = await (await scene(page, 'hero')).screenshot({ animations: 'disabled' })
  await page.goto('/?sky=day&pose=left')
  const left = await (await scene(page, 'hero')).screenshot({ animations: 'disabled' })
  expect(await differ(page, bent, left)).toBeGreaterThan(5000)
})

for (const id of ['hero', 'trip']) {
  test(`${id}: the night colours come with the switch and go with it`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page, '/?sky=night')
    const picture = async () =>
      (await scene(page, id)).screenshot({
        animations: 'disabled',
        style: 'header { visibility: hidden }', // the pointer is on the switch
      })
    await page.waitForLoadState('networkidle')
    const night = await picture()
    // a filter over a moving picture makes a slow computer stutter: the colours are in the drawing
    for (const layer of await page.locator(`#${id} > *`).all()) {
      await expect(layer).toHaveCSS('filter', 'none')
    }

    await page.goto('/?sky=day')
    await page.waitForLoadState('networkidle')
    const day = await picture()
    expect(await differ(page, day, night)).toBeGreaterThan(5000)

    // switched before the scene further down has started
    await page.goto('/?sky=day')
    await toggle(page).click()
    await expect.poll(async () => differ(page, night, await picture())).toBe(0)
    await toggle(page).click()
    await expect.poll(async () => differ(page, day, await picture())).toBe(0)
  })
}
