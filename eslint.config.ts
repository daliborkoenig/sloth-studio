import path from 'node:path'
import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import { configs as tseslint } from 'typescript-eslint'

// What can be worked out without a page: these modules can be tested without a browser.
const pure = {
  '.': ['markup', 'numbers'],
  page: ['quality'],
  sky: ['astronomy', 'looks', 'star-places', 'stars'],
  sloth: ['bend', 'colours', 'moods', 'mouth', 'poses', 'shaders', 'types'],
}

export default defineConfig([
  // dist/ is generated; dot-folders hold tool state and local work, but for Storybook's settings.
  globalIgnores(['.*/', '!.storybook/', 'dist/']),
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
    files: Object.entries(pure).flatMap(([folder, names]) =>
      names.map((name) => path.posix.join('src/scripts', folder, `${name}.ts`)),
    ),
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
              regex: String.raw`^(?!\.{1,2}/(?:\w+/)?(?:${Object.values(pure).flat().join('|')})\.ts$)`,
              message: 'This module works without a page and imports only others that do.',
            },
          ],
        },
      ],
    },
  },
  { files: ['{src,stories}/**/*.{ts,tsx}'], extends: [reactHooks.configs.flat.recommended] },
  { files: ['**/*.tsx'], extends: [jsxA11y.flatConfigs.recommended] },
])
