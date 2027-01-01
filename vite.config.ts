import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

// The TV opens index.html from file://, where module scripts are blocked: ship one classic script.
function classicScript(): Plugin {
  return {
    name: 'classic-script',
    enforce: 'post',
    transformIndexHtml: (html) =>
      html
        .replace(/<script type="module" crossorigin/g, '<script defer')
        .replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"'),
  };
}

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

export default defineConfig({
  base: './',
  plugins: [classicScript()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  build: {
    target: 'chrome87', // webOS 22
    modulePreload: false,
    // Fonts and styles stay separate files: only the chosen clock font is read, and the script is short.
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    rollupOptions: { output: { format: 'iife' } },
  },
});
