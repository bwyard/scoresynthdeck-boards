import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const NO_CLASS = 'Prefer functions and plain values over classes.';
const NO_LOOP = 'Prefer map, filter, find or flatMap over a loop.';
const NO_CHANGE = 'Make a new value and keep the old one as it is.';

export default defineConfig(
  { ignores: ['**/node_modules/**', 'out/**'] },
  eslint.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  prettier,
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['eslint.config.js'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'no-restricted-syntax': [
        'error',
        { selector: 'ClassDeclaration', message: NO_CLASS },
        { selector: 'ClassExpression', message: NO_CLASS },
        {
          selector:
            ':matches(ForStatement, ForInStatement, ForOfStatement, WhileStatement, DoWhileStatement)',
          message: NO_LOOP,
        },
        { selector: 'UpdateExpression', message: NO_CHANGE },
        {
          selector:
            'CallExpression[callee.property.name=/^(push|pop|shift|unshift|splice|sort|reverse)$/]',
          message: NO_CHANGE,
        },
      ],
      'prefer-const': 'error',
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // Matchers from the test tools have types the linter cannot follow.
    files: ['**/*.test.ts', 'kit/checks/board.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
    },
  },
);
