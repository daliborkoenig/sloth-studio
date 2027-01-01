import { expect, type Page } from '@playwright/test'

export const NOON = '2026-06-21T12:00Z'
export const EVENING = '2026-06-21T22:00Z'

/**
 * Opens a page whose clock stands still. Only `page.clock.runFor` moves it on, sixty pictures a second,
 * so that no test depends on how fast a machine is.
 * Every visit gets another scene: a test gets the bay, unless its address asks for one.
 */
export const open = async (page: Page, address = '/?sky=day', time = NOON) => {
  await page.clock.install({ time: Date.parse(time) - 1000 })
  await page.clock.pauseAt(time)
  const { pathname, searchParams } = new URL(address, 'http://localhost')
  if (pathname === '/' && !searchParams.has('scene')) {
    searchParams.set('scene', 'bay')
  }
  await page.goto(`${pathname}?${searchParams.toString()}`)
}

/** Lets the page live on, step by step, until something is so. */
export const until = (page: Page, isSo: () => Promise<void>, step = 50) =>
  expect(async () => {
    await page.clock.runFor(step)
    await isSo()
  }).toPass({ intervals: [20], timeout: 15_000 })

/** Brings a scene into view and waits until its sloth is there: drawn (`ready`) or as a still picture (`flat`). */
export const scene = async (page: Page, id: string, state: 'ready' | 'flat' = 'ready') => {
  const stage = page.locator(`#${id}`)
  await stage.evaluate((e) => {
    e.scrollIntoView({ block: 'center', behavior: 'instant' })
  })
  await until(page, () => expect(stage).toHaveClass(new RegExp(`\\b${state}\\b`), { timeout: 1 }))
  return stage
}

/** Without a graphics card his body rests, and test machines have none: here he bends all the same. */
export const withCard = (page: Page) =>
  page.addInitScript(() => {
    const { prototype: gl } = WebGLRenderingContext
    // eslint-disable-next-line @typescript-eslint/unbound-method -- it is called on its own object below
    gl.getParameter = new Proxy(gl.getParameter, {
      apply: (ask, card, [key]: [number]): unknown =>
        key === 0x9246 ? 'Ordinary graphics card' : Reflect.apply(ask, card, [key]),
    })
  })

/** The switch between day and night. */
export const night = (page: Page) => page.getByRole('switch', { name: 'Night' })

/** The names of the files asked for, from now on, without the hash the build adds. */
export const fetched = (page: Page) => {
  const names: string[] = []
  page.on('request', (request) => {
    names.push(
      new URL(request.url()).pathname.replace(/^.*\//, '').replace(/-[\w-]{8}(?=\.\w+$)/, ''),
    )
  })
  return names
}

/** Where the pointer turns into a hand in the first scene, and that is on him; `undefined` when it does so nowhere. */
export const him = (page: Page) =>
  page.evaluate(() => {
    const hero = document.getElementById('hero')
    const stage = hero?.getBoundingClientRect() ?? new DOMRect()
    const xs: number[] = []
    const ys: number[] = []
    for (let y = Math.max(0, stage.top); y < Math.min(innerHeight, stage.bottom); y += 4) {
      for (let x = Math.max(0, stage.left); x < Math.min(innerWidth, stage.right); x += 4) {
        const top = document.elementFromPoint(x, y)
        if (top && hero?.contains(top) && getComputedStyle(top).cursor === 'pointer') {
          xs.push(x)
          ys.push(y)
        }
      }
    }
    if (xs.length === 0) {
      return undefined
    }
    const [left, right] = [Math.min(...xs), Math.max(...xs)]
    const [top, bottom] = [Math.min(...ys), Math.max(...ys)]
    return { left, right, top, bottom, middle: (left + right) / 2 }
  })

type Colour = readonly [number, number, number]

/** The colours of a picture, row by row. */
export const read = async (page: Page, picture: Buffer) => {
  const data = await page.evaluate(async (picture) => {
    const bytes = Uint8Array.from(atob(picture), (c) => c.charCodeAt(0))
    const image = await createImageBitmap(new Blob([bytes]))
    const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d')
    canvas?.drawImage(image, 0, 0)
    const data = canvas?.getImageData(0, 0, image.width, image.height).data
    return new Uint8Array(data ?? [])
  }, picture.toString('base64'))
  return Array.from({ length: data.length / 4 }, (_, i): Colour => [
    data[i * 4] ?? 0,
    data[i * 4 + 1] ?? 0,
    data[i * 4 + 2] ?? 0,
  ])
}

const apart = (a: Colour, b: Colour) =>
  Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])

/**
 * How many dots differ between two pictures. The browser draws a soft gradient a step or two differently
 * from one time to the next; that does not count.
 */
export const differ = async (page: Page, one: Buffer, other: Buffer) => {
  const [a, b] = [await read(page, one), await read(page, other)]
  expect(a).toHaveLength(b.length)
  return a.filter((colour, i) => apart(colour, b[i] ?? colour) > 24).length
}
