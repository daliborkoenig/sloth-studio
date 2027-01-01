import { find } from './find.ts'
import { clamp } from './numbers.ts'
import { createButterfly, LANDS } from './page/butterfly.ts'
import { createChat } from './page/chat.ts'
import { createComputerScreen } from './page/computer-screen.ts'
import { createForest, fireflies } from './page/forest.ts'
import { startLoop, type Part } from './page/loop.ts'
import { watchPointer } from './page/pointer.ts'
import { startSky } from './sky/sky.ts'
import { MOUTHS } from './sloth/mouth.ts'
import { POSES, STILL } from './sloth/poses.ts'
import { CHAT, DESK, HERO, TRIP } from './sloth/rigs.ts'
import { startScene } from './sloth/scene.ts'
import type { Point } from './sloth/types.ts'
import { createTurn } from './xray/turn.ts'

/** Between his eyes, in the painting of the first scene: from there he looks at things. */
const EYES: Point = [1710, 248]

/**
 * Starts the apps' scenes further down, each where its stage is. An app whose section waits in <template id="later">
 * has no stage, so its scene does not start. `calm`: nothing is going to move.
 */
export const startApps = (signal: AbortSignal, calm: boolean) => {
  const chatStage = document.getElementById('chat')
  const talk = document.getElementById('talk')
  const deskStage = document.getElementById('desk')
  const tripStage = document.getElementById('trip')
  const chat =
    chatStage &&
    startScene(chatStage, CHAT, signal, {
      looksAt: (now) => (Math.sin(now / 2900) > 0.86 ? [-0.2, 0.7] : [0.9, -0.35]),
      mouth: MOUTHS.smile,
    })
  const screen = deskStage && createComputerScreen()
  screen?.show(calm ? 5 : 0)
  const desk =
    deskStage &&
    startScene(deskStage, DESK, signal, {
      looksAt: (now) => (Math.sin(now / 3300) > 0.88 ? [-0.3, 0.6] : [0.95, -0.25]),
      screen: screen?.element,
    })
  const trip =
    tripStage &&
    startScene(tripStage, TRIP, signal, {
      looksAt: (now) => [Math.sin(now / 1900) * 0.7, 0.75],
      mouth: MOUTHS.smile,
    })
  const scenes = [chat, desk, trip].filter((scene) => scene !== null)
  const parts: Part[] = [...scenes]
  // it hides its lines first, to show them one after the other
  if (talk && !calm) {
    parts.push(createChat(talk, signal))
  }
  if (screen) {
    parts.push({
      stage: deskStage,
      live: ({ now }) => {
        screen.show(now / 1000)
      },
    })
  }
  return { scenes, parts }
}

const connect = (signal: AbortSignal) => {
  const root = document.documentElement
  const hero = find(document, '#top', HTMLElement)
  const heroStage = find(hero, '#hero', HTMLElement)
  // without it a scene and its stage push each other larger without end
  if (getComputedStyle(heroStage).position === 'static') {
    throw new Error('The style sheet has not arrived')
  }
  const fly = find(hero, '#fly', SVGElement)
  const held = POSES.get(new URLSearchParams(location.search).get('pose') ?? '')
  // Nothing moves: asked for by the visitor's system, or by ?pose=. Decided once: the style sheets stand still with the
  // scenes, and the pause button is there exactly as long as they move.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || held !== undefined
  root.classList.toggle('calm', calm)
  signal.addEventListener('abort', () => {
    root.classList.remove('calm')
  })
  find(hero, '.glow', HTMLElement).innerHTML = fireflies()

  const pointer = watchPointer(signal)
  const turn = createTurn(
    () => ({
      hero,
      sloth,
      others: apps.scenes,
      fly: () => (calm ? undefined : butterfly.at()),
      aim,
      sky,
      signal,
    }),
    signal,
    calm,
  )
  /** What he looks at, on the first scene: at the pointer, and when that rests at the butterfly. */
  const aim = (rest: number): Point | undefined => {
    const mouse = rest < LANDS ? pointer.at() : undefined
    const { left, top } = hero.getBoundingClientRect()
    return mouse ? [mouse[0] - left, mouse[1] - top] : butterfly.at()
  }
  const sloth = startScene(heroStage, HERO, signal, {
    above: [find(hero, 'header', HTMLElement), find(hero, '.say', HTMLElement)],
    seat: find(heroStage, '.tree', HTMLElement),
    sleeps: true,
    became: turn.became,
    looksAt: (now) => {
      const { width, height } = hero.getBoundingClientRect()
      const eyes = sloth.point(EYES)
      const [x = eyes.x, y = eyes.y] = aim(pointer.rest(now)) ?? []
      return [
        clamp((x - eyes.x) / (width * 0.26), -1, 1),
        clamp((y - eyes.y) / (height * 0.34), -1, 1),
      ]
    },
  })
  const butterfly = createButterfly(fly, hero, sloth, pointer)

  const apps = startApps(signal, calm)
  const scenes = [sloth, ...apps.scenes]

  const sky = startSky(hero, signal, (night, light) => {
    sloth.shine(night, light)
    for (const scene of apps.scenes) {
      scene.shine(night)
    }
  })

  if (calm) {
    fly.style.display = 'none' // nobody leads the butterfly through the picture here
    for (const scene of scenes) {
      scene.hold(held ?? STILL)
    }
    return { toggleSky: sky.toggle, toggleXray: turn.toggle, togglePause: () => {} }
  }

  const forest = createForest(hero, sloth)
  // he first: he asks where the first scene is, and nothing has moved yet
  const parts = [
    sloth,
    butterfly.part,
    forest.part,
    ...apps.parts,
    ...sky.parts,
    // last: it draws what the others have moved
    { stage: root, live: turn.live },
  ]
  const loop = startLoop({
    parts,
    signal,
    rest: pointer.rest,
    coarsen: (quality) => {
      forest.rest()
      for (const scene of scenes) {
        scene.coarsen(quality)
      }
    },
  })
  return { toggleSky: sky.toggle, toggleXray: turn.toggle, togglePause: loop.toggle }
}

/**
 * Starts everything on the page that moves. What it returns: what the buttons do, and a way to end it all.
 * A start that fails half-way ends what it had begun before it reports the failure.
 */
export const start = () => {
  const ended = new AbortController()
  const stop = () => {
    ended.abort()
  }
  try {
    return { ...connect(ended.signal), stop }
  } catch (error) {
    stop()
    throw error
  }
}
