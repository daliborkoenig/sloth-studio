import chat from '../../assets/toon/chat.webp'
import desk from '../../assets/toon/desk.webp'
import hero from '../../assets/toon/hero.webp'
import trip from '../../assets/toon/trip.webp'
import type { Filter, Rig } from './types.ts'

const NIGHT: Filter = [0.74, 0.8, -6]

/** Fills the stage with a painting 1360 x 768; what is too much is cut off at each side by its share. */
const cover =
  (left: number, top: number, zoom: number): Rig['fit'] =>
  ({ width, height }) => {
    const scale = Math.max(width / 1360, height / 768) * zoom
    return {
      x: (width - 1360 * scale) * left,
      y: (height - 768 * scale) * top,
      width: 1360 * scale,
      height: 768 * scale,
    }
  }

/**
 * On his branch in the first scene. The branch belongs to the great tree (`.tree` in sloth.css), and he is fitted to it:
 * the middle of his belly, 1890 350, lies at 1322 939 on the picture of the tree, which is 2040 wide there.
 */
export const HERO: Rig = {
  picture: hero,
  size: [3770, 688],
  at: [1440, -110, 930, 800],
  rim: 0.28,
  outline:
    '1553 153,1585 66,1627 18,1686 -10,1751 -15,1775 -28,1872 8,1927 47,1964 89,2064 93,2151 128,2212 183,2255 250,2276 321,2278 390,2262 426,2218 415,2210 517,2200 554,2160 559,2128 532,2111 390,2039 372,2000 426,1970 499,1950 529,1900 525,1878 492,1874 436,1889 375,1820 378,1720 360,1640 327,1606 307,1600 370,1590 428,1550 435,1520 401,1505 338,1519 260,1558 217',
  night: NIGHT,
  head: [1753, 188, 170, 170],
  nose: [1733, 231, 70, 70],
  back: [2125, 194, 150, 90],
  paws: [
    { at: [1555, 368, 60, 70], swings: 7 },
    { at: [1925, 466, 60, 75], swings: 7 },
    { at: [2165, 504, 50, 60], swings: 6 },
  ],
  eyes: [
    { at: [1658, 157], radius: 26, turn: 13.5 },
    { at: [1826, 186], radius: 26, turn: 13.5 },
  ],
  mouth: { at: [1727, 264], scale: 0.73, turn: 10 },
  letters: [1555, 59],
  fit: ({ x, y, width }) => {
    const dot = width / 2040
    const scale = 0.5584 * dot
    return {
      x: x + 1322 * dot - 1890 * scale,
      y: y + 939 * dot - 350 * scale,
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
