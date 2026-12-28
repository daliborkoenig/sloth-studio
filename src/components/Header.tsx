import { useRootState } from './useRootState.ts'

// The name with the living eyes is drawn over this by the page's script, so React does not own it.
const NAME = { __html: '<b>sloth studio</b>' }

const SkySwitch = ({ onToggle }: { onToggle: () => void }) => {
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
      <i>
        <b />
      </i>
    </button>
  )
}

export const Header = ({ onToggleSky }: { onToggleSky: () => void }) => (
  <header>
    <a className="brand" href="#top" aria-label="Sloth Studio" dangerouslySetInnerHTML={NAME} />
    <nav className="pill">
      <a href="#apps">Apps</a>
      <a href="mailto:privacy@slothstudio.app">Contact</a>
      <SkySwitch onToggle={onToggleSky} />
    </nav>
  </header>
)
