import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Layers from the bottom up. A layer may import only from the ones before it, see ARCHITECTURE.md.
 * `platform/vendor` is third-party code and is not checked.
 */
const LAYERS = ['core', 'state', 'i18n', 'platform', 'ui', 'features', 'screens', 'app'];

const layerRules = LAYERS.map((layer, index) => ({
  files: [`src/${layer}/**/*.ts`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: LAYERS.slice(index + 1).map((upper) => ({
          regex: `^(\\.\\./)+${upper}(/|$)`,
          message: `"${layer}" is a lower layer and must not depend on "${upper}".`,
        })),
      },
    ],
  },
}));

/** Missing in Chrome 68, the browser of webOS 5, and not added by core/oldBrowser.ts. The build translates only syntax. */
const TOO_NEW =
  'at|findLast|findLastIndex|hasOwn|toSorted|toReversed|roundRect|randomUUID|' +
  'flat|fromEntries|matchAll|allSettled|any|getAnimations|toggleAttribute';

export default tseslint.config(
  { ignores: ['dist', 'src/platform/vendor'] },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.recommendedTypeChecked, ...tseslint.configs.stylisticTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      eqeqeq: 'error',
      '@typescript-eslint/no-empty-function': ['error', { allow: ['arrowFunctions'] }],
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: false }],
      'no-restricted-globals': ['error', { name: 'structuredClone', message: 'Missing before webOS 24.' }],
      'no-restricted-syntax': [
        'error',
        {
          selector: `CallExpression > MemberExpression[property.name=/^(${TOO_NEW})$/]`,
          message: 'Missing in webOS 5.',
        },
      ],
      // An empty string counts as missing in texts from the TV.
      '@typescript-eslint/prefer-nullish-coalescing': 'off',
    },
  },
  {
    // webOS reports the keys of its remote only through keyCode.
    files: ['src/app/remote.ts'],
    rules: { '@typescript-eslint/no-deprecated': 'off' },
  },
  ...layerRules,
  {
    // Page functions in the tests run in the browser, the rest in Node.
    files: ['tests/**/*.js', 'assets/*.js', '*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser, HomeChooser: 'readonly' } },
  },
  prettier,
);
