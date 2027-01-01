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
      await page.goto(
        `/?scene=bay&sky=${sky}&pose=${pose}&at=2026-06-21T${sky === 'day' ? '12' : '22'}:00`,
      )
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

// Only the sky, at moments when sun and moon stand in its open part. The forest and he have tests of their own.
const ONLY_SKY = `
  :is(header, h1, p, #top a, #top button, #hero, #fly) { visibility: hidden !important }
  #top > :is(:first-child, :nth-child(2)) { visibility: hidden !important }`

for (const [what, sky, time] of [
  ['the low sun', 'day', '2026-04-21T06:36Z'],
  ['the moon', 'night', '2026-08-03T22:30Z'],
] as const) {
  test(`where they were: ${what}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page, `/?sky=${sky}`, time)
    await scene(page, 'hero')
    await page.addStyleTag({ content: ONLY_SKY })
    await expect(page.locator('#top')).toHaveScreenshot(`sky-${sky}.png`, {
      maxDiffPixels: 50,
      threshold: 0.03,
    })
  })
}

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
    // a filter over a moving picture makes a slow computer stutter: the colours are in the drawing
    for (const layer of await page.locator(`#${id} > *`).all()) {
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
