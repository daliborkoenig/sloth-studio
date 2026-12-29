import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import { configs as tseslint } from 'typescript-eslint'

// What can be worked out without a page: these modules are tested without a browser.
const pure = [
  'src/scripts/{markup,numbers}.ts',
  'src/scripts/page/quality.ts',
  'src/scripts/sky/astronomy.ts',
  'src/scripts/sloth/{bend,colours,moods,mouth,poses,shaders,types}.ts',
]

export default defineConfig([
  // dist/ is generated; dot-folders hold tool state and local work.
  globalIgnores(['.*/', 'dist/']),
  js.configs.recommended,
  { files: ['src/**'], languageOptions: { globals: globals.browser } },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.strictTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
    },
  },
  {
    files: pure,
    languageOptions: {
      globals: Object.fromEntries(Object.keys(globals.browser).map((name) => [name, 'off'])),
    },
    rules: {
      'no-undef': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: String.raw`^(?!\.{1,2}/(?:markup|numbers|bend|colours|mouth|poses|types)\.ts$)`,
              message: 'This module works without a page and imports only others that do.',
            },
          ],
        },
      ],
    },
  },
  { files: ['src/**/*.{ts,tsx}'], extends: [reactHooks.configs.flat.recommended] },
  { files: ['**/*.tsx'], extends: [jsxA11y.flatConfigs.recommended] },
])
