import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    // e2e/ holds the Playwright browser specs; `npm run e2e` runs them.
    exclude: ['node_modules', '.claude/**', 'e2e/**'],
  },
  resolve: {
    alias: { '@': resolve(__dirname, 'src') },
  },
})
