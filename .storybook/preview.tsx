import { definePreview } from '@storybook/react-vite'
import '../src/styles/home.css'
import '../tests/scripts/head.ts'

// what draws the sloth runs once, and new code would leave his place empty: load it again
import.meta.hot?.on('vite:beforeUpdate', () => {
  location.reload()
})

export default definePreview({
  addons: [],
  parameters: { layout: 'fullscreen' },
  globalTypes: {
    sky: {
      description: 'Day or night',
      toolbar: {
        dynamicTitle: true,
        items: [
          { value: 'day', title: 'Day', icon: 'sun' },
          { value: 'night', title: 'Night', icon: 'moon' },
        ],
      },
    },
  },
  initialGlobals: { sky: 'day' },
  // before a story is drawn, and again when the toolbar changes
  beforeEach: ({ globals }) => {
    const { classList, dataset } = document.documentElement
    // what the head of the page says: the scripts run, and both forests are there, which the sky fetches when they first show
    classList.add('js', 'dawn', 'dusk')
    const sky = globals.sky === 'night' ? 'night' : 'day'
    // the first scene asks the address before the clock
    const address = new URL(location.href)
    address.searchParams.set('sky', sky)
    history.replaceState(null, '', address)
    if (dataset.sky !== sky) {
      // where the page runs, by its own switch: then the light on the sloth changes at once
      document.getElementById('sky')?.click()
      dataset.sky = sky
    }
  },
})
