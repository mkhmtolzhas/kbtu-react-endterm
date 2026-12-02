import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

const uiLayerRestrictions = {
  'no-restricted-imports': [
    'error',
    {
      patterns: [
        { group: ['firebase', 'firebase/*', '@firebase/*'], message: 'UI must not touch Firebase; use a hook.' },
        { group: ['idb'], message: 'UI must not touch IndexedDB; use a hook.' },
        { group: ['@/services/*', '@/services/**', '**/services/**'], message: 'UI imports hooks/context/types, never services.' },
      ],
    },
  ],
  'no-restricted-globals': [
    'error',
    { name: 'fetch', message: 'Data access belongs to services.' },
    { name: 'localStorage', message: 'Storage access belongs to services.' },
    { name: 'sessionStorage', message: 'Storage access belongs to services.' },
    { name: 'indexedDB', message: 'Storage access belongs to services.' },
    { name: 'caches', message: 'Cache access belongs to services.' },
  ],
  'no-restricted-properties': [
    'error',
    { object: 'window', property: 'fetch' },
    { object: 'window', property: 'localStorage' },
    { object: 'window', property: 'sessionStorage' },
    { object: 'window', property: 'indexedDB' },
  ],
}

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'coverage', 'specs', '.specify', '.claude', 'node_modules', 'public'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2023, globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  { files: ['src/pages/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}'], rules: uiLayerRestrictions },
  { files: ['src/context/**/*.tsx', 'src/app/**/*.tsx'], rules: { 'react-refresh/only-export-components': 'off' } },
  { files: ['tests/**/*.{ts,tsx}'], rules: { 'react-refresh/only-export-components': 'off' } },
)
