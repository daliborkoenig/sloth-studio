import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { build } from 'vite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const out = mkdtempSync(path.join(tmpdir(), 'sloth-studio-'))
const pages = ['index.html', '404.html', 'wandersloth/privacy/index.html']
const read = (file: string) => readFileSync(path.join(out, file), 'utf8')
const addresses = (text: string, pattern: RegExp) =>
  [...text.matchAll(pattern)].map((m) => m[1] ?? '')
const isThere = (address: string) => existsSync(path.join(out, address.replace(/[?#].*/, '')))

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

  // Vite leaves an address it cannot find as it is, and goes on
  it('names no file that is not there', () => {
    const sheets = readdirSync(path.join(out, 'assets')).filter((file) => file.endsWith('.css'))
    const named = [
      ...pages.flatMap((page) => addresses(read(page), /\s(?:src|href)="([^"]+)"/g)),
      ...sheets.flatMap((sheet) => addresses(read(`assets/${sheet}`), /url\(["']?([^"')]+)/g)),
    ].filter((address) => !/^(?:#|mailto:|https:|data:)/.test(address))
    expect(named.length).toBeGreaterThan(20)
    expect(named.filter((address) => !address.startsWith('/') || !isThere(address))).toEqual([])
  })

  it('leaves every word of the policy as it is', () => {
    const policy = 'wandersloth/privacy/index.html'
    const text = (html: string) => /<main.*<\/main>/s.exec(html)?.[0]
    const written = text(readFileSync(`src/${policy}`, 'utf8'))
    expect(written).toContain('Wandersloth Privacy Policy')
    expect(text(read(policy))).toBe(written)
  })

  it.each(['robots.txt', '.well-known/tdmrep.json', 'icon.svg', 'fonts/OFL.txt'])(
    'keeps the address /%s',
    (file) => {
      expect(existsSync(path.join(out, file))).toBe(true)
    },
  )
})
