import preview from '../../.storybook/preview.tsx'
import { PauseButton } from '../../src/components/Hero.tsx'
import { onPicture } from '../on-picture.tsx'

const { classList } = document.documentElement

const meta = preview.meta({
  title: 'Components/Pause button',
  decorators: [onPicture],
  render: () => (
    <PauseButton
      onToggle={() => {
        classList.toggle('paused')
      }}
    />
  ),
  beforeEach: () => () => {
    classList.remove('paused')
  },
})

export const Default = meta.story()

export const Paused = meta.story({
  // not in beforeEach: that runs again when the toolbar changes, and would undo a click
  play: () => {
    classList.add('paused')
  },
})
