import preview from '../../.storybook/preview.tsx'
import { Header } from '../../src/components/Header.tsx'
import { onPicture } from '../on-picture.tsx'
import { toggleSky } from '../toggle-sky.ts'

const meta = preview.meta({
  title: 'Components/Header',
  render: () => <Header onToggleSky={toggleSky} />,
  decorators: [onPicture],
})

export const Default = meta.story()
