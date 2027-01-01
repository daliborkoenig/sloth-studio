import { gzipSync } from 'node:zlib'
import { expect, test, type Response } from '@playwright/test'
import { differ, EVENING, fetched, night, NOON, open, read, scene, until } from './site.ts'

for (const place of ['bay', 'waterfall', 'river']) {
  for (const [sky, time, here, notHere, most] of [
    ['day', NOON, 'day', 'night', 600],
    ['night', EVENING, 'night', 'day', 650],
  ] as const) {
    test(`${place}: by ${sky} the first visit fetches only what is seen, at most ${String(most)} KB`, async ({
      page,
      baseURL,
    }) => {
      const files = fetched(page)
      const asked: string[] = []
      page.on('request', (request) => asked.push(new URL(request.url()).origin))
      // each address once: the site lets a browser use a file again, this test's server makes it ask every time
      const answers = new Map<string, Response>()
      page.on('response', (response) => {
        if (!answers.has(response.url())) {
          answers.set(response.url(), response)
        }
      })
      await open(page, `/?sky=${sky}&scene=${place}`, time)
      await scene(page, 'hero')
      await page.waitForLoadState('networkidle')
      expect(files).toEqual(expect.arrayContaining(['hero.webp', `${place}-${here}.webp`]))
      expect(files).not.toContain(`${place}-${notHere}.webp`)
      // neither the evening nor another place
      const others = /evening|bay|waterfall|river/g
      expect(new Set(files.flatMap((name) => name.match(others) ?? []))).toEqual(new Set([place]))
      expect(files.filter((name) => /still|trip/.test(name))).toEqual([])
      expect(files.includes('star-places.js')).toBe(sky === 'night')
      expect(asked.filter((origin) => origin !== baseURL && origin !== 'null')).toEqual([])
      // text travels packed
      const sizes = await Promise.all(
        [...answers.values()].map(async (answer) => {
          const body = await answer.body()
          return /\.(?:webp|woff2)$/.test(answer.url()) ? body.length : gzipSync(body).length
        }),
      )
      expect(sizes.reduce((sum, size) => sum + size, 0) / 1024).toBeLessThan(most)
    })
  }
}

test('a low sun brings the evening, which is fetched then', async ({ page }) => {
  const files = fetched(page)
  await open(page, '/?sky=day', '2026-06-21T06:20Z')
  await scene(page, 'hero')
  await expect
    .poll(() => files)
    .toEqual(expect.arrayContaining(['bay-day.webp', 'bay-evening.webp']))
})

test('a page that opens while the sun sets asks only for the evening', async ({ page }) => {
  const files = fetched(page)
  await open(page, '/', '2026-06-21T18:05Z')
  await scene(page, 'hero')
  await page.waitForLoadState('networkidle')
  expect(files).toContain('bay-evening.webp')
  expect(files).not.toContain('bay-day.webp')
  expect(files).not.toContain('bay-night.webp')
})

test('one visit after the other shows every scene', async ({ page }) => {
  const seen = new Set<string | null>()
  await expect(async () => {
    await page.goto('/')
    seen.add(await page.locator('html').getAttribute('data-scene'))
    expect(seen).toEqual(new Set(['bay', 'waterfall', 'river']))
  }).toPass({ intervals: [0], timeout: 20_000 })
})

for (const [from, painting] of [
  ['day', 'bay-night.webp'],
  ['night', 'bay-day.webp'],
] as const) {
  test(`opened by ${from}: the forest stays until the other painting is there, also after a failure`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const files = fetched(page)
    let answer: 'fails' | 'arrives' = 'fails'
    await page.route(new RegExp(`/${painting.replace('.', '-.*')}`), (route) =>
      answer === 'fails' ? route.abort() : route.continue(),
    )
    await open(page, `/?sky=${from}`)
    await scene(page, 'hero')
    await page.waitForLoadState('networkidle')
    // the forest alone, without the tree in front of it
    const forest = (more = '') =>
      page.screenshot({
        clip: { x: 1000, y: 420, width: 300, height: 200 },
        style: `#top > *:not(:first-child, :nth-child(2)) { visibility: hidden } ${more}`,
      })
    const [before, empty] = [await forest(), await forest('#top > * { visibility: hidden }')]
    expect(await differ(page, before, empty)).toBeGreaterThan(30_000)

    await night(page).click()
    await expect.poll(() => files).toContain(painting)
    expect(await differ(page, before, await forest())).toBe(0)
    answer = 'arrives'
    await until(
      page,
      async () => {
        expect(await differ(page, before, await forest())).toBeGreaterThan(30_000)
      },
      1000,
    )
    const [after, ground] = [await forest(), await forest('#top > * { visibility: hidden }')]
    expect(await differ(page, after, ground)).toBeGreaterThan(30_000)
  })
}

test('stars that do not come leave the sky without them, and are asked for again', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const files = fetched(page)
  let answer: 'fails' | 'arrives' = 'fails'
  await page.route(/star-places/, (route) =>
    answer === 'fails' ? route.abort() : route.continue(),
  )
  await open(page, '/?sky=night', EVENING)
  await scene(page, 'hero')
  await expect.poll(() => files).toContain('star-places.js')
  // only the stars: how many bright dots there are in the open sky
  const stars = async () => {
    const picture = await page.screenshot({
      clip: { x: 0, y: 0, width: 900, height: 300 },
      style: `#top *, #top { visibility: hidden !important; background: none !important }
        #top, body { background: #000 !important }
        #top [style*="box-shadow"] { visibility: visible !important; opacity: 1 !important }`,
    })
    return (await read(page, picture)).filter(([red]) => red > 90).length
  }
  expect(await stars()).toBe(0)
  // the page itself is as alive as ever
  await expect(night(page)).toBeVisible()
  answer = 'arrives'
  await until(
    page,
    async () => {
      expect(await stars()).toBeGreaterThan(10)
    },
    1000,
  )
})

test('back to day the night painting fades out and is not taken away', async ({ page }) => {
  await open(page)
  await scene(page, 'hero')
  await night(page).click()
  // until the night has come all the way
  const nights = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('*')]
        .map((e) => getComputedStyle(e))
        .filter((style) => style.backgroundImage.includes('/bay-night-'))
        .map((style) => style.opacity),
    )
  await expect.poll(nights).toEqual(['1', '1'])
  const fading = await page.evaluate(() => {
    document.querySelector<HTMLElement>('[role=switch]')?.click()
    return document
      .getAnimations()
      .filter((a) => a instanceof CSSTransition && a.transitionProperty === 'opacity')
      .map(({ effect }) => effect instanceof KeyframeEffect && effect.target)
      .filter((e) => e && getComputedStyle(e).backgroundImage.includes('/bay-night-')).length
  })
  expect(fading).toBe(2) // behind the page, and in the scene further down
})
