/** How fine he is drawn: 1 is as fine as the screen shows it. */
export type Quality = 1 | 0.7 | 0.5

/**
 * Watches how fast the pictures come. Twice too slow in a row, each time for 0.7 seconds, and a slow
 * computer gets a coarser picture; if even the coarsest stutters, the animation is to pause.
 */
export const watchSpeed = (born: number) => {
  let quality: Quality = 1
  let slow = 0
  let from = 0
  let pictures = 0
  return (now: number, last: number): Quality | 'pause' | undefined => {
    // while the page loads and after a long gap the pictures say nothing about the computer
    if (now - born < 2500 || now - last > 1500) {
      from = now
      pictures = 0
      slow = 0
      return undefined
    }
    pictures += 1
    if (now - from < 700 || pictures < 4) {
      return undefined
    }
    const gap = (now - from) / pictures
    from = now
    pictures = 0
    slow = gap > (quality === 0.5 ? 110 : 40) ? slow + 1 : 0
    if (slow < 2) {
      return undefined
    }
    slow = 0
    if (quality === 0.5) {
      return 'pause'
    }
    quality = quality === 1 ? 0.7 : 0.5
    return quality
  }
}
