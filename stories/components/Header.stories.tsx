import { useEffect } from 'react'
import preview from '../../.storybook/preview.tsx'
import { Header } from '../../src/components/Header.tsx'
import { find } from '../../src/scripts/find.ts'
import { createLogo } from '../../src/scripts/logo.ts'
import { onPicture } from '../on-picture.tsx'
import { toggleSky } from '../toggle-sky.ts'

/** The page's script draws the eyes into the name. */
const HeaderWithEyes = () => {
  useEffect(() => {
    const ended = new AbortController()
    createLogo(find(document, '.brand', HTMLElement), ended.signal)
    return () => {
      ended.abort()
    }
  }, [])
  return <Header onToggleSky={toggleSky} />
}

const meta = preview.meta({
  title: 'Components/Header',
  render: () => <HeaderWithEyes />,
  decorators: [onPicture],
})

export const Default = meta.story()
