import { useEffect, useRef } from 'react'
import heroStill from '../assets/toon/hero-still.webp'
import { start } from '../scripts/start.ts'
import { Header } from './Header.tsx'
import { SlothScene } from './SlothScene.tsx'
import { useRootState } from './useRootState.ts'

export const PauseButton = ({ onToggle }: { onToggle: () => void }) => {
  const paused = useRootState((root) => root.classList.contains('paused'))
  const calm = useRootState((root) => root.classList.contains('calm'))
  // where nothing moves there is nothing to pause
  if (calm) {
    return null
  }
  return (
    <button id="pause" className="pill corner" type="button" onClick={onToggle}>
      {paused ? 'Play animation' : 'Pause animation'}
    </button>
  )
}

const Sky = () => (
  <>
    <div className="wood" />
    <div className="wood n" />
    <div className="sky">
      <div className="orbit">
        <div className="open">
          <div className="stars" />
          <div className="sun" />
          <div className="moon">
            <i />
          </div>
        </div>
        <div className="mist" />
      </div>
    </div>
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <clipPath id="lit" clipPathUnits="objectBoundingBox">
        <path d="M.5 0A.5 .5 0 0 1 .5 1A.5 .5 0 0 1 .5 0Z" />
      </clipPath>
    </svg>
    <div className="veil" />
    <div className="glow" aria-hidden="true" />
  </>
)

const Butterfly = () => (
  <svg id="fly" viewBox="-50 -50 100 100" aria-hidden="true">
    <g className="wing wl">
      <path fill="#F0803C" d="M-2 0C-12 -40 -46 -44 -45 -16C-44 2 -22 8 -2 4Z" />
      <path fill="#F6A65B" d="M-2 5C-22 8 -36 20 -27 34C-17 42 -4 24 -2 8Z" />
      <circle cx="-29" cy="-18" r="6" fill="#FFF1D6" />
    </g>
    <g className="wing wr">
      <path fill="#F0803C" d="M2 0C12 -40 46 -44 45 -16C44 2 22 8 2 4Z" />
      <path fill="#F6A65B" d="M2 5C22 8 36 20 27 34C17 42 4 24 2 8Z" />
      <circle cx="29" cy="-18" r="6" fill="#FFF1D6" />
    </g>
    <path
      d="M0 -14V26M0 -14Q-3 -26 -11 -31M0 -14Q3 -26 11 -31"
      stroke="#3A1B12"
      strokeWidth="5"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
)

/**
 * The inside of the first scene, the only part of the page React takes over in the browser. It starts
 * everything that moves, in the sections further down too, and never draws a frame itself.
 */
export const Hero = () => {
  const page = useRef<ReturnType<typeof start>>(null)
  useEffect(() => {
    try {
      page.current = start()
    } catch (error) {
      // an error thrown here would make React take the whole scene away: show the still page instead
      reportError(error)
      noScripts()
    }
    return () => {
      page.current?.stop()
      page.current = null
    }
  }, [])
  return (
    <>
      <Sky />
      <Header onToggleSky={() => page.current?.toggleSky()} />
      <div className="say">
        <h1>Small apps, made slowly.</h1>
        <p>The first one is on its way, and nobody is rushing it.</p>
        <a className="cta" href="#apps">
          See what&apos;s coming
        </a>
      </div>
      <SlothScene id="hero" still={heroStill} />
      <PauseButton onToggle={() => page.current?.togglePause()} />
      <Butterfly />
    </>
  )
}
