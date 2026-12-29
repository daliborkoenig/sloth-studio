import chat from '../../assets/toon/chat.webp'
import desk from '../../assets/toon/desk.webp'
import hero from '../../assets/toon/hero.webp'
import trip from '../../assets/toon/trip.webp'
import type { Filter, Rig } from './types.ts'

const NIGHT: Filter = [0.74, 0.8, -6]

/** Fills the stage with a painting 1360 x 768; what is too much is cut off at each side by its share. */
const cover =
  (left: number, top: number, zoom: number): Rig['fit'] =>
  (width, height) => {
    const scale = Math.max(width / 1360, height / 768) * zoom
    return {
      x: (width - 1360 * scale) * left,
      y: (height - 768 * scale) * top,
      width: 1360 * scale,
      height: 768 * scale,
    }
  }

/** On his branch in the first scene. */
export const HERO: Rig = {
  picture: hero,
  size: [3770, 688],
  outline:
    '1528 240,1540 150,1570 95,1620 55,1680 35,1700 18,1800 30,1860 54,1905 85,2000 67,2090 80,2160 118,2215 172,2250 235,2265 300,2256 338,2212 338,2210 440,2200 480,2160 494,2128 475,2105 338,2033 338,2000 400,1970 480,1950 515,1900 523,1878 495,1874 440,1888 375,1820 395,1720 401,1640 387,1605 375,1600 440,1590 500,1550 517,1520 490,1505 430,1515 350,1545 300',
  night: NIGHT,
  head: [1725, 228, 170, 170],
  nose: [1715, 273, 70, 70],
  back: [2080, 148, 150, 90],
  paws: [
    { at: [1555, 448, 60, 70], swings: 7 },
    { at: [1925, 458, 60, 75], swings: 7 },
    { at: [2165, 438, 50, 60], swings: 6 },
  ],
  eyes: [
    { at: [1629, 220], radius: 26 },
    { at: [1794, 209], radius: 26 },
  ],
  mouth: { at: [1716, 306], scale: 0.73, turn: -3.5 },
  letters: [1510, 150],
  // In the middle of every screen, as large as fits under the words, but never so small that the branch ends on the
  // screen: he is 770 wide, from his hair at 16 to his claws at 528 (#hero .still in sloth.css repeats this).
  fit: (width, height, above) => {
    const top = above + 14
    const room = height - top - 28
    const scale = Math.max(width / 3770, Math.min((width * 0.96) / 770, Math.max(150, room) / 512))
    return {
      x: width / 2 - 1885 * scale,
      y: top + Math.max(0, room - 512 * scale) * 0.45 - 16 * scale,
      width: 3770 * scale,
      height: 688 * scale,
    }
  },
}

/** FortyTwo: he talks to his phone. */
export const CHAT: Rig = {
  picture: chat,
  size: [1360, 768],
  outline:
    '218 300,222 250,240 190,300 125,340 90,410 88,490 106,545 150,592 262,625 238,668 290,660 355,745 350,742 235,765 217,800 258,816 320,805 382,835 405,890 366,950 360,1010 388,1052 466,1100 449,1108 490,1080 547,1030 573,990 552,918 490,865 582,885 627,930 640,880 717,850 725,800 690,750 632,640 613,540 586,420 537,335 463,250 387',
  night: NIGHT,
  head: [410, 240, 130, 130],
  nose: [480, 262, 50, 50],
  back: [740, 470, 130, 70],
  paws: [
    { at: [870, 680, 60, 50], swings: 5 },
    { at: [1070, 500, 60, 60], swings: 5 },
  ],
  eyes: [
    { at: [381, 258], radius: 25, turn: -22 },
    { at: [513, 196], radius: 23, turn: -22 },
  ],
  mouth: { at: [497, 290], scale: 0.68, turn: -24 },
  fit: cover(0, 0.5, 1.02),
}

/** Sloth Tracking: he sits at his computer. */
export const DESK: Rig = {
  picture: desk,
  size: [1360, 768],
  outline:
    '288 340,300 245,340 190,405 143,500 150,560 170,598 220,613 330,600 375,572 410,600 470,670 518,688 555,620 558,555 545,540 572,480 590,363 597,365 625,435 630,435 768,360 768,355 702,240 672,203 590,210 480,270 390',
  night: NIGHT,
  head: [480, 290, 130, 130],
  nose: [500, 335, 50, 50],
  back: [330, 500, 90, 110],
  paws: [{ at: [520, 560, 46, 34], swings: 4 }],
  eyes: [
    { at: [425, 304], radius: 22 },
    { at: [552, 287], radius: 21 },
  ],
  mouth: { at: [500, 368], scale: 0.575, turn: -8 },
  fit: cover(0.5, 1, 1),
}

/** Wandersloth: he reads a map. */
export const TRIP: Rig = {
  picture: trip,
  size: [1360, 768],
  outline:
    '362 255,375 200,415 140,480 90,520 63,560 73,640 62,750 92,850 66,920 60,1010 78,1100 123,1160 183,1195 246,1250 265,1270 320,1262 355,1190 364,1110 350,1076 365,1074 440,1030 512,960 562,920 567,855 538,850 480,880 418,845 392,800 440,720 463,600 467,500 460,440 442,425 480,360 491,300 467,256 400,268 335,310 290',
  night: [0.8, 0.85, 0],
  head: [610, 270, 170, 140],
  nose: [597, 350, 64, 64],
  back: [1000, 210, 150, 100],
  paws: [],
  eyes: [
    { at: [481, 304], radius: 31 },
    { at: [685, 270], radius: 32 },
  ],
  mouth: { at: [605, 398], scale: 0.86, turn: -7 },
  fit: cover(0.5, 0.6, 1.01),
}
