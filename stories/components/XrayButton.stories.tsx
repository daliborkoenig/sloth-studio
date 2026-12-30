import preview from '../../.storybook/preview.tsx'
import { XrayButton } from '../../src/components/Hero.tsx'
import { onPicture } from '../on-picture.tsx'

const { dataset } = document.documentElement

const meta = preview.meta({
  title: 'Components/X-ray button',
  decorators: [onPicture],
  render: () => (
    <XrayButton
      onToggle={() => {
        dataset.xray = dataset.xray === 'on' ? 'off' : 'on'
      }}
    />
  ),
  beforeEach: () => {
    dataset.xray = 'off'
    return () => {
      delete dataset.xray
    }
  },
})

export const Default = meta.story()

export const On = meta.story({
  play: () => {
    dataset.xray = 'on'
  },
})
