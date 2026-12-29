import { globSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (pattern: string) =>
  globSync(pattern).map((file) => ({ file, text: readFileSync(file, 'utf8') }))
const names = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((m) => m[1] ?? '')

const tokens = readFileSync('src/styles/tokens.css', 'utf8')
const defined = new Set(names(tokens, /^\s*(--[\w-]+):/gm))
const sheets = read('src/styles/*.css').filter(({ file }) => !file.endsWith('tokens.css'))
const code = read('src/{components,scripts}/**/*.{js,ts,tsx}')
// they use the names too, but a name that only they use is not needed
const stories = read('stories/**/*.tsx')

describe('the design tokens', () => {
  // the browser says nothing about a name that does not exist: the line is simply without effect
  it.each([{ file: 'tokens.css', text: tokens }, ...sheets, ...code, ...stories])(
    '$file uses only names that exist',
    ({ text }) => {
      const own = names(text, /(--[\w-]+)['"]?:/g)
      const set = code.flatMap((c) =>
        names(c.text, /['"](--[\w-]+)['"]/g).concat(names(c.text, /(--[a-z]):/g)),
      )
      const known = new Set([...defined, ...own, ...set])
      expect(names(text, /var\((--[\w-]+)/g).filter((name) => !known.has(name))).toEqual([])
    },
  )

  it('keeps the base values to itself', () => {
    expect([...sheets, ...code, ...stories].filter(({ text }) => text.includes('--base-'))).toEqual(
      [],
    )
  })

  it('has no name that nothing uses', () => {
    const all = [tokens, ...sheets.map((s) => s.text), ...code.map((c) => c.text)].join('\n')
    expect([...defined].filter((name) => !new RegExp(`var\\(${name}[,)]`).test(all))).toEqual([])
  })
})
