import preview from '../../.storybook/preview.tsx'
import chatStill from '../../src/assets/toon/chat-still.webp'
import { SlothScene } from '../../src/components/SlothScene.tsx'
import { StartApps } from '../StartApps.tsx'

const meta = preview.meta({
  title: 'Sloth',
  render: () => (
    <div className="pic">
      <SlothScene id="chat" still={chatStill} />
    </div>
  ),
})

export const Alive = meta.story({
  decorators: [
    (Story) => (
      <StartApps>
        <Story />
      </StartApps>
    ),
  ],
})

/** Without scripts, or where he cannot be drawn. */
export const StillPicture = meta.story({
  play: ({ canvasElement }) => {
    still(canvasElement)
  },
})
