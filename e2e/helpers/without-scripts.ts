import { expect, test } from '@playwright/test'
import { getCaseStudy } from '../../src/lib/case-studies'
import { heroMetrics, site } from '../../src/lib/data'
import { selectedWork } from '../../src/lib/exhibit-order'
import { describeModes } from './modes'
import { CHECKED_ROUTES, expectedStatus } from './routes'
import { FADE_DISTANCE, walkForFaint } from './visibility'
import { viewportName } from './viewports'

// R-04 (a) and (b), plan section 5.6: content never needs JavaScript to be
// visible. With JavaScript off (no-js.spec.ts), or on with every script chunk
// aborted so hydration never happens (blocked-chunks.spec.ts), every text
// block and figure on every checked route reaches full opacity once it is in
// view, and every number is in the server HTML. In both modes the page is the
// server HTML and nothing else, so what the DOM shows is what the HTML holds.

// The numbers each route shows (marked data-stat-value), in page order.
function expectedValues(route: string): string[] | null {
  if (route === '/') {
    const stats = selectedWork().flatMap((ex) => (ex.stats ?? []).map((s) => s.value))
    return [...heroMetrics.map((m) => m.value), ...stats]
  }
  const slug = route.match(/^\/projects\/([^/]+)$/)?.[1]
  if (slug) return (getCaseStudy(slug)?.metrics ?? []).map((m) => m.value)
  return null
}

export function contentWithoutScripts(mode: 'no-js' | 'blocked-chunks'): void {
  describeModes([mode], () => {
    for (const route of CHECKED_ROUTES) {
      test(`everything shows without scripts: ${route}`, async ({ page }) => {
        let aborted = 0
        page.on('requestfailed', (request) => {
          if (request.resourceType() === 'script') aborted++
        })
        const response = await page.goto(route, { waitUntil: 'load' })
        expect(response?.status()).toBe(expectedStatus(route))

        // The mode took effect: no script ran, so React never hydrated.
        const hydrated = await page.evaluate(() =>
          [...document.querySelectorAll('a, button')].some((el) => Object.keys(el).some((key) => key.startsWith('__react'))),
        )
        expect(hydrated, 'the page should not hydrate in this mode').toBe(false)
        if (mode === 'blocked-chunks') expect(aborted, 'script chunks should have been aborted').toBeGreaterThan(0)

        // The numbers are in the server HTML.
        const values = expectedValues(route)
        if (values) {
          const shown = (await page.locator('[data-stat-value]').allTextContents()).map((text) => text.trim())
          expect(shown).toEqual(values)
          if (route === '/') expect(values.length).toBeGreaterThan(3)
        }
        if (route === '/') {
          await expect(page.locator('h1')).toHaveText(`${site.headline} ${site.headlineAccent}`)
        }

        // Every block reaches full opacity once it is in view.
        const problems = await walkForFaint(page, FADE_DISTANCE)
        expect(problems, `at ${viewportName(page.viewportSize()!)}:\n${problems.join('\n')}`).toEqual([])
      })
    }
  })
}
