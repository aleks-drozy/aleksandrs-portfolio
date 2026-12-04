import { expect, test } from '@playwright/test'
import { compareScrollWidth } from './helpers/known-failures'
import { describeModes, figureKind, THREE_MODES } from './helpers/modes'
import { documentSize, fontsReady, openFigurePanels } from './helpers/page'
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

// M-05: the contact email is fully visible at every reflow and core viewport,
// 320 wide included. Each of its lines lies inside the viewport, and the
// link itself is what shows at both ends of each line, so nothing clips or
// covers it.
test('the contact email is fully visible: /', async ({ page }) => {
  const response = await page.goto('/', { waitUntil: 'networkidle' })
  expect(response?.status()).toBe(200)
  await fontsReady(page)
  const email = page.locator('#contact a[href^="mailto:"]')
  await expect(email).toHaveCount(1)
  await email.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))

  const problems = await email.evaluate((link) => {
    const found: string[] = []
    const viewport = document.documentElement.clientWidth
    const range = document.createRange()
    range.selectNodeContents(link)
    const lines = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0)
    if (lines.length === 0) found.push('the email has no visible text')
    for (const line of lines) {
      const where = `the line from ${Math.round(line.left)} to ${Math.round(line.right)} px`
      if (line.left < 0 || line.right > viewport) found.push(`${where} is outside the ${viewport} px viewport`)
      const y = line.top + line.height / 2
      for (const x of [Math.max(0, line.left + 1), Math.min(viewport - 1, line.right - 1)]) {
        const shown = document.elementFromPoint(x, y)
        if (!shown || !link.contains(shown)) found.push(`${where} is covered at x=${Math.round(x)} by ${shown?.tagName ?? 'nothing'}`)
      }
    }
    return found
  })
  expect(problems, `at ${viewportName(page.viewportSize()!)}:\n${problems.join('\n')}`).toEqual([])
})
