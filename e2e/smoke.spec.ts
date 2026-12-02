import { expect, test } from '@playwright/test'
import { compareConsole } from './helpers/known-failures'
import { describeModes, figureKind, runsScripts, SMOKE_MODES, type Mode } from './helpers/modes'
import { documentSize, openFigurePanels, revealAll, trackNetwork, watchPage, type PageProblem } from './helpers/page'
import { CHECKED_ROUTES, expectedStatus, NOT_FOUND_ROUTE } from './helpers/routes'
import { viewportName } from './helpers/viewports'

// V-06: no console errors and no failed requests on any checked route, in
// every mode. The only failures a mode may cause are its own: JavaScript off
// refuses script requests, and blocked-chunks aborts every script chunk.
// Also logs the homepage height for M-09.

// The script chunks that blocked-chunks mode aborts (SCRIPT_CHUNKS in helpers/modes.ts).
const SCRIPT_CHUNK_URL = /\/_next\/static\/chunks\/[^/?#]+\.js(\?|#|$)/

// Console warnings that are allowed, and why. Anything else fails.
const ALLOWED_WARNINGS: { pattern: RegExp; why: string }[] = [
  {
    pattern: /^THREE\.Clock: This module has been deprecated/,
    why: 'three.js deprecation notice for the clock that @react-three/fiber creates; the site code does not use THREE.Clock',
  },
  {
    pattern: /GL Driver Message \(.*\): GPU stall due to ReadPixels/,
    why: 'graphics driver performance note while a WebGL figure renders',
  },
]

// The console line the browser writes for a resource that did not load.
const lostResource = (p: PageProblem) => p.kind === 'console-error' && p.text.startsWith('Failed to load resource')

function unexpected(problems: PageProblem[], route: string, pageUrl: string, mode: Mode): string[] {
  return problems
    .filter((p) => !(p.kind === 'console-warning' && ALLOWED_WARNINGS.some((a) => a.pattern.test(p.text))))
    // With JavaScript off the browser refuses every script request; that is the mode, not a fault.
    .filter((p) => !(mode === 'no-js' && p.kind === 'request-failed' && p.resourceType === 'script'))
    // blocked-chunks aborts the script chunks on purpose, and the browser logs
    // each one it lost. Any other failure in that mode counts.
    .filter((p) => !(mode === 'blocked-chunks' && SCRIPT_CHUNK_URL.test(p.url ?? '') && (p.kind === 'request-failed' || lostResource(p))))
    .filter((p) => {
      // The not-found route answers 404 by design; its status is asserted on its own.
      if (route !== NOT_FOUND_ROUTE || p.url !== pageUrl) return true
      return !(p.kind === 'bad-status' || lostResource(p))
    })
    .map((p) => `${p.kind}: ${p.text}${p.url && !p.text.includes(p.url) ? ` (${p.url})` : ''}`)
}

describeModes(SMOKE_MODES, (mode) => {
  for (const route of CHECKED_ROUTES) {
    test(`smoke: ${route}`, async ({ page }, testInfo) => {
      const problems = watchPage(page)
      const response = await page.goto(route, { waitUntil: 'networkidle' })
      expect(response?.status()).toBe(expectedStatus(route))

      // Scrolling and opening the figures start more requests (prefetches,
      // scene code); wait for all of them before judging.
      const network = trackNetwork(page)
      const viewport = viewportName(page.viewportSize()!)
      if (runsScripts(mode)) await revealAll(page)
      if (route === '/') {
        const { scrollHeight } = await documentSize(page)
        testInfo.annotations.push({ type: 'homepage-height', description: `${scrollHeight} px at ${viewport}, mode ${mode}, panels closed` })
      }
      if (runsScripts(mode)) await openFigurePanels(page, figureKind(mode))
      await network.quiet()

      const messages = unexpected(problems, route, response!.url(), mode)
      const result = compareConsole(messages, { route, viewport, mode })
      expect(result, result.join('\n')).toEqual([])
    })
  }
})
