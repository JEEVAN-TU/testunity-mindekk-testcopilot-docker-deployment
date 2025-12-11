import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import js from '@eslint/js';
import globals from 'globals'; // Import globals for Node.js

export default [
  {
    files: ['**/*.ts'], // Apply to TypeScript files
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 2020,
      sourceType: 'module',
      globals: {
        ...globals.node, // Add Node.js globals (e.g., console, process, etc.)
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...tsPlugin.configs.recommended.rules,
      'no-console': 'off', // Disable no-console rule
      '@typescript-eslint/no-explicit-any': 'off', // Disable the rule of any
    },
  },
];