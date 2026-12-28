import { describe, expect, it } from 'vitest'
import { withHome } from '../../src/scripts/render.tsx'

const html = withHome('<body><!--home--></body>')
const later = /<template id="later">(.*?)<\/template>/s.exec(html)?.[1] ?? ''
const shown = html.replace(later, '')

describe('the finished HTML of the home page', () => {
  it('has the words of the page, for visitors without scripts', () => {
    for (const words of [
      'Small apps, made slowly.',
      'Your trips on a map',
      'In the making, Android first',
      'A studio of one person.',
    ]) {
      expect(shown).toContain(words)
    }
  })

  it('keeps the apps that are not ready in the template and nowhere else', () => {
    expect(later).toContain('FortyTwo')
    expect(later).toContain('Sloth Tracking')
    expect(shown).not.toMatch(/FortyTwo|Sloth Tracking/)
  })

  it('fetches no still picture while scripts can draw the sloth', () => {
    const outside = html.replace(/<noscript>.*?<\/noscript>/gs, '')
    expect(html.match(/class="still"/g)).toHaveLength(4)
    expect(outside).not.toContain('-still')
  })

  it('waits with the still pictures further down until they come near', () => {
    expect(html.match(/<img class="still"[^>]*loading="lazy"/g)).toHaveLength(3)
  })

  it('starts by day and not paused, which the browser then corrects', () => {
    expect(html).toContain('aria-checked="false"')
    expect(html).toContain('>Pause animation</button>')
  })

  it('does not ask for the pictures further down before the first scene', () => {
    expect(html).not.toContain('rel="preload"')
  })

  it('refuses a frame without the place for the page', () => {
    expect(() => withHome('<body></body>')).toThrow('<!--home-->')
  })
})
