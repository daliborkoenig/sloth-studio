import { expect, test } from '@playwright/test'
import { fetched, night, open, scene } from './site.ts'

test('every address answers with its own page', async ({ page }) => {
  for (const [address, status, title] of [
    ['/', 200, 'Sloth Studio'],
    ['/wandersloth/privacy/', 200, 'Wandersloth Privacy Policy'],
    ['/nothing-here', 404, 'Nothing here – Sloth Studio'],
  ] as const) {
    expect((await page.goto(address))?.status()).toBe(status)
    await expect(page).toHaveTitle(title)
  }
})

test('the home page shows only the app that is ready, and says nothing in the console', async ({
  page,
}) => {
  const files = fetched(page)
  const heard: string[] = []
  page.on('pageerror', (error) => heard.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') {
      heard.push(message.text())
    }
  })
  await open(page)
  for (const id of ['hero', 'trip']) {
    await scene(page, id)
  }
  await night(page).click()
  await page.clock.runFor(1000)
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Wandersloth' })).toBeVisible()
  expect(files.filter((name) => /chat|desk|person|portrait/.test(name))).toEqual([])
  expect(heard).toEqual([])
  await page.getByRole('link', { name: "See what I'm working on" }).click()
  await expect(page.getByRole('heading', { name: 'Wandersloth' })).toBeInViewport()
})

test('no page is wider than a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  for (const address of ['/', '/wandersloth/privacy/', '/nothing-here']) {
    await page.goto(address)
    // the page cuts off what is too wide, so nobody could scroll to it
    const cut = await page
      .locator('h1, h2, h3, p, a, li, table, blockquote, button')
      .evaluateAll((all) =>
        all.filter((e) => e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.outerHTML),
      )
    expect(cut, address).toEqual([])
  }
})
