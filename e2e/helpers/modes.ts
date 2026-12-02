import { test, type Page } from '@playwright/test'

// The browser modes from section 5.1 of the refresh plan.
export const MODES = ['default', 'reduced-motion', 'no-webgl', 'no-js', 'blocked-chunks', 'forced-colors'] as const
export type Mode = (typeof MODES)[number]

// The three modes the axe scan and the reflow check run in.
export const THREE_MODES = ['default', 'reduced-motion', 'no-webgl'] as const satisfies readonly Mode[]

// The smoke spec (V-06: no console errors in any mode) runs in every mode.
export const SMOKE_MODES = MODES

type ContextOptions = Parameters<typeof test.use>[0]

// Context options per mode. The config already pins the defaults
// (no reduced motion, no forced colours, light scheme, JavaScript on).
const CONTEXT: Record<Mode, ContextOptions> = {
  default: {},
  'reduced-motion': { reducedMotion: 'reduce' },
  'no-webgl': {},
  'no-js': { javaScriptEnabled: false },
  'blocked-chunks': {},
  'forced-colors': { forcedColors: 'active' },
}

// Window property that counts refused WebGL context requests, so a spec can
// tell when a figure has asked for WebGL and chosen its fallback.
export const WEBGL_REQUEST_COUNTER = '__refusedWebGLRequests'

// Makes every WebGL context request return nothing, as on a machine or
// browser without WebGL.
export const NO_WEBGL_INIT_SCRIPT = `(() => {
  window.${WEBGL_REQUEST_COUNTER} = 0
  const block = (proto) => {
    if (!proto) return
    const original = proto.getContext
    proto.getContext = function (type, ...rest) {
      if (/webgl/i.test(String(type))) {
        window.${WEBGL_REQUEST_COUNTER} += 1
        return null
      }
      return original.call(this, type, ...rest)
    }
  }
  block(window.HTMLCanvasElement && HTMLCanvasElement.prototype)
  block(window.OffscreenCanvas && OffscreenCanvas.prototype)
})()`

export const SCRIPT_CHUNKS = '**/_next/static/chunks/*.js'

// Page level set up for the modes that context options cannot express.
export async function prepareMode(page: Page, mode: Mode): Promise<void> {
  if (mode === 'no-webgl') await page.addInitScript(NO_WEBGL_INIT_SCRIPT)
  if (mode === 'blocked-chunks') await page.route(SCRIPT_CHUNKS, (route) => route.abort())
}

export function runsScripts(mode: Mode): boolean {
  return mode !== 'no-js' && mode !== 'blocked-chunks'
}

// What an opened Fig. 02 panel should show in this mode: the WebGL scene,
// or the static SVG figure that stands in for it.
export function figureKind(mode: Mode): 'webgl' | 'fallback' {
  return mode === 'reduced-motion' || mode === 'no-webgl' ? 'fallback' : 'webgl'
}

// Declares one describe block per mode, each with its context options and
// page set up applied, and hands the mode to the body.
export function describeModes(modes: readonly Mode[], body: (mode: Mode) => void): void {
  for (const mode of modes) {
    test.describe(`mode ${mode}`, () => {
      test.use(CONTEXT[mode])
      test.beforeEach(async ({ page }) => {
        await prepareMode(page, mode)
      })
      body(mode)
    })
  }
}
