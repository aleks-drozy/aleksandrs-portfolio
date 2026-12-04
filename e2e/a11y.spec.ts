import fs from 'node:fs'
import path from 'node:path'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { compareAxe } from './helpers/known-failures'
import { describeModes, figureKind, THREE_MODES } from './helpers/modes'
import { openFigurePanels, revealAll, showAtRest } from './helpers/page'
import { CHECKED_ROUTES, expectedStatus } from './helpers/routes'
import { viewportName } from './helpers/viewports'

// A-01: axe on every checked route at the core viewports, in three modes,
// with the Fig. 02 disclosures open, against e2e/known-failures.json.
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

const slug = (route: string) => route.replace(/^\//, '').replace(/\//g, '_') || 'home'

describeModes(THREE_MODES, (mode) => {
  for (const route of CHECKED_ROUTES) {
    test(`axe: ${route}`, async ({ page }, testInfo) => {
      const response = await page.goto(route, { waitUntil: 'networkidle' })
      expect(response?.status()).toBe(expectedStatus(route))
      await openFigurePanels(page, figureKind(mode))
      await revealAll(page)
      // axe skips a block at opacity 0, so every faded block is scanned as it
      // shows once scrolled to (WP-09 made the fade follow the scroll position).
      await showAtRest(page)

      const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()

      // axe lists target-size as off by default; finding it proves the WCAG 2.2 rule ran.
      const ran = [...results.violations, ...results.passes, ...results.incomplete, ...results.inapplicable].map((r) => r.id)
      expect(ran, 'the WCAG 2.2 target-size rule did not run').toContain('target-size')

      // Every incomplete item is resolved by hand in the pull request, so keep them.
      const viewport = viewportName(page.viewportSize()!)
      const record = {
        route,
        viewport,
        mode,
        violations: results.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target) })),
        incomplete: results.incomplete.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => ({ target: n.target, why: n.failureSummary })) })),
      }
      const dir = path.join(testInfo.project.outputDir, 'axe')
      fs.mkdirSync(dir, { recursive: true })
      fs.writeFileSync(path.join(dir, `${viewport}--${mode}--${slug(route)}.json`), JSON.stringify(record, null, 2))
      await testInfo.attach('axe-results', { body: JSON.stringify(record, null, 2), contentType: 'application/json' })

      const problems = compareAxe(results.violations, { route, viewport, mode })
      expect(problems, problems.join('\n')).toEqual([])
    })
  }
})

// One scan with the scroll effect live, as a reader meets it (round-2
// accessibility review: name the scroll state of every scan). The scans
// above put every block at rest; this one leaves the effect running and
// stops at a named place: Experience at the top of the viewport, under the
// header, so the blocks below it are still entering. Default mode.
const LIVE_AT = '#experience'

test(`axe with the scroll effect live, scrolled to ${LIVE_AT}: /`, async ({ page }) => {
  const response = await page.goto('/', { waitUntil: 'networkidle' })
  expect(response?.status()).toBe(200)
  await page.locator(LIVE_AT).evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await page.waitForTimeout(200)

  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()
  const viewport = viewportName(page.viewportSize()!)
  const problems = compareAxe(results.violations, { route: '/', viewport, mode: 'default' })
  expect(problems, problems.join('\n')).toEqual([])
})
