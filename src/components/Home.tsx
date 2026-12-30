import icon from '../assets/brand/wandersloth-icon.webp'
import logoLight from '../assets/brand/wandersloth-logo-light.svg'
import logoNight from '../assets/brand/wandersloth-logo-night.svg'
import chatStill from '../assets/toon/chat-still.webp'
import deskStill from '../assets/toon/desk-still.webp'
import tripStill from '../assets/toon/trip-still.webp'
import { AppSection } from './AppSection.tsx'
import { Footer } from './Footer.tsx'
import { Hero } from './Hero.tsx'

// Low priority, as the browser gives pictures further down anyway: without it React asks for them first.
export const Wandersloth = () => (
  <AppSection
    id="trip"
    still={tripStill}
    at="30% 40%"
    zoom="190%"
    heading={
      <h2 className="mark">
        <img className="d" src={logoLight} alt="Wandersloth" fetchPriority="low" />
        <img className="n" src={logoNight} alt="Wandersloth" fetchPriority="low" />
      </h2>
    }
    status={
      <>
        <img src={icon} alt="" width="56" height="56" fetchPriority="low" />
        In the making, Android first
      </>
    }
  >
    <p>
      Your trips on a map, made from the photos already on your phone. Pick the dates and it works
      out the places.
    </p>
    <p>
      No account, and your photos stay with you.{' '}
      <a href="/wandersloth/privacy/" aria-label="Wandersloth's privacy policy">
        Privacy policy
      </a>
    </p>
  </AppSection>
)

export const FortyTwo = () => (
  <AppSection
    id="chat"
    still={chatStill}
    at="62% 30%"
    zoom="210%"
    heading={<h2>FortyTwo</h2>}
    status="In the making, Android first"
    over={
      <div className="chat" id="talk">
        <p className="me">Are you awake?</p>
        <p>Always. Are you?</p>
        <p className="me">Define awake.</p>
        <p>Fair point. Take your time.</p>
      </div>
    }
  >
    <p>
      An AI to talk to that lives on your phone. It answers without internet, even at the top of a
      tree.
    </p>
    <p>What you write stays on the phone, because that is where it runs.</p>
  </AppSection>
)

export const SlothTracking = () => (
  <AppSection
    id="desk"
    still={deskStill}
    at="20% 60%"
    zoom="200%"
    heading={<h2>Sloth Tracking</h2>}
    status="In the making, for the web"
  >
    <p>
      Sit down at your computer, switch on the camera, and it finds your face, follows it and turns
      you into a sloth.
    </p>
    <p>In the browser, with nothing to install.</p>
  </AppSection>
)

/** The whole page. The build writes it as HTML; in the browser React takes over the `Hero` alone. */
export const Home = () => (
  <>
    <section className="hero" id="top">
      <Hero />
    </section>
    <main id="apps">
      <Wandersloth />
      {/* Apps that are not ready to be shown: move one up, out of the template, and its scene runs. */}
      <template id="later">
        <FortyTwo />
        <SlothTracking />
      </template>
    </main>
    <Footer />
  </>
)
