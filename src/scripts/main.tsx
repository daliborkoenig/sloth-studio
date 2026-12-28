import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { Hero } from '../components/Hero.tsx'

const hero = document.getElementById('top')
if (!hero) {
  throw new Error('The page has no first scene (#top): it was not written by the build.')
}
hydrateRoot(
  hero,
  <StrictMode>
    <Hero />
  </StrictMode>,
)
