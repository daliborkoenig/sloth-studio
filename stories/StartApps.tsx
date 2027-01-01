import { useEffect, useRef, type ReactNode } from 'react'
import { PauseButton } from '../src/components/Hero.tsx'
import { useRootState } from '../src/components/useRootState.ts'
import { watchBoxes } from '../src/scripts/page/boxes.ts'
import { startLoop } from '../src/scripts/page/loop.ts'
import { STILL } from '../src/scripts/sloth/poses.ts'
import type { Scene } from '../src/scripts/sloth/scene.ts'
import { startApps } from '../src/scripts/start.ts'

/**
 * Moves the sloths inside it without the first scene, which starts them on the page. They end with the story. The
 * button is there as on the page: on a slow computer they pause themselves.
 */
export const StartApps = ({ children }: { children: ReactNode }) => {
  const night = useRootState((root) => root.dataset.sky === 'night')
  const started = useRef<readonly Scene[]>([])
  const loop = useRef<ReturnType<typeof startLoop>>(null)
  useEffect(() => {
    const ended = new AbortController()
    const { signal } = ended
    // as on the page: for a visitor whose system asks for less motion nothing moves
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const { classList } = document.documentElement
    classList.toggle('calm', calm)
    const { scenes, parts } = startApps(signal, calm)
    started.current = scenes
    if (calm) {
      for (const scene of scenes) {
        scene.hold(STILL)
      }
    } else {
      loop.current = startLoop({
        parts,
        boxOf: watchBoxes(signal),
        signal,
        rest: () => 0,
        coarsen: (quality) => {
          for (const scene of scenes) {
            scene.coarsen(quality)
          }
        },
      })
    }
    return () => {
      ended.abort()
      classList.remove('calm')
    }
  }, [])
  useEffect(() => {
    for (const scene of started.current) {
      scene.shine(night)
    }
  }, [night])
  return (
    <>
      {children}
      <PauseButton onToggle={() => loop.current?.toggle()} />
    </>
  )
}
