import { defineConfig, devices, type Project } from '@playwright/test'
import { VIEWPORT_SETS, viewportName, type ViewportSet } from './e2e/helpers/viewports'

// Browser tests run against the production build: `next build`, then `next start`.
const PORT = Number(process.env.E2E_PORT ?? 3100)
const baseURL = `http://localhost:${PORT}`

// WebGL is explicit. Playwright adds --enable-unsafe-swiftshader to Chromium
// by default; that default is switched off and the flag is passed here, so
// this line alone decides whether a machine without a GPU (the CI runner)
// gets a software WebGL context. e2e/webgl-precondition.spec.ts fails without it.
const WEBGL_FLAG = '--enable-unsafe-swiftshader'

// Which specs run in which viewport set.
const SPECS: Record<ViewportSet, RegExp> = {
  core: /(a11y|smoke|cv|no-webgl)\.spec\.ts$/,
  reflow: /reflow\.spec\.ts$/,
  fold: /fold\.spec\.ts$/,
}

const setProjects = (set: ViewportSet): Project[] =>
  VIEWPORT_SETS[set].map((viewport) => ({
    name: `${set}-${viewportName(viewport)}`,
    testMatch: SPECS[set],
    use: { ...devices['Desktop Chrome'], viewport },
    dependencies: ['webgl-precondition'],
  }))

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 60_000,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL,
    browserName: 'chromium',
    launchOptions: { args: [WEBGL_FLAG], ignoreDefaultArgs: [WEBGL_FLAG] },
    // Pinned so the host's own settings never change a result.
    reducedMotion: 'no-preference',
    forcedColors: 'none',
    colorScheme: 'light',
    locale: 'en-IE',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: baseURL,
    // Always build and start afresh, so a stale server is never tested.
    reuseExistingServer: false,
    timeout: 300_000,
  },
  projects: [
    {
      name: 'webgl-precondition',
      testMatch: /webgl-precondition\.spec\.ts$/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    ...setProjects('core'),
    ...setProjects('reflow'),
    ...setProjects('fold'),
  ],
})
