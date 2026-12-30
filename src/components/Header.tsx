import logoDay from '../assets/brand/sloth-studio-logo-day.svg'
import logoNight from '../assets/brand/sloth-studio-logo-night.svg'
import logoLines from '../assets/brand/sloth-studio-logo-light.svg'
import { useRootState } from './useRootState.ts'

/** The sky over the forest in small: the sun sinks, the moon rises as it looks tonight, and the forest slides on. */
const Dial = () => (
  <svg viewBox="0 0 92 44" aria-hidden="true">
    <rect className="dial-air" width="92" height="44" />
    <g className="specks">
      <circle cx="13" cy="12" r="1" />
      <circle cx="25" cy="7" r=".8" />
      <circle cx="34" cy="17" r="1.1" />
      <circle cx="20" cy="22" r=".8" />
      <circle cx="45" cy="9" r=".9" />
    </g>
    <g className="dial-turn">
      <circle className="halo" cx="46" cy="18" r="40" />
      <circle className="halo" cx="46" cy="18" r="30" />
      <circle className="halo" cx="46" cy="18" r="21" />
      <circle className="dial-sun" cx="46" cy="18" r="14" />
      <g className="dial-moon">
        <circle className="dial-dark" cx="46" cy="18" r="14" />
        <circle className="dial-lit" cx="46" cy="18" r="14" />
      </g>
    </g>
    <path
      className="far"
      d="M-4 44V37Q6 32 14 35Q24 29 34 33Q44 27 54 29Q62 20 72 24Q82 15 94 20Q108 14 118 24Q132 30 142 31Q154 29 164 33V46H-4Z"
    />
    <path
      className="near"
      d="M-4 44V41Q8 37 20 40Q34 36 46 38Q54 32 60 34Q64 26 72 29Q78 20 88 26Q96 22 104 31Q114 28 120 36Q132 36 146 37Q160 36 176 39V48H-4Z"
    />
  </svg>
)

export const SkySwitch = ({ onToggle }: { onToggle: () => void }) => {
  const night = useRootState((root) => root.dataset.sky === 'night')
  return (
    <button
      id="sky"
      type="button"
      role="switch"
      aria-checked={night}
      aria-label="Night"
      onClick={onToggle}
    >
      <Dial />
    </button>
  )
}

export const Header = ({ onToggleSky }: { onToggleSky: () => void }) => (
  <header>
    <a className="brand" href="#top">
      {/* low, or React asks for both before the first scene */}
      <img
        className="d"
        src={logoDay}
        alt="Sloth Studio"
        width="410"
        height="164"
        fetchPriority="low"
      />
      <img
        className="n"
        src={logoNight}
        alt="Sloth Studio"
        width="410"
        height="164"
        fetchPriority="low"
      />
      {/* for the page as a blueprint, fetched when it is shown */}
      <img
        className="lines"
        src={logoLines}
        alt="Sloth Studio"
        width="410"
        height="164"
        loading="lazy"
      />
    </a>
    <SkySwitch onToggle={onToggleSky} />
  </header>
)
