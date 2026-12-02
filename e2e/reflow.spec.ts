import { expect, test } from '@playwright/test'
import { compareScrollWidth } from './helpers/known-failures'
import { describeModes, figureKind, THREE_MODES } from './helpers/modes'
import { documentSize, openFigurePanels } from './helpers/page'
import { CHECKED_ROUTES, expectedStatus } from './helpers/routes'
import { viewportName } from './helpers/viewports'

// A-06 and M-01: no sideways scroll on any checked route at every reflow
// viewport and at the core viewports (so 1440 x 900 too; SPEC_SETS in
// helpers/viewports.ts), in three modes, with the figure panels open, against
// e2e/known-failures.json.
describeModes(THREE_MODES, (mode) => {
  for (const route of CHECKED_ROUTES) {
    test(`no sideways scroll: ${route}`, async ({ page }) => {
      const response = await page.goto(route, { waitUntil: 'networkidle' })
      expect(response?.status()).toBe(expectedStatus(route))
      await openFigurePanels(page, figureKind(mode))

      const size = await documentSize(page)
      const viewport = viewportName(page.viewportSize()!)
      const problems = compareScrollWidth(size, { route, viewport, mode })
      expect(problems, problems.join('\n')).toEqual([])
    })
  }
})
