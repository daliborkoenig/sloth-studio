import path from 'node:path'
import react from '@vitejs/plugin-react'
import { isRunnableDevEnvironment, runnerImport, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const at = (file: string) => path.join(import.meta.dirname, file)

// every picture stays a file of its own, in the build and in the finished HTML
const assetsInlineLimit = 0

type Render = typeof import('./src/scripts/render.tsx')

/** Writes the finished home page into index.html: in the build once, in development on every load. */
const finishedHome = (): Plugin => ({
  name: 'finished-home',
  transformIndexHtml: {
    // before Vite looks for the addresses of pictures, so that it treats those in the finished page like any other
    order: 'pre',
    handler: async (html, { path: page, server }) => {
      if (page !== '/index.html') {
        return html
      }
      const development = server?.environments.ssr
      if (development && isRunnableDevEnvironment(development)) {
        const { withHome } = await development.runner.import<Render>('/scripts/render.tsx')
        return withHome(html)
      }
      const { module } = await runnerImport<Render>(at('src/scripts/render.tsx'), {
        configFile: false,
        root: at('src'),
        build: { assetsInlineLimit },
      })
      return module.withHome(html)
    },
  },
  // Everything the page is made of is in the finished HTML too, and the scripts that draw run once: load it again.
  hotUpdate({ modules, server }) {
    if (this.environment.name === 'ssr' && modules.length > 0) {
      server.environments.client.hot.send({ type: 'full-reload' })
    }
  },
})

export default defineConfig({
  root: at('src'),
  publicDir: at('public'),
  plugins: [react(), finishedHome()],
  build: {
    outDir: at('dist'),
    emptyOutDir: true,
    assetsInlineLimit,
    rolldownOptions: {
      input: [at('src/index.html'), at('src/404.html'), at('src/wandersloth/privacy/index.html')],
    },
  },
  test: { root: at('.'), include: ['tests/**/*.test.{ts,tsx}'] },
})
