import type { ComponentType } from 'react'

/** The ground of the first scene: the pills have the colour of the page, and could not be seen on it. */
export const onPicture = (Story: ComponentType) => (
  <div
    style={{
      position: 'relative',
      minHeight: 'var(--space-1000)',
      background: 'var(--color-picture)',
    }}
  >
    <Story />
  </div>
)
