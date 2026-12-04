import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Keep tests independent of Wrangler's persistent local state and deployment plugins.
export default defineConfig({
  plugins: [react()],
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.js', 'shared/**/*.test.js'],
  },
});
