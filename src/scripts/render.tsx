import { renderToString } from 'react-dom/server'
import { Home } from '../components/Home.tsx'

/** Where the finished page goes in `index.html`. */
export const PLACE = '<!--home-->'

/** Puts the finished page into `index.html`: `npm run build` once, the development server on every load. */
export const withHome = (frame: string) => {
  if (!frame.includes(PLACE)) {
    throw new Error(`index.html has no ${PLACE}`)
  }
  return frame.replace(PLACE, () => renderToString(<Home />))
}
