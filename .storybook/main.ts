import { defineMain } from '@storybook/react-vite/node'
import type { Channel } from 'storybook/internal/channels'
import { REQUEST_WHATS_NEW_DATA } from 'storybook/internal/core-events'

// `disableWhatsNewNotifications` only hides the news, after they were fetched. The type of the settings lacks this hook.
const noNews = {
  experimental_serverChannel: (channel: Channel) => {
    channel.removeAllListeners(REQUEST_WHATS_NEW_DATA)
    return channel
  },
}

export default defineMain({
  framework: '@storybook/react-vite',
  stories: ['../stories/**/*.stories.tsx'],
  storySorts: [{ order: ['Design tokens', 'Components', 'Sloth', 'First scene'] }],
  // it reports nothing to anyone, and `--no-version-updates` in package.json keeps it from asking for a newer version
  core: { disableTelemetry: true },
  ...noNews,
  // the ground is the page's own, by day and by night; no box with advice on publishing
  features: {
    backgrounds: false,
    sidebarOnboardingChecklist: false,
    menuOnboardingChecklist: false,
  },
})
