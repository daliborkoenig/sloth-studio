/* eslint-disable @typescript-eslint/unbound-method -- the browser's own methods are kept and called on their objects */
import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { TRIP } from '../../../src/scripts/sloth/rigs.ts'
import { startScene } from '../../../src/scripts/sloth/scene.ts'
import { live, look, open, scene, stage } from '../open.tsx'

const colours = async (id: string, [r, g, b]: readonly [number, number, number]) =>
  (await look(stage(id), (x, y, z) => Math.abs(x - r) + Math.abs(y - g) + Math.abs(z - b) < 12))
    .length

/** The dark inside of his mouth, and whether he shows it: he does when he laughs or yawns. */
const MOUTH = [74, 21, 18] as const
const laughs = (id = 'hero') =>
  [...stage(id).querySelectorAll('path')].some(
    (path) => getComputedStyle(path).fill === `rgb(${MOUTH.join(', ')})` && path.getAttribute('d'),
  )

/** Where the pointer turns into a hand on a scene, and that is on him, every eight dots. */
const hands = (id = 'hero') => {
  const box = stage(id).getBoundingClientRect()
  const found: { x: number; y: number }[] = []
  for (let y = 0; y < box.height; y += 8) {
    for (let x = 0; x < box.width; x += 8) {
      const top = document.elementFromPoint(box.x + x, box.y + y)
      if (top && stage(id).contains(top) && getComputedStyle(top).cursor === 'pointer') {
        found.push({ x, y })
      }
    }
  }
  return found
}
const around = (id = 'hero') => {
  const all = hands(id)
  const [xs, ys] = [all.map(({ x }) => x), all.map(({ y }) => y)]
  const [left, right] = [Math.min(...xs), Math.max(...xs)]
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)]
  return { left, right, top, bottom, x: (left + right) / 2, y: (top + bottom) / 2 }
}
const click = (id: string, position: { x: number; y: number }) =>
  userEvent.click(stage(id), { position, force: true })

/** Gives the graphics card a name; `refused`: the browser calls it too slow. Counts how often he is drawn. */
const card = (name: string, refused = false) => {
  const { getParameter } = WebGLRenderingContext.prototype
  vi.spyOn(WebGLRenderingContext.prototype, 'getParameter').mockImplementation(function (
    this: WebGLRenderingContext,
    key,
  ): unknown {
    return key === 0x9246 || key === 0x1f01 ? name : getParameter.call(this, key)
  })
  const { getContext } = HTMLCanvasElement.prototype
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
    kind: string,
    how?: WebGLContextAttributes,
  ) {
    return refused && how?.failIfMajorPerformanceCaveat
      ? null
      : getContext.call(this, kind, { ...how, failIfMajorPerformanceCaveat: false })
  })
  return vi.spyOn(WebGLRenderingContext.prototype, 'drawElements')
}

describe('his face', () => {
  it.each(['laugh', 'yawn'])('has a mouth with an inside and a tongue: %s', async (pose) => {
    open(`?sky=day&pose=${pose}`)
    await scene('hero')
    expect(laughs()).toBe(true)
    // and nothing hides it
    expect(await colours('hero', MOUTH)).toBeGreaterThan(300)
    expect(await colours('hero', [229, 138, 123])).toBeGreaterThan(300)
  })
})

describe('a click', () => {
  it.each(['hero', 'trip'])('makes him laugh, but not beside him: %s', async (id) => {
    open()
    await scene(id)
    const { left, right, top, bottom, x, y } = around(id)
    for (const beside of [
      { x: left, y: top },
      { x: right, y: top },
      { x: left, y: bottom },
      { x: right, y: bottom },
    ]) {
      await click(id, beside)
    }
    live(300) // he laughs for 1.7 seconds
    expect(laughs(id)).toBe(false)
    await click(id, { x, y })
    live(300)
    expect(laughs(id)).toBe(true)
  })

  it('is offered on all of his fur', async () => {
    open()
    await scene('hero')
    // his fur is a strong orange brown, the bark is greyer; the butterfly and the words are above him
    const brown = await look(stage(), (r, g, b) => r > 90 && r > g * 1.5 && r > b * 2.3)
    const fur = brown.filter(({ x, y }) => y > 330 && x % 8 === 0 && y % 8 === 0)
    const offered = new Set(hands().map(({ x, y }) => x * 10_000 + y))
    expect(fur.length).toBeGreaterThan(500)
    expect(
      fur.filter(({ x, y }) => offered.has(x * 10_000 + y)).length / fur.length,
    ).toBeGreaterThan(0.97)
  })

  it('does nothing while the page is paused', async () => {
    open()
    await scene('hero')
    const him = around()
    await userEvent.click(page.getByRole('button', { name: 'Pause animation' }))
    expect(hands()).toEqual([])
    await click('hero', him)
    // a click that got through would show as soon as he moves again
    await userEvent.click(page.getByRole('button', { name: 'Play animation' }))
    live(300)
    expect(laughs()).toBe(false)
  })
})

it('is drawn anew in a window of another height', async () => {
  open()
  const canvas = (await scene('hero')).querySelector('canvas')
  const before = canvas?.clientHeight ?? 0
  await page.viewport(1366, 1000)
  await expect.poll(() => canvas?.clientHeight).not.toBe(before)
  expect(canvas?.height).toBe(canvas?.clientHeight)
})

it('makes room when the words above him grow', async () => {
  await page.viewport(390, 844)
  open()
  await scene('hero')
  const { top } = around()
  const title = page.getByRole('heading', { level: 1 }).element()
  title.setAttribute('style', 'padding-bottom: 60px')
  await expect.poll(() => around().top).toBeGreaterThan(top + 20)
})

describe('asleep', () => {
  it.each([
    [1366, 768],
    [390, 844],
    [320, 568],
  ])('letters rise from his head, clear of the words, at %i x %i', async (width, height) => {
    await page.viewport(width, height)
    open()
    await scene('hero')
    const letters = [...stage().querySelectorAll('text')].filter((t) => t.textContent === 'z')
    const rising = () => letters.flatMap((z) => z.getAnimations().map((rise) => ({ z, rise })))
    live(2000)
    expect(letters).toHaveLength(3)
    expect(rising()).toEqual([])

    live(12_000)
    expect(rising()).toHaveLength(3)
    const box = stage().getBoundingClientRect()
    const him = around()
    const button = page.getByRole('link', { name: "See what's coming" }).element()
    for (const { z, rise } of rising()) {
      rise.pause()
      const { delay = 0, duration } = rise.effect?.getTiming() ?? {}
      const way = Array.from({ length: 40 }, (_, i) => {
        rise.currentTime = delay + (i / 40) * Number(duration)
        const { x, y, width, height } = z.getBoundingClientRect()
        return { x: x + width / 2, y: y + height / 2, seen: Number(getComputedStyle(z).opacity) }
      }).filter(({ seen }) => seen > 0.05)
      const x = (way[0]?.x ?? 0) - box.x
      expect(x).toBeGreaterThan(him.left - (him.right - him.left) * 0.1)
      expect(x).toBeLessThan(him.left + (him.right - him.left) * 0.3)
      expect((way[0]?.y ?? 0) - box.y).toBeLessThan(him.y)
      const words = button.getBoundingClientRect()
      expect(
        way.filter((at) => at.x > words.left && at.x < words.right && at.y < words.bottom),
      ).toEqual([])
    }

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 5, clientY: 5 }))
    live(1000)
    expect(rising()).toEqual([])
  })
})

it('a scene that is ended while its painting loads never opens the graphics card', async () => {
  const painting = await fetch(TRIP.picture)
  let arrive: ((answer: Response) => void) | undefined
  vi.spyOn(window, 'fetch').mockImplementation(
    () =>
      new Promise((resolve) => {
        arrive = resolve
      }),
  )
  const unpacked = vi.spyOn(window, 'createImageBitmap')
  const asked = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
  const box = document.createElement('div')
  box.style.height = '300px'
  document.body.replaceChildren(box)
  const ended = new AbortController()
  startScene(box, TRIP, ended.signal, { looksAt: () => [0, 0] })
  await vi.waitUntil(() => arrive)
  ended.abort()
  arrive?.(painting)
  await vi.waitUntil(() => unpacked.mock.results[0])
  await unpacked.mock.results[0]?.value
  await Promise.resolve()
  expect(asked).not.toHaveBeenCalled()
  expect(box.children).toHaveLength(0)
})

/** Makes the computer so slow that it draws one picture in so many milliseconds. */
const slow = (milliseconds: number) => {
  const next = window.requestAnimationFrame
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((draw) =>
    window.setTimeout(() => next(draw), milliseconds - 10),
  )
}

describe('without a graphics card', () => {
  it.each([
    ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', false],
    ['llvmpipe, or similar', false],
    ['ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)', false],
    ['a card the browser calls too slow', true],
  ])('his body rests and his face lives: %s', async (name, refused) => {
    const drawn = card(name, refused)
    open()
    await scene('hero')
    const [count, face] = [drawn.mock.calls.length, stage().querySelector('svg')?.innerHTML]
    live(6000) // longer than from one look at the sky to the next
    expect(drawn).toHaveBeenCalledTimes(count)
    expect(stage().querySelector('svg')?.innerHTML).not.toBe(face)
  })

  it('his face stays where his resting body is', async () => {
    card('llvmpipe, or similar')
    open()
    await scene('hero')
    const him = around()
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 1360, clientY: 760 }))
    live(2000)
    expect(around()).toEqual(him)
  })

  it('his body is drawn again when the light changes', async () => {
    const drawn = card('llvmpipe, or similar')
    open('?sky=day&speed=600', { time: '2026-06-21T07:00' })
    await scene('hero')
    const count = drawn.mock.calls.length
    live(2000)
    expect(drawn.mock.calls.length).toBeGreaterThan(count)
  })

  it('he stays sharp when the page is slow and pauses, and outlives a new size', async () => {
    const drawn = card('llvmpipe, or similar')
    open()
    const canvas = (await scene('hero')).querySelector('canvas')
    slow(150)
    live(20_000)
    await expect.element(page.getByRole('button', { name: 'Play animation' })).toBeVisible()
    const count = drawn.mock.calls.length
    await page.viewport(390, 844)
    await vi.waitFor(() => {
      expect(drawn.mock.calls.length).toBeGreaterThan(count)
    })
    expect(canvas?.clientWidth).toBeLessThan(391)
    expect(canvas?.width).toBe(canvas?.clientWidth)
  })
})

describe('with a graphics card', () => {
  it('his body moves too', async () => {
    const drawn = card('Ordinary graphics card')
    open()
    await scene('hero')
    const count = drawn.mock.calls.length
    live(1000)
    expect(drawn.mock.calls.length).toBeGreaterThan(count + 30)
  })

  it('nothing is drawn for a scene that is out of sight', async () => {
    await page.viewport(1366, 600) // so low that the end of the page is far below him
    card('Ordinary graphics card')
    open()
    const face = (await scene('hero')).querySelector('svg')
    await scene('trip')
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })
    expect(stage().getBoundingClientRect().bottom).toBeLessThan(-80)
    live(100)
    const before = face?.innerHTML
    live(1000)
    expect(face?.innerHTML).toBe(before)
    window.scrollTo({ top: 0, behavior: 'instant' })
    live(1000)
    expect(face?.innerHTML).not.toBe(before)
  })

  it.each([1000, 5000])(
    'quick looks at the tab, %i ms apart, do not make it a slow computer',
    async (gone) => {
      card('Ordinary graphics card')
      open()
      const canvas = (await scene('hero')).querySelector('canvas')
      live(3000)
      // a hidden tab gets no pictures; what was asked for comes when it is seen again
      const next = window.requestAnimationFrame
      const kept: FrameRequestCallback[] = []
      let hidden = false
      vi.spyOn(window, 'requestAnimationFrame').mockImplementation((draw) =>
        hidden ? kept.push(draw) : next(draw),
      )
      for (let visit = 0; visit < 8; visit++) {
        hidden = true
        live(gone)
        hidden = false
        document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
        kept.splice(0).forEach((draw) => next(draw))
        live(300)
      }
      expect(canvas?.width).toBe(canvas?.clientWidth)
      await expect.element(page.getByRole('button', { name: 'Pause animation' })).toBeVisible()
    },
  )

  it('a slow computer gets a coarser picture before anything is paused', async () => {
    card('Ordinary graphics card')
    open()
    const canvas = (await scene('hero')).querySelector('canvas')
    expect(canvas?.width).toBe(canvas?.clientWidth)
    slow(60)
    live(9000)
    expect(canvas?.width).toBeLessThan(canvas?.clientWidth ?? 0)
    await expect.element(page.getByRole('button', { name: 'Pause animation' })).toBeVisible()
  })
})

describe('the still sloth', () => {
  const stills = (id = 'hero') => stage(id).querySelectorAll('img')

  it('stands in for him without WebGL, dark by night, and nothing asks to be clicked', async () => {
    const { getContext } = HTMLCanvasElement.prototype
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
      this: HTMLCanvasElement,
      kind: string,
    ) {
      return kind === '2d' ? getContext.call(this, kind) : null
    })
    open('?sky=night')
    for (const id of ['hero', 'trip']) {
      await scene(id, 'flat')
      expect(stills(id)).toHaveLength(1)
      expect([...stills(id)].map((still) => getComputedStyle(still).filter)).not.toContain('none')
    }
    expect(hands()).toEqual([])
  })

  it('stands in for him when the card refuses the drawing program', async () => {
    const { shaderSource } = WebGLRenderingContext.prototype
    vi.spyOn(WebGLRenderingContext.prototype, 'shaderSource').mockImplementation(function (
      this: WebGLRenderingContext,
      shader,
    ) {
      shaderSource.call(this, shader, 'not a shader')
    })
    open()
    await scene('hero', 'flat')
    expect(stills()).toHaveLength(1)
  })

  it('takes over when the graphics card lets go of the drawing', async () => {
    open()
    const canvas = (await scene('hero')).querySelector('canvas')
    canvas?.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext()
    await expect.poll(() => stills()).toHaveLength(1)
    expect(stage().classList).not.toContain('ready')
  })
})
