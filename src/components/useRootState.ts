import { useSyncExternalStore } from 'react'

const subscribe = (changed: () => void) => {
  const observer = new MutationObserver(changed)
  observer.observe(document.documentElement, {
    attributeFilter: ['class', 'data-sky', 'data-xray'],
  })
  return () => {
    observer.disconnect()
  }
}

/**
 * Reads the page's state from `<html>`, where the styles and the scenes read it too: the running
 * clock and the slow-computer guard change it without a click. The built HTML has the answer `false`.
 */
export const useRootState = (read: (root: HTMLElement) => boolean) =>
  useSyncExternalStore(
    subscribe,
    () => read(document.documentElement),
    () => false,
  )
