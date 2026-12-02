import { expect, test } from '@playwright/test'
import { openFigurePanels } from './helpers/page'

// WebGL in CI is explicit (plan section 5.1). Chromium is launched with
// --enable-unsafe-swiftshader in playwright.config.ts. These tests fail, and
// never skip, when no WebGL context can be made: every other project depends
// on this one, so the run stops here instead of passing with the 3D figures
// silently replaced by their fallbacks.

test('Chromium can create a WebGL context', async ({ page }) => {
  await page.setContent('<!doctype html><title>WebGL check</title>')
  const renderer = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    const gl = (canvas.getContext('webgl') ?? canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null
    if (!gl) return null
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'renderer name hidden'
  })
  expect(renderer, 'No WebGL context. Is Chromium launched with --enable-unsafe-swiftshader in playwright.config.ts?').not.toBeNull()
  test.info().annotations.push({ type: 'webgl-renderer', description: renderer! })
})

test('Fig. 02a and Fig. 02b render their WebGL scenes', async ({ page }) => {
  await page.goto('/')
  expect(await openFigurePanels(page, 'webgl')).toBe(2)
})
