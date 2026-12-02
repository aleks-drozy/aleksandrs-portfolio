import { expect, test, type Page } from '@playwright/test'
import { fontsReady, hydrated, lineBoxes } from './helpers/page'
import { CHECKED_ROUTES, expectedStatus, NOT_FOUND_ROUTE, OTHER_CASE_STUDY_ROUTES } from './helpers/routes'
import { viewportName } from './helpers/viewports'

// M-08: outside the Fig. 02 panels, every uppercase label (any visible
// element with text of its own and a computed text-transform of uppercase)
// is at least 12 px, has 0.08em tracking, and at 375 wide runs to no more
// than two lines. The Fig. 02 panels stay closed here; their text is A-17,
// which joins this file in WP-11b. Where the page shows its menu button
// (on a phone), the menu is opened first so its labels are measured too.
// Default mode.

const MIN_SIZE_PX = 12
const TRACKING_EM = 0.08
const TRACKING_TOLERANCE_EM = 0.005
const MAX_LINES_AT_375 = 2

const LABEL = 'data-e2e-uppercase-label'

async function openMenuIfAny(page: Page) {
  const button = page.getByRole('button', { name: 'Open menu' })
  if ((await button.count()) === 0 || !(await button.isVisible())) return
  await hydrated(button)
  await button.click()
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true')
}

async function labelProblems(page: Page, route: string): Promise<{ count: number; problems: string[] }> {
  await fontsReady(page)
  await openMenuIfAny(page)

  // Marks the labels, then reads each one's size and tracking.
  const found = await page.evaluate((attribute) => {
    const labels: { text: string; size: number; tracking: number }[] = []
    for (const el of document.body.querySelectorAll('*')) {
      el.removeAttribute(attribute)
      const style = getComputedStyle(el)
      if (style.textTransform !== 'uppercase') continue
      const ownText = [...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
      if (!ownText || el.getClientRects().length === 0 || style.visibility === 'hidden') continue
      el.setAttribute(attribute, '')
      const size = parseFloat(style.fontSize)
      // "normal" tracking parses to NaN, which fails the check below as it should.
      labels.push({ text: (el.textContent ?? '').trim().slice(0, 60), size, tracking: parseFloat(style.letterSpacing) / size })
    }
    return labels
  }, LABEL)
  const lines = await lineBoxes(page.locator(`[${LABEL}]`))

  const width = page.viewportSize()!.width
  const problems: string[] = []
  found.forEach((label, i) => {
    const at = `${route}: "${label.text}"`
    if (!(label.size >= MIN_SIZE_PX)) problems.push(`${at} is ${label.size} px, under ${MIN_SIZE_PX} px`)
    if (!(Math.abs(label.tracking - TRACKING_EM) <= TRACKING_TOLERANCE_EM)) {
      problems.push(`${at} has ${label.tracking.toFixed(3)}em tracking, not ${TRACKING_EM}em`)
    }
    if (width === 375 && lines[i] > MAX_LINES_AT_375) problems.push(`${at} runs to ${lines[i]} lines at 375`)
  })
  return { count: found.length, problems }
}

for (const route of CHECKED_ROUTES) {
  test(`uppercase labels meet the floor: ${route}`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(expectedStatus(route))
    const { count, problems } = await labelProblems(page, route)
    // Every page but the framework's not-found page has labels; finding none means the search broke.
    if (route !== NOT_FOUND_ROUTE) expect(count).toBeGreaterThan(0)
    expect(problems, `at ${viewportName(page.viewportSize()!)}:\n${problems.join('\n')}`).toEqual([])
  })
}

test('uppercase labels meet the floor: every other case study', async ({ page }) => {
  test.setTimeout(120_000)
  expect(OTHER_CASE_STUDY_ROUTES.length).toBeGreaterThan(0)
  const problems: string[] = []
  for (const route of OTHER_CASE_STUDY_ROUTES) {
    const response = await page.goto(route)
    expect(response?.status(), route).toBe(200)
    problems.push(...(await labelProblems(page, route)).problems)
  }
  expect(problems, `at ${viewportName(page.viewportSize()!)}:\n${problems.join('\n')}`).toEqual([])
})
