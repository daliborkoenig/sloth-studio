import path from 'node:path'
import react from '@vitejs/plugin-react'
import { isRunnableDevEnvironment, runnerImport, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const at = (file: string) => path.join(import.meta.dirname, file)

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
      })
      return module.withHome(html)
    },
  },
  // load the page again for a component that only the finished HTML uses, which the browser does not know, and for the
  // scripts that draw: they run once and would go on with the old code
  hotUpdate({ file, modules, server }) {
    const inBrowser = server.environments.client.moduleGraph.getModulesByFile(file)?.size ?? 0
    if (
      this.environment.name === 'ssr' &&
      modules.length > 0 &&
      (inBrowser === 0 || file.endsWith('.js'))
    ) {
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
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: [at('src/index.html'), at('src/404.html'), at('src/wandersloth/privacy/index.html')],
    },
  },
  test: { root: at('.'), include: ['tests/**/*.test.{ts,tsx}'] },
})
