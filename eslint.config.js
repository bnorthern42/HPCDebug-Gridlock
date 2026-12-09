import js from '@eslint/js';
import globals from 'globals';
import {defineConfig, globalIgnores} from 'eslint/config';

export default defineConfig([
  globalIgnores([
    '.astro/', '.gridlock-source/', '.pnpm-store/', '.work/', '.cache/', 'dist/', 'coverage/',
  ]),
  {
    files: ['**/*.{js,mjs,jsx}'],
    extends: [js.configs.recommended],
    languageOptions: {
      sourceType: 'module',
      globals: globals.nodeBuiltin,
    },
    rules: {
      'curly': ['error', 'all'],
      'eqeqeq': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
    },
  },
  {
    files: ['src/**/*.jsx'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {ecmaFeatures: {jsx: true}},
    },
  },
  {
    files: ['tests/e2e/**/*.js'],
    languageOptions: {
      globals: {...globals.nodeBuiltin, ...globals.browser},
    },
  },
]);
