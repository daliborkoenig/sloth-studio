import type { CSSProperties } from 'react'
import tokens from '../../src/styles/tokens.css?raw'
import preview from '../../.storybook/preview.tsx'

// read from the style sheet, so a new role is here by itself; base values are only for that file
const ROLES = Array.from(tokens.matchAll(/^\s*(--(?!base-)[\w-]+):\s*([^;]+);/gm), (found) => ({
  name: found[1] ?? '',
  value: found[2] ?? '',
}))

const BOX: CSSProperties = {
  width: 'var(--space-1000)',
  height: 'var(--space-600)',
  border: '1px solid var(--color-line)',
}

/** What a role does, by the first word of its name. */
const SAMPLES = new Map<string, (role: string) => CSSProperties>([
  ['color', (role) => ({ ...BOX, background: role })],
  ['eye', (role) => ({ ...BOX, background: role })],
  ['space', (role) => ({ width: role, height: 'var(--space-200)', background: 'currentColor' })],
  ['size', (role) => ({ ...BOX, height: role })],
  ['radius', (role) => ({ ...BOX, borderRadius: role })],
  ['shadow', (role) => ({ ...BOX, boxShadow: role })],
  ['text', (role) => ({ fontSize: role, lineHeight: 1.2 })],
  ['font', (role) => (role.includes('weight') ? { fontWeight: role } : { fontFamily: role })],
])

const kindOf = (name: string) => /^--([a-z]+)/.exec(name)?.[1] ?? ''

const Roles = ({ isShown }: { isShown: (kind: string) => boolean }) => (
  <main>
    <table>
      <tbody>
        {ROLES.filter(({ name }) => isShown(kindOf(name))).map(({ name, value }) => (
          <tr key={name}>
            <th scope="row" style={{ textAlign: 'left' }}>
              {name}
            </th>
            <td style={{ padding: 'var(--space-100) var(--space-300)' }}>
              <div style={SAMPLES.get(kindOf(name))?.(`var(${name})`)}>
                {TEXT.includes(kindOf(name)) && 'Slowly'}
              </div>
            </td>
            <td style={{ color: 'var(--color-text-soft)' }}>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </main>
)

const COLOURS = ['color', 'eye']
const TEXT = ['text', 'font']
const SPACING = ['space']

const meta = preview.meta({ title: 'Design tokens' })

export const Colours = meta.story({
  render: () => <Roles isShown={(kind) => COLOURS.includes(kind)} />,
})

export const Text = meta.story({ render: () => <Roles isShown={(kind) => TEXT.includes(kind)} /> })

export const Spacing = meta.story({
  render: () => <Roles isShown={(kind) => SPACING.includes(kind)} />,
})

/** Corners, shadow, heights and times: whatever is in none of the others, so that no new role is missing. */
export const Shape = meta.story({
  render: () => <Roles isShown={(kind) => ![...COLOURS, ...TEXT, ...SPACING].includes(kind)} />,
})
