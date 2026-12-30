import logo from '../assets/brand/sloth-studio-logo-light.svg'

/** The page ends on the floor of the forest. `#end`: here `Hero` puts the X-ray button. */
export const Footer = () => (
  <footer>
    <div className="foot">
      <img src={logo} alt="Sloth Studio" width="410" height="164" loading="lazy" />
      <p>A studio of one person.</p>
      <a href="mailto:privacy@slothstudio.app">privacy@slothstudio.app</a>
      <div id="end" />
    </div>
  </footer>
)
