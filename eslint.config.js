import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import daStyle from 'eslint-config-dicodingacademy';
import vitest from '@vitest/eslint-plugin';
import globals from 'globals';

export default defineConfig([
  {
    plugins: {
      vitest,
    },
  },
  daStyle,
  { ignores: ['coverage/**'] },
  { files: ['**/*.{js,mjs,cjs}'], plugins: { js }, extends: ['js/recommended'],
    rules: {
      camelcase: ['error', { properties: 'never' }],
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    }, languageOptions: { globals: { ...vitest.environments.env.globals, ...globals.node } } },
  {
    files: ['src/Domains/**/*Repository.js', 'src/Applications/security/*.js'],
    rules: { 'no-unused-vars': ['error', { args: 'none' }] },
  },
]);