import { renderToString } from 'react-dom/server'
import { Home } from '../components/Home.tsx'
import { SCENES } from './scenes.ts'
import { PLACES } from './sky/places.ts'
import { openSky, sunTurn } from './sky/visitor.ts'

/** Where the finished page goes in `index.html`, and in its head what chooses the scene and day or night before the first paint. */
const [PLACE, SKY] = ['<!--home-->', '/*sky*/']

/** Puts the finished page into `index.html`: `npm run build` once, the development server on every load. */
export const withHome = (frame: string) => {
  for (const place of [PLACE, SKY]) {
    if (!frame.includes(place)) {
      throw new Error(`index.html has no ${place}`)
    }
  }
  return frame
    .replace(PLACE, () => renderToString(<Home />))
    .replace(
      SKY,
      () => `;(${String(openSky)})('${PLACES}', ${String(sunTurn)}, ${JSON.stringify(SCENES)})`,
    )
}
