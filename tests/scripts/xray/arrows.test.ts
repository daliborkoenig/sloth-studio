import { describe, expect, it } from 'vitest'
import { atButterfly } from '../../../src/scripts/xray/arrows.ts'

const page = [1440, 19] as const
const note = { x: 1130, y: 370, width: 270, height: 150 }

describe('the words at the butterfly', () => {
  it('stand on its right where nothing else is written', () => {
    const words = atButterfly([700, 500], [note], page)
    expect(words).toContain('text-anchor="start"')
    expect(words).toContain('the butterfly follows too,')
    expect(words).toContain('1 s behind your mouse')
  })

  it('go to its left before a note and before the edge of the page', () => {
    expect(atButterfly([1050, 400], [note], page)).toContain('text-anchor="end"')
    expect(atButterfly([1400, 700], [note], page)).toContain('text-anchor="end"')
  })

  it('are gone where it flies over a note', () => {
    expect(atButterfly([1200, 420], [note], page)).toBe('')
  })
})
