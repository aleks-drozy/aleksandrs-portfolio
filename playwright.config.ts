import { defineConfig, devices, type Project } from '@playwright/test'
import { VIEWPORT_SETS, viewportName, type ViewportSet } from './e2e/helpers/viewports'

// Browser tests run against the production build: `next build`, then `next start`.
const PORT = Number(process.env.E2E_PORT ?? 3100)
const baseURL = `http://localhost:${PORT}`

// WebGL is explicit. On a machine without a GPU (the Linux CI runner) Chromium
// only makes a WebGL context through SwiftShader, and only with this flag.
// Playwright already puts it in Chromium's default arguments; it is named here
// too so the dependency is written down. To run without it, set
// `ignoreDefaultArgs: [WEBGL_FLAG]`: that removes Playwright's copy and this
// one (Playwright filters the user's args as well), and on the runner
// e2e/webgl-precondition.spec.ts then fails and nothing else runs.
// Windows always has a software Direct3D adapter, so it keeps WebGL either way.
const WEBGL_FLAG = '--enable-unsafe-swiftshader'

// Which specs run in which viewport set.
const SPECS: Record<ViewportSet, RegExp> = {
  core: /(a11y|smoke|cv|no-webgl|route-change)\.spec\.ts$/,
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
    launchOptions: { args: [WEBGL_FLAG] },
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
