// The words of the blueprint. Every number in them is worked out or read when it is shown.
import linesLogo from '../../assets/brand/wandersloth-logo-lines.svg'
import { FOLLOWS, LANDS } from '../page/butterfly.ts'
import type { Seen } from '../sky/astronomy.ts'
import type { Shown } from '../sky/sky.ts'
import { ASLEEP, PACE, TIRED } from '../sloth/moods.ts'
import type { Light } from '../sloth/types.ts'
import { isInPicture } from './air.ts'
import { apartIn, percent } from './moon.ts'

/** One swing takes so many seconds. */
const swing = (pace: number) => ((2 * Math.PI) / pace).toFixed(1)
const seconds = (milliseconds: number) => String(milliseconds / 1000)
const round = (degrees: number) => (((degrees % 360) + 360) % 360).toFixed(1)
const whole = (value: number) => Math.floor(value).toLocaleString('en-GB')

/** The time of each paw, from left to right. */
export const PAWS = PACE.paws.map((pace) => `${swing(pace)} s`)
/** At the butterfly, which is there after four times the time in which it comes two thirds of the way. */
export const FLIES = [
  'the butterfly follows too,',
  `${String(Math.round(4 * FOLLOWS))} s behind your mouse`,
] as const
/** The bar of waiting ends after so many milliseconds. */
export const WAITING = 12_000

const at = (milliseconds: number, text = seconds(milliseconds)) =>
  `<i style="left:${String((milliseconds / WAITING) * 100)}%">${text}</i>`

/** `data-at`: the note has an arrow, to the place of that name. */
export const notes = (stars: number) => `
<div class="note left n-stars" data-at="stars"><b>real stars!</b><br>${whole(stars)} of them. they turn with the hour and with the season.</div>
<div class="note left n-sun"><b>the sun:</b> <span class="sun-height"></span><br><span class="one-line">280.46 + 0.98565 × <span class="days"></span></span><br>→ <span class="sun-round"></span>° round its year</div>
<div class="note left n-eyes" data-at="eyes"><b>he watches your mouse</b><br>eyes: ${String(PACE.eyes)} s, they go first.<br>head: ${String(PACE.head)} s, ${String(Math.round(PACE.head / PACE.eyes))} times slower.<svg class="draw" width="150" height="44" viewBox="0 0 150 44" aria-hidden="true"><path class="gold" d="M2 40C10 12 22 6 50 5S110 4 148 5"/><path d="M2 40C30 24 60 14 148 9"/></svg></div>
<div class="note left n-wait" data-at="wait"><b>nobody moves?</b><br>nose, yawn, asleep.<span class="bar" aria-hidden="true"><em></em>${at(LANDS, `${seconds(LANDS)} s`)}${at(TIRED)}${at(ASLEEP)}</span></div>
<div class="note right n-moon"><svg class="draw as-seen" width="50" height="50" viewBox="-23 -23 46 46" aria-hidden="true"></svg><b>the real moon</b><br><span class="one-line">(1 − cos <span class="angle"></span>°) ÷ 2</span><br>= <span class="lit-share"></span> % lit</div>
<div class="note right n-light" data-at="light"><b>light from here</b><br><span class="lamp"></span></div>
<div class="note right n-bend" data-at="bend"><b>one flat painting!</b><br>no 3D. six soft pulls, each fades by <span class="one-line">e<sup>−d²÷2</sup></span><svg class="draw" width="180" height="76" viewBox="0 0 180 76" aria-hidden="true"><path class="cloth thin"/></svg></div>
<div class="note right n-breath" data-at="breath"><b>he breathes</b><br>every ${swing(PACE.breath)} s, asleep ${swing(PACE.breathAsleep)}<svg class="draw" width="150" height="40" viewBox="0 0 150 40" aria-hidden="true"><path class="wave"/><circle class="live bob" cx="75" cy="20" r="5.5"/></svg></div>`

export const foldOut = `
<div><h2>the whole sky around him</h2><p>pull the sun! solid line: over the forest. dashed: under it.</p><svg class="draw dome" viewBox="0 0 760 590" aria-hidden="true"></svg></div>
<div><h2>why the moon looks like this</h2><svg class="draw above" viewBox="0 0 520 280" aria-hidden="true"></svg><p>the sun lights one half of it. from here you see a part of that half.</p><p>moon: 218.316 + 13.17640 × <span class="days"></span> + six smaller waves → <span class="moon-round"></span>° round its month</p><p>checked against NASA: the sun is right to 0.02°, the moon to 0.4°.</p></div>`

export const slider = `
<label for="hour">time of day</label><input id="hour" type="range" min="0" max="1435" step="5" aria-label="Time of day"><output for="hour"></output>`

export const overMap = 'same code, another painting. three pulls here: head, nose, back.'
export const underName = 'plum, because nothing on a map is plum'
export const nameInLines = `<img class="lines" src="${linesLogo}" alt="Wandersloth">`

export const plate = `
<div>Sloth Studio, the first page</div><div><small>drawn by</small>one person, one sloth</div><div><small>scale</small>1 : 1</div><div><small>date</small><span class="date"></span></div><div><small>hurry</small>none</div>`

const sunHeight = ({ sun }: Seen) => {
  const height = `${String(Math.abs(Math.round(sun.height)))}°`
  if (sun.height < 0) {
    return `${height} down`
  }
  if (!sun.ahead) {
    return `${height} up, behind you`
  }
  return isInPicture(sun) || sun.height < 17 ? `${height} up` : `${height} up, too high`
}

/** What the notes say about the moment that is shown, by the class of the place it stands in. */
export const wordsFor = ({ time, dark, seen }: Shown, { power }: Light) => {
  const lamp = dark ? seen.moon : seen.sun
  return {
    'sun-height': sunHeight(seen),
    days: whole(seen.day),
    'sun-round': round(seen.sunLongitude),
    'moon-round': round(seen.moonLongitude),
    angle: String(Math.round(apartIn(seen))),
    'lit-share': percent(seen.lit),
    lamp:
      power > 0
        ? `the ${dark ? 'moon' : 'sun'}, ${String(Math.round(lamp.height))}° up`
        : 'nothing now, the moon is down',
    date: new Date(time).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  }
}

export const clockTime = (time: number) =>
  new Date(time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
