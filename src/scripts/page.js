import { eyesReady, LID, nameWithEyes, pose, poseAll } from './eyes.js'
import { alive, MOUTHS, startToon } from './toon.js'
import heroPicture from '../assets/toon/hero.webp'
import chatPicture from '../assets/toon/chat.webp'
import deskPicture from '../assets/toon/desk.webp'
import tripPicture from '../assets/toon/trip.webp'
import personPicture from '../assets/toon/person.webp'
import portraitPicture from '../assets/toon/portrait.webp'
import nightPicture from '../assets/toon/night.webp'
import dayPicture from '../assets/toon/day.webp'

// ?pose= draws every sloth in one fixed pose without moving, for a look at it and for the checks
const POSES = {
  bent: { x: 0.9, y: 0.7, tilt: 0.085, breath: 1, sway: [2.4, -2.4, 2.4] },
  left: { x: -0.9, y: -0.7, tilt: -0.085, breath: -1, sway: [-2.4, 2.4, -2.4] },
  laugh: { mouth: [...MOUTHS.laugh], open: 0, happy: 1 },
  yawn: { mouth: [...MOUTHS.yawn], open: 0 },
}
const askedPose = () => {
  const name = new URLSearchParams(location.search).get('pose')
  return Object.hasOwn(POSES, name) ? POSES[name] : undefined
}

// Starts everything on the page that moves. What it returns: what the two buttons do, and a way to end it all.
export const start = () => {
  const ended = new AbortController(),
    { signal } = ended
  const root = document.documentElement,
    $ = (q) => document.querySelector(q),
    clamp = (v) => Math.max(-1, Math.min(1, v)),
    // nothing moves: asked for by the visitor's system, or by ?pose=
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches || askedPose() !== undefined
  // the switch and the pause button read the page's state from <html> (data-sky, class paused)
  // Day or night comes from the visitor's system until the switch says otherwise. The browser keeps that choice (the head of
  // each page reads it) until the switch is moved back to what the system says.
  const system = matchMedia('(prefers-color-scheme: dark)')
  const systemSky = () => (system.matches ? 'night' : 'day')
  let chosen = false
  try {
    chosen = localStorage.getItem('sky') !== null
  } catch {
    // storage is switched off: a choice holds until the page is left
  }
  const toggleSky = () => {
    if (speed > 1) origin += 432e5
    else {
      root.dataset.sky = root.dataset.sky === 'night' ? 'day' : 'night'
      chosen = root.dataset.sky !== systemSky()
      try {
        if (chosen) localStorage.setItem('sky', root.dataset.sky)
        else localStorage.removeItem('sky')
      } catch {
        // storage is switched off: a choice holds until the page is left
      }
    }
    heavens()
  }
  let togglePause = () => {}
  // decided once: the style sheets stand still with the scenes, and the pause button is there exactly as long as they move
  root.classList.toggle('calm', calm)
  eyesReady().then(
    () => {
      if (signal.aborted) return
      $('.brand').innerHTML = nameWithEyes(innerWidth < 560)
      poseAll($('.brand'))
    },
    () => {},
  ) // without its font the name stays as plain words
  $('.glow').innerHTML = Array.from(
    { length: 16 },
    (_, i) =>
      `<i style="left:${i % 2 ? 46 + ((i * 23) % 50) : (i * 31 + 3) % 94}%;top:${i % 2 ? 9 + ((i * 13) % 56) : 62 + ((i * 7) % 32)}%;--t:${5 + (i % 5)}s;--d:-${(i * 1.7) % 9}s;--x:${(i % 2 ? 1 : -1) * (18 + i * 3)}px;--y:${-14 - ((i * 7) % 40)}px"></i>`,
  ).join('')

  const cover =
    (w, h, ax = 0.5, ay = 0.5, zoom = 1) =>
    (W, H) => {
      const k = Math.max(W / w, H / h) * zoom
      return [(W - w * k) * ax, (H - h * k) * ay, w * k, h * k]
    }
  const zzz =
    '<g class="zs"><text class="z">z</text><text class="z" x="14">z</text><text class="z" x="28">z</text></g>'
  // how a scene looks by night: brightness, saturate, hue-rotate (the still pictures in the page repeat this as a CSS filter)
  const NIGHT = [0.74, 0.8, -6]
  const HERO = {
    src: heroPicture,
    him: '1528 240,1540 150,1570 95,1620 55,1680 35,1700 18,1800 30,1860 54,1905 85,2000 67,2090 80,2160 118,2215 172,2250 235,2265 300,2256 338,2212 338,2210 440,2200 480,2160 494,2128 475,2105 338,2033 338,2000 400,1970 480,1950 515,1900 523,1878 495,1874 440,1888 375,1820 395,1720 401,1640 387,1605 375,1600 440,1590 500,1550 517,1520 490,1505 430,1515 350,1545 300',
    night: NIGHT,
    size: [3770, 688],
    head: [1725, 228, 170, 170],
    nose: [1715, 273, 70],
    back: [2080, 148, 150, 90],
    paws: [
      { at: [1555, 448, 60, 70], by: 7 },
      { at: [1925, 458, 60, 75], by: 7 },
      { at: [2165, 438, 50, 60], by: 6 },
    ],
    eyes: [
      { at: [1629, 220], r: 26 },
      { at: [1794, 209], r: 26 },
    ],
    mouth: { at: [1716, 306], scale: 0.73, turn: -3.5 },
    extra: zzz,
    // in the middle of every screen, as large as fits under the words, but never so small that the branch ends on the screen: he is 770 wide, from his hair at 16 to his claws at 528 (#hero .still in the page repeats this)
    under: [$('header'), $('.say')],
    fit: (W, H) => {
      const words = HERO.under[1],
        top = words.offsetTop + words.offsetHeight + 14,
        room = H - top - 28,
        k = Math.max(W / 3770, Math.min((W * 0.96) / 770, Math.max(150, room) / 512))
      return [
        W / 2 - 1885 * k,
        top + Math.max(0, room - 512 * k) * 0.45 - 16 * k,
        3770 * k,
        688 * k,
      ]
    },
  }
  const CHAT = {
    src: chatPicture,
    him: '218 300,222 250,240 190,300 125,340 90,410 88,490 106,545 150,592 262,625 238,668 290,660 355,745 350,742 235,765 217,800 258,816 320,805 382,835 405,890 366,950 360,1010 388,1052 466,1100 449,1108 490,1080 547,1030 573,990 552,918 490,865 582,885 627,930 640,880 717,850 725,800 690,750 632,640 613,540 586,420 537,335 463,250 387',
    night: NIGHT,
    size: [1360, 768],
    head: [410, 240, 130, 130],
    nose: [480, 262, 50],
    back: [740, 470, 130, 70],
    paws: [
      { at: [870, 680, 60, 50], by: 5 },
      { at: [1070, 500, 60, 60], by: 5 },
    ],
    eyes: [
      { at: [381, 258], r: 25, turn: -22 },
      { at: [513, 196], r: 23, turn: -22 },
    ],
    mouth: { at: [497, 290], scale: 0.68, turn: -24 },
    fit: cover(1360, 768, 0, 0.5, 1.02),
  }
  const SCREEN = `<g class="fixed"><g transform="matrix(.9958 -.025 -.0559 .997 753 99)"><clipPath id="scr"><rect width="480" height="340"/></clipPath><g clip-path="url(#scr)"><rect width="480" height="340" fill="#F3EFE2"/><image href="${personPicture}" x="-66" y="-2" width="616" height="350"/><g id="swap"><clipPath id="wipe"><rect id="cutw" width="0" height="340"/></clipPath><g clip-path="url(#wipe)"><rect width="480" height="340" fill="#E4EFD9"/><image href="${portraitPicture}" x="-66" y="-2" width="616" height="350"/></g><rect id="line" y="0" width="5" height="340" fill="#2FA56F"/></g><g id="track" fill="none" stroke="#2FA56F" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M0 34V0H34M176 0H210V34M210 206V240H176M34 240H0V206"/><g id="dots" fill="#2FA56F" stroke="none"></g></g><g id="tag"><rect x="14" y="296" width="150" height="32" rx="16" fill="#0F2F27"/><text x="89" y="318" text-anchor="middle" fill="#F5F9F0" font-size="18" font-weight="600" font-family="Schibsted Grotesk, sans-serif"></text></g></g></g></g>`
  const DESK = {
    src: deskPicture,
    him: '288 340,300 245,340 190,405 143,500 150,560 170,598 220,613 330,600 375,572 410,600 470,670 518,688 555,620 558,555 545,540 572,480 590,363 597,365 625,435 630,435 768,360 768,355 702,240 672,203 590,210 480,270 390',
    night: NIGHT,
    size: [1360, 768],
    head: [480, 290, 130, 130],
    nose: [500, 335, 50],
    back: [330, 500, 90, 110],
    paws: [{ at: [520, 560, 46, 34], by: 4 }],
    eyes: [
      { at: [425, 304], r: 22 },
      { at: [552, 287], r: 21 },
    ],
    mouth: { at: [500, 368], scale: 0.575, turn: -8 },
    extra: SCREEN,
    fit: cover(1360, 768, 0.5, 1, 1),
  }
  const TRIP = {
    src: tripPicture,
    him: '362 255,375 200,415 140,480 90,520 63,560 73,640 62,750 92,850 66,920 60,1010 78,1100 123,1160 183,1195 246,1250 265,1270 320,1262 355,1190 364,1110 350,1076 365,1074 440,1030 512,960 562,920 567,855 538,850 480,880 418,845 392,800 440,720 463,600 467,500 460,440 442,425 480,360 491,300 467,256 400,268 335,310 290',
    night: [0.8, 0.85, 0],
    size: [1360, 768],
    head: [610, 270, 170, 140],
    nose: [597, 350, 64],
    back: [1000, 210, 150, 100],
    eyes: [
      { at: [481, 304], r: 31 },
      { at: [685, 270], r: 32 },
    ],
    mouth: { at: [605, 398], scale: 0.86, turn: -7 },
    fit: cover(1360, 768, 0.5, 0.6, 1.01),
  }

  const near = (toon) => {
    const r = toon.stage.getBoundingClientRect()
    return r.bottom > -60 && r.top < innerHeight + 60
  }
  // an app whose section waits in <template id="later"> has no stage, so its scene does not start
  const scene = (id, rig) => {
    const stage = $(id)
    return stage && startToon(stage, rig)
  }
  const fly = $('#fly'),
    sloth = startToon($('#hero'), HERO),
    chat = scene('#chat', CHAT),
    desk = scene('#desk', DESK),
    trip = scene('#trip', TRIP),
    scenes = [sloth, chat, desk, trip].filter(Boolean),
    zs = $('.zs')
  // the computer screen: a person is found, then turns into a sloth, and back again
  const dots = [
      [46, 88],
      [88, 86],
      [122, 86],
      [164, 88],
      [70, 113],
      [139, 113],
      [104, 130],
      [70, 160],
      [138, 160],
      [104, 180],
      [30, 122],
      [178, 122],
      [48, 182],
      [160, 182],
      [104, 205],
    ],
    track = $('#track'),
    line = $('#line'),
    cut = $('#cutw'),
    tag = $('#tag text')
  if (desk)
    $('#dots').innerHTML = dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6"/>`).join('')
  const smooth = (k) => {
    k = Math.max(0, Math.min(1, k))
    return k * k * (3 - 2 * k)
  }
  const screen = (T) => {
    const t = T % 9,
      w = t < 6.6 ? smooth((t - 2.6) / 1.5) : 1 - smooth((t - 7.2) / 1.1),
      on = w > 0.02 && w < 0.98
    cut.setAttribute('width', 480 * w)
    line.setAttribute('x', 480 * w - 2.5)
    line.setAttribute('opacity', on ? 1 : 0)
    track.setAttribute(
      'transform',
      `translate(${135 + Math.sin(T * 1.3) * 3} ${42 + Math.cos(T * 1.7) * 3})`,
    )
    track.setAttribute('opacity', smooth((t - 0.5) / 0.5))
    tag.textContent = w > 0.5 ? 'Sloth found' : t < 0.7 ? 'Looking' : 'Face found'
  }
  const talk = $('#talk'),
    lines = talk ? [...talk.children] : []
  if (desk) screen(calm ? 5 : 0)
  // The sky over the forest, worked out for the visitor's clock. The view looks east-south-east from a rainforest three degrees south of
  // the equator, where every sunrise of the year fits into the open sky on the left. Sun and moon stand where they really are: positions
  // from the mean elements in Meeus, Astronomical Algorithms (ch. 25 and 47), good to about a degree. The moon has its real phase, its lit
  // side faces the sun, and it is larger when it is nearer. Drawn larger than life: both discs are really half a degree wide. The clock is
  // taken as local solar time. When the visitor asks for the night by day (or the day by night), the sky of twelve hours later is shown.
  // For a look at another moment: ?at=2026-06-21T05:30 and ?speed=600 (ten minutes a second).
  const asked = new URLSearchParams(location.search),
    // a day in a second is as fast as it can still be seen
    speed = Math.min(Math.max(0, asked.get('speed')) || 1, 86400),
    began = Date.now()
  let origin = Date.parse(asked.get('at')) || began // a moment that cannot be read is now
  const hero = $('.hero'),
    lit = $('#lit path'),
    R = Math.PI / 180,
    LAT = -3 * R,
    VIEW = 115 * R,
    TILT = 23.439 * R,
    known = {}
  const put = (name, value) => {
      if (known[name] !== value) hero.style.setProperty(name, (known[name] = value))
    },
    part = (v) => Math.max(0, Math.min(1, v)),
    snap = (v, step = 0.05) => +(Math.round(v / step) * step).toFixed(3)
  // from the ecliptic to right ascension and declination, then to a direction over the forest: [east, north, up]
  const equator = (lon, lat) => [
    Math.atan2(Math.sin(lon) * Math.cos(TILT) - Math.tan(lat) * Math.sin(TILT), Math.cos(lon)),
    Math.asin(Math.sin(lat) * Math.cos(TILT) + Math.cos(lat) * Math.sin(TILT) * Math.sin(lon)),
  ]
  const above = (turn, dec) => [
    -Math.cos(dec) * Math.sin(turn),
    Math.sin(dec) * Math.cos(LAT) - Math.cos(dec) * Math.cos(turn) * Math.sin(LAT),
    Math.sin(dec) * Math.sin(LAT) + Math.cos(dec) * Math.cos(turn) * Math.cos(LAT),
  ]
  // where a direction is in the painting, in percent of its width and height, and its height over the horizon in degrees. One degree is
  // one percent of the width; the ridge of the far hills, at 31 percent, is the horizon.
  const painted = ([east, north, up]) => {
    const height = Math.asin(up) / R
    return [
      50 + (((Math.atan2(east, north) - VIEW) / R + 540) % 360) - 180,
      31 - height * 1.771,
      height,
    ]
  }
  $('.stars').style.boxShadow = Array.from({ length: 700 }, (_, i) => {
    const turn = (((i * 137.508) % 225) - 110) * R,
      far = 60 + (((i * 7919) % 1000) / 1000) * 60
    return `${(Math.cos(turn) * far).toFixed(1)}em ${(Math.sin(turn) * far).toFixed(1)}em 0 ${i % 17 ? (i % 5 ? 0 : 0.05) : 0.1}em rgb(255 255 255/${(0.35 + ((i * 31) % 10) / 15).toFixed(2)})`
  }).join()
  let coloured = false // whether the scenes have their night colours; every change of the sky comes through heavens
  // Until a painting has arrived, the forest of before stays. The style sheets hear of it only then: Chromium keeps a background
  // that failed once as failed. A painting that did not come is asked for again after five seconds, with the next look at the sky.
  const onItsWay = new Set()
  const fetchPainting = (needed, waits, picture) => {
    if (onItsWay.has(needed) || root.classList.contains(needed)) return
    onItsWay.add(needed)
    root.classList.add(waits)
    const pic = new Image()
    pic.onload = () => {
      root.classList.add(needed)
      root.classList.remove(waits)
    }
    pic.onerror = () => setTimeout(() => onItsWay.delete(needed), 5000)
    pic.src = picture
  }
  const heavens = () => {
    let time = origin + (Date.now() - began) * speed,
      clock = new Date(time),
      hour = clock.getHours() + clock.getMinutes() / 60 + clock.getSeconds() / 3600,
      night = root.dataset.sky === 'night'
    const dark = hour < 6 || hour >= 18
    // sped up, day and night follow the clock by themselves; otherwise the visitor's choice stands and the sky is the one of twelve hours later
    if (speed > 1 && dark !== night) {
      night = dark
      root.dataset.sky = dark ? 'night' : 'day'
    } else if (dark !== night) {
      time += 432e5
      hour = (hour + 12) % 24
    }
    if (label)
      label.textContent =
        new Date(time).toLocaleString('en-GB', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }) + (speed > 1 ? `, ${speed} times faster` : '')
    const day = time / 864e5 - 10957.5,
      mean = (357.528 + 0.9856003 * day) * R,
      sunLon = (280.46 + 0.9856474 * day + 1.915 * Math.sin(mean) + 0.02 * Math.sin(2 * mean)) * R,
      anomaly = (134.963 + 13.064993 * day) * R,
      [sunRa, sunDec] = equator(sunLon, 0),
      [moonRa, moonDec] = equator(
        (218.316 + 13.176396 * day + 6.289 * Math.sin(anomaly)) * R,
        5.128 * R * Math.sin((93.272 + 13.22935 * day) * R),
      ),
      turn = (hour - 12) * 15 * R,
      sun = above(turn, sunDec),
      moon = above(turn + sunRa - moonRa, moonDec),
      [sx, sy, sunUp] = painted(sun),
      [mx, my, moonUp] = painted(moon),
      apart = sun[0] * moon[0] + sun[1] * moon[1] + sun[2] * moon[2],
      bright = (1 - apart) / 2,
      [tx, ty] = painted(moon.map((v, i) => v + (sun[i] - apart * v) * 0.01)),
      ahead = (body) => body[0] * Math.sin(VIEW) + body[1] * Math.cos(VIEW) > 0,
      low = part(1 - sunUp / 20),
      moonLow = part(1 - moonUp / 12)
    lit.setAttribute(
      'd',
      `M.5 0A.5 .5 0 0 1 .5 1A${snap(Math.abs(apart) / 2, 0.005)} .5 0 0 ${apart < 0 ? 1 : 0} .5 0Z`,
    )
    put('--sx', snap(sx))
    put('--sy', snap(sy))
    put('--sh', Math.round(48 - 30 * part(1 - sunUp / 10)))
    put('--sd', snap(Math.max(0, 33 - sy) * 0.5647, 0.5))
    put('--mx', snap(mx))
    put('--my', snap(my))
    put('--md', snap(Math.max(0, 34 - my) * 0.5647, 0.5))
    put('--r', `${Math.round(Math.atan2((ty - my) * 1152, (tx - mx) * 2040) / R)}deg`)
    put('--k', snap(385001 / (385001 - 20905 * Math.cos(anomaly)), 0.005))
    put('--low', snap(moonLow * 0.7))
    put('--lit', snap(0.25 + 0.75 * bright))
    put('--es', snap(0.05 + 0.16 * (1 - bright), 0.01))
    put('--st', snap((turn * 1.0027) / R, 0.1))
    put('--so', snap(1 - 0.75 * bright * (moonUp > 0)))
    const rgb = (r, g, b, a) =>
        `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)}/${snap(part(a), 0.02).toFixed(2)})`,
      none = '#0000',
      east = ahead(sun)
    let dim = 0
    if (night) {
      const shine = moonUp > 0 ? bright : 0,
        front = ahead(moon) && moonUp < 40
      put('--n', 0)
      put('--hz', none)
      put('--cool', 0)
      put('--lx', snap(mx, 0.5))
      put('--mc', front ? rgb(190, 211, 232, shine * (0.3 + 0.4 * part(moonUp / 25))) : none)
      put('--mf', rgb(170, 195, 225, shine * (front ? 0.08 : 0.2)))
    } else {
      dim = snap(0.3 * part(1 - sunUp / 10), 0.02)
      put('--n', dim)
      put(
        '--hz',
        east ? rgb(255, 172, 118, 0.85 * low) : rgb(238, 150, 178, 0.75 * part(1 - sunUp / 12)),
      )
      put('--cool', snap(east ? 0.7 * part((sunUp - 22) / 30) : 0.7, 0.02))
      put('--lx', snap(sx, 0.5))
      put('--mc', east ? rgb(255, 250 - 105 * low, 236 - 130 * low, 0.28 + 0.52 * low) : none)
      put('--mf', east ? none : rgb(255, 236 - 70 * low, 214 - 110 * low, 0.16 + 0.2 * low))
    }
    // each painting is fetched when some of it first shows, and then stays, so that it can fade out
    if (night || dim > 0) fetchPainting('dusk', 'waits', nightPicture)
    if (!night) fetchPainting('dawn', 'waits-day', dayPicture)
    // the same light falls on the sloth: from the right or the left of the view and from above, warm when the sun is low, pale under the moon
    const lamp = night ? moon : sun,
      up = night ? moonUp : sunUp,
      warm = part(1 - up / 25),
      power = night ? 0.55 * bright * (up > 0) : 0.85 * part(up / 4 + 0.4),
      falls = [
        lamp[0] * Math.cos(VIEW) - lamp[1] * Math.sin(VIEW),
        -lamp[2],
        power,
        1,
        night ? 0.96 : 1 - 0.28 * warm,
        night ? 1.1 : 1 - 0.6 * warm,
      ].map((v) => snap(v, 0.01))
    const relit = falls.join() !== sloth.s.light.join()
    sloth.s.light = falls
    if (night !== coloured) {
      coloured = night
      scenes.forEach((t) => {
        t.night = night
      })
    } else if (relit) sloth.draw()
  }
  // the system may change between light and dark while the page is open; the switch, ?sky= and a clock that runs fast count more
  system.addEventListener(
    'change',
    () => {
      if (chosen || asked.has('sky') || speed > 1) return
      root.dataset.sky = systemSky()
      heavens()
    },
    { signal },
  )
  // with ?at or ?speed a small label shows the moment the sky is drawn for
  const label =
    (asked.has('at') || speed > 1) &&
    hero.appendChild(
      Object.assign(document.createElement('p'), { className: 'when-sky pill corner' }),
    )
  const tick = () => {
    if (signal.aborted) return
    heavens()
    if (speed > 1) requestAnimationFrame(tick)
    else setTimeout(tick, 5000)
  }
  tick()
  if (!calm) {
    talk?.classList.add('play')
    addEventListener(
      'visibilitychange',
      () => {
        last = performance.now()
      },
      { signal },
    )
    let mouse = null,
      moved = -1e9,
      last = 0,
      f = null
    const born = performance.now(),
      at = new WeakMap()
    addEventListener(
      'pointermove',
      (e) => {
        mouse = [e.clientX, e.clientY]
        moved = performance.now()
      },
      { passive: true, signal },
    )
    const brains = [
      [
        sloth,
        alive(sloth, {
          looksAt: () => {
            const [x, y] = sloth.point(1710, 248),
              h = hero.getBoundingClientRect()
            const see =
              mouse && performance.now() - moved < 4800 ? [mouse[0] - h.left, mouse[1] - h.top] : f
            return see
              ? [clamp((see[0] - x) / (h.width * 0.26)), clamp((see[1] - y) / (h.height * 0.34))]
              : [0, 0]
          },
        }),
      ],
      ...(chat
        ? [
            [
              chat,
              alive(chat, {
                sleeps: false,
                looksAt: (n) => (Math.sin(n / 2900) > 0.86 ? [-0.2, 0.7] : [0.9, -0.35]),
                mood: 'smile',
              }),
            ],
          ]
        : []),
      ...(desk
        ? [
            [
              desk,
              alive(desk, {
                sleeps: false,
                looksAt: (n) => (Math.sin(n / 3300) > 0.88 ? [-0.3, 0.6] : [0.95, -0.25]),
              }),
            ],
          ]
        : []),
      ...(trip
        ? [
            [
              trip,
              alive(trip, {
                sleeps: false,
                looksAt: (n) => [Math.sin(n / 1900) * 0.7, 0.75],
                mood: 'smile',
              }),
            ],
          ]
        : []),
    ]
    const woods = document.querySelectorAll('.hero .wood,.hero .sky')
    let paused = false
    togglePause = () => {
      paused = !paused
      root.classList.toggle('paused', paused)
      if (!paused) {
        last = performance.now()
        requestAnimationFrame(step)
      }
    }
    // a slow computer gets a coarser picture (a resting body stays sharp) and no moving forest; if even that stutters, the animation pauses by itself
    let quality = 1,
      bad = 0,
      from = 0,
      count = 0
    const set = (v) => {
      quality = v
      brains.forEach(([t]) => {
        t.quality = v
      })
    }
    const watch = (now) => {
      if (now - born < 2500 || document.hidden || now - last > 1500) {
        from = now
        count = 0
        return
      }
      count++
      if (now - from < 700 || count < 4) return
      const gap = (now - from) / count
      from = now
      count = 0
      bad = gap > (quality > 0.5 ? 40 : 110) ? bad + 1 : 0
      if (bad < 2) return
      bad = 0
      if (quality > 0.5) {
        set(quality > 0.8 ? 0.7 : 0.5)
      } else togglePause()
    }
    const step = (now) => {
      if (paused || signal.aborted) return
      if (now - last < 7.5) return void requestAnimationFrame(step)
      watch(now)
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016),
        ease = (t) => 1 - Math.exp(-dt / t),
        rest = now - Math.max(moved, born),
        T = now / 1000
      last = now
      let dozing = false
      const h = hero.getBoundingClientRect()
      if (h.bottom > 0) {
        const [nx, ny] = sloth.point(1712, 234),
          land = rest > 4800,
          [hx, hy, k] = sloth.point(...HERO.head)
        const to = land
          ? [nx, ny]
          : mouse
            ? [mouse[0] - h.left, mouse[1] - h.top]
            : [
                hx - h.width * 0.2 + Math.sin(T * 0.6) * h.width * 0.1,
                hy - 120 * k + Math.sin(T * 1.1) * 40,
              ]
        f ??= [h.width * 0.1, h.height * 0.55]
        f = f.map((v, i) => v + (to[i] - v) * ease(land ? 0.7 : 0.26))
        const far = Math.min(1, Math.hypot(to[0] - f[0], to[1] - f[1]) / 70 + (land ? 0 : 0.4))
        fly.style.transform = `translate(${f[0] - 29 + Math.sin(T * 4.6) * 10 * far}px,${f[1] - 40 + Math.cos(T * 7) * 11 * far}px) rotate(${clamp((to[0] - f[0]) / 160) * 26}deg)`
        fly.classList.toggle('sit', land && far < 0.15)
        if (quality > 0.8)
          woods.forEach((w) => {
            w.style.transform = `translate(${-sloth.s.x * 14}px,${-sloth.s.y * 8}px)`
          })
      }
      for (const [toon, mind] of brains)
        if (near(toon)) {
          const asleep = mind(now, dt, rest)
          if (toon === sloth) dozing = asleep
        }
      if (desk && near(desk)) screen(T)
      const [zx, zy, zk] = sloth.point(1510, 150)
      zs.setAttribute('transform', `translate(${zx} ${zy}) scale(${zk * 1.2})`)
      zs.classList.toggle('dream', dozing)
      const beat = T % 11
      lines.forEach((l, i) => l.classList.toggle('on', beat > 0.6 + i * 1.7 && beat < 10.2))
      document.querySelectorAll('svg.eyes').forEach((s) => {
        const r = s.getBoundingClientRect()
        if (r.bottom < -80 || r.top > innerHeight + 80) return
        const p = at.get(s) ?? { x: 0, y: 0, z: 0 },
          reach = Math.max(170, innerWidth * 0.26),
          t = (v, c) => (mouse && !dozing ? clamp((v - c) / reach) : 0)
        p.x += (t(mouse?.[0], r.left + r.width / 2) - p.x) * ease(0.35)
        p.y += (t(mouse?.[1], r.top + r.height / 2) - p.y) * ease(0.35)
        p.z += ((rest > 9600 ? 1 : 0) - p.z) * ease(0.5)
        const b = Math.max(0, Math.sin(T * 0.9) - 0.993) * 140
        at.set(s, p)
        s.querySelectorAll('.eye').forEach((e) =>
          pose(e, p.x, p.y, LID, Math.max(p.z, Math.min(0.8, b))),
        )
      })
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  } else {
    fly.style.display = 'none' // nobody leads the butterfly through the picture here
    scenes.forEach((t) => {
      Object.assign(t.s, { mouth: [...MOUTHS.smile] }, askedPose())
      t.draw()
    })
  }
  const stop = () => {
    ended.abort()
    scenes.forEach((t) => t.stop())
    if (label) label.remove()
    root.classList.remove('paused', 'calm')
  }
  return { toggleSky, togglePause: () => togglePause(), stop }
}
