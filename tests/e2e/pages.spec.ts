import { readFileSync } from 'node:fs'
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
  await page.getByRole('link', { name: "See what's coming" }).click()
  await expect(page.getByRole('heading', { name: 'Wandersloth' })).toBeInViewport()
})

test('the build leaves every word of the policy as it is', async ({ request }) => {
  const text = (html: string) => /<main.*<\/main>/s.exec(html)?.[0]
  const written = text(readFileSync('src/wandersloth/privacy/index.html', 'utf8'))
  expect(written).toContain('Wandersloth Privacy Policy')
  expect(text(await (await request.get('/wandersloth/privacy/')).text())).toBe(written)
})
