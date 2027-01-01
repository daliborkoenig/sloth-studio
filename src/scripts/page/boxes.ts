/**
 * Where elements are on the screen. Asked anew only after a scroll, or when the window or the page has another size: water and
 * fireflies always move, so every question makes the browser work out the styles of the whole page once more.
 */
export const watchBoxes = (signal: AbortSignal) => {
  const known = new Map<Element, DOMRect>()
  const forget = () => {
    known.clear()
  }
  addEventListener('scroll', forget, { passive: true, signal })
  addEventListener('resize', forget, { signal })
  const sized = new ResizeObserver(forget)
  sized.observe(document.body)
  signal.addEventListener('abort', () => {
    sized.disconnect()
  })
  return (element: Element) => {
    const box = known.get(element) ?? element.getBoundingClientRect()
    known.set(element, box)
    return box
  }
}
