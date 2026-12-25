import js from '@eslint/js';
export default [
  { ignores: ['dist/**', 'node_modules/**', 'coverage/**'] },
  js.configs.recommended,
  {
    rules: { 'no-unused-vars': 'off' },
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: {
        window: 'readonly', document: 'readonly', console: 'readonly',
        process: 'readonly', describe: 'readonly', it: 'readonly', expect: 'readonly',
        test: 'readonly', beforeEach: 'readonly', afterEach: 'readonly',
      },
    },
  },
];
