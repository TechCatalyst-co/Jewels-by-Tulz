import {defineConfig} from 'vitest/config';

// Unit tests only: keep the Hydrogen / React Router Vite plugins out.
export default defineConfig({
  test: {include: ['app/**/*.test.ts']},
});
