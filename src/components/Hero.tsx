import { useEffect, useRef, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import heroStill from '../assets/toon/hero-still.webp'
import { start } from '../scripts/start.ts'
import { Header } from './Header.tsx'
import { SlothScene } from './SlothScene.tsx'
import { useRootState } from './useRootState.ts'

/** Turns the page into its own blueprint and back. */
export const XrayButton = ({ onToggle }: { onToggle: () => void }) => {
  const isOn = useRootState((root) => root.dataset.xray === 'on')
  return (
    <button className={isOn ? 'tool on' : 'tool'} type="button" onClick={onToggle}>
      {isOn ? 'Back to the page' : 'How this page works'}
    </button>
  )
}

export const PauseButton = ({ onToggle }: { onToggle: () => void }) => {
  const paused = useRootState((root) => root.classList.contains('paused'))
  const calm = useRootState((root) => root.classList.contains('calm'))
  // where nothing moves there is nothing to pause
  if (calm) {
    return null
  }
  return (
    <button
      id="pause"
      className="tool"
      type="button"
      aria-label={paused ? 'Play animation' : 'Pause animation'}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path
          d={
            paused
              ? 'M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5Z'
              : 'M6 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z'
          }
        />
      </svg>
      Animation
    </button>
  )
}

/** From where on it is there when the sky is covered, how high over the hills and how wide, as parts of the sky, where, and how long it takes. */
const CLOUDS = [
  [0.25, 0.62, 0.44, 42, 340],
  [0.4, 0.84, 0.58, 4, 420],
  [0.5, 0.45, 0.32, 60, 300],
  [0.6, 0.74, 0.5, 84, 380],
  [0.7, 0.96, 0.64, 20, 460],
] as const

type Cloud = CSSProperties & Record<'--from' | '--high' | '--wide' | '--at' | '--takes', string>

const Clouds = () =>
  CLOUDS.map(([from, high, wide, at, takes]) => {
    const style: Cloud = {
      '--from': String(from),
      '--high': String(high),
      '--wide': String(wide),
      '--at': String(at),
      '--takes': `${String(takes)}s`,
    }
    return <i key={from} className="cloud" style={style} />
  })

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
            <svg viewBox="0 0 1 1" aria-hidden="true">
              <g mask="url(#lit)">
                <circle cx=".5" cy=".5" r=".5" />
                <image className="moon-face" width="1" height="1" />
              </g>
            </svg>
          </div>
        </div>
        <div className="open clouds">
          <Clouds />
        </div>
        <div className="mist" />
      </div>
      <div className="water">
        <i />
        <i />
      </div>
    </div>
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <mask id="lit" maskContentUnits="objectBoundingBox" fill="#fff">
        <circle cx=".5" cy=".5" r=".5" />
      </mask>
    </svg>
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
  // no X-ray until he is drawn, and none where he cannot be or where there is no room for it
  const isOffered = useRootState((root) => root.dataset.xray !== undefined)
  // the end of the page is written by the build, and React does not take it over
  const end = isOffered ? document.getElementById('end') : null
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
          See what I&apos;m working on
        </a>
      </div>
      <SlothScene id="hero" still={heroStill} seat="tree" />
      <div className="tools">
        <PauseButton onToggle={() => page.current?.togglePause()} />
      </div>
      <Butterfly />
      {end && createPortal(<XrayButton onToggle={() => page.current?.toggleXray()} />, end)}
    </>
  )
}
