import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// `base` is relative so the build works at any GitHub Pages path
// (for example https://<user>.github.io/infinite-escape/).
export default defineConfig({
  base: './',
  plugins: [preact()],
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 120_000,
  },
} as never);
