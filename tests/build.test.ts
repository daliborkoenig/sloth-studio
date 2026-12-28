import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { build } from 'vite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const out = mkdtempSync(path.join(tmpdir(), 'sloth-studio-'))
const pages = ['index.html', '404.html', 'wandersloth/privacy/index.html']
const read = (file: string) => readFileSync(path.join(out, file), 'utf8')

// What this guards goes online without anyone looking at it first.
describe('the built site', () => {
  beforeAll(async () => {
    await build({
      configFile: 'vite.config.ts',
      logLevel: 'silent',
      build: { outDir: out, emptyOutDir: true },
    })
  }, 60_000)
  afterAll(() => {
    rmSync(out, { recursive: true })
  })

  it('has the finished home page, not the empty frame', () => {
    expect(read('index.html')).toContain('Small apps, made slowly.')
    expect(read('index.html')).not.toContain('<!--home-->')
  })

  it.each(pages)('has every file that %s names', (page) => {
    const named = [...read(page).matchAll(/(?:src|href)="(\/[^"#]+\.\w+)"/g)].map((m) => m[1] ?? '')
    expect(named.length).toBeGreaterThan(1)
    expect(named.filter((file) => !existsSync(path.join(out, file)))).toEqual([])
  })

  it.each(['robots.txt', '.well-known/tdmrep.json', 'icon.svg', 'fonts/OFL.txt'])(
    'keeps the address /%s',
    (file) => {
      expect(existsSync(path.join(out, file))).toBe(true)
    },
  )
})
