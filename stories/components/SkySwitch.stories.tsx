import preview from '../../.storybook/preview.tsx'
import { SkySwitch } from '../../src/components/Header.tsx'
import { onPicture } from '../on-picture.tsx'
import { toggleSky } from '../toggle-sky.ts'

const meta = preview.meta({
  title: 'Components/Day and night switch',
  decorators: [onPicture],
  render: () => (
    <nav className="pill" style={{ position: 'absolute', margin: 'var(--space-200)' }}>
      <SkySwitch onToggle={toggleSky} />
    </nav>
  ),
})

export const Default = meta.story()
