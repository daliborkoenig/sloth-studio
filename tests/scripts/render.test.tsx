import { describe, expect, it } from 'vitest'
import { withHome } from '../../src/scripts/render.tsx'

const html = withHome('<script>/*sky*/</script><body><!--home--></body>')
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

  it('says what holds until the scripts have started: day, and moving', () => {
    expect(shown).toContain('aria-checked="false"')
    expect(shown).toContain('aria-label="Pause animation"')
    // there is no blueprint before he is drawn
    expect(shown).not.toContain('How this page works')
  })

  it('chooses one of the scenes in its head', () => {
    expect(html).toContain('["bay","waterfall","river"]')
  })

  it.each([
    ['<!--home-->', '<script>/*sky*/</script>'],
    ['/*sky*/', '<body><!--home--></body>'],
  ])('refuses a frame without the place %s', (place, frame) => {
    expect(() => withHome(frame)).toThrow(place)
  })

  it('waits with the still pictures further down until they come near', () => {
    expect(html.match(/<img [^>]*-still[^>]*loading="lazy"/g)).toHaveLength(3)
  })

  it('does not ask for the pictures further down before the first scene', () => {
    expect(html).not.toContain('rel="preload"')
  })
})
