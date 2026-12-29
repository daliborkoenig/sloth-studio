import preview from '../../.storybook/preview.tsx'
import { FortyTwo, SlothTracking, Wandersloth } from '../../src/components/Home.tsx'
import { StartApps } from '../StartApps.tsx'

const meta = preview.meta({
  title: 'Components/App section',
  decorators: [
    (Story) => (
      <StartApps>
        <main>
          <Story />
        </main>
      </StartApps>
    ),
  ],
})

export const WanderslothApp = meta.story({ render: () => <Wandersloth /> })

/** Not shown on the page yet. */
export const FortyTwoApp = meta.story({ render: () => <FortyTwo /> })

/** Not shown on the page yet. */
export const SlothTrackingApp = meta.story({ render: () => <SlothTracking /> })
