import { expect, test, type Page } from '@playwright/test'
import { fontsReady, lineBoxes } from './helpers/page'
import { CHECKED_ROUTES, expectedStatus, OTHER_CASE_STUDY_ROUTES } from './helpers/routes'
import { viewportName } from './helpers/viewports'

// M-02: no number breaks across lines inside a value. Every hero number,
// exhibit stat and case study metric (marked data-stat-value) is one line box
// at 320, 360 and 375 wide. At every width in the reflow and core sets, a
// value with a digit in it is one line box, and no value runs out of its box.
// The checked routes run in the default mode. The other case studies run with
// reduced motion; the layout is the same. Since WP-09 every value is plain
// server-rendered text, so the settle check below should pass at once.

const PHONE_WIDTHS = [320, 360, 375]

const VALUES = '[data-stat-value]'

// Scrolls each value into view in turn, so anything tied to the scroll
// position (a scroll fade on its block) has run.
async function showEachValue(page: Page) {
  await page.locator(VALUES).evaluateAll(async (elements) => {
    for (const el of elements) {
      el.scrollIntoView({ block: 'center', behavior: 'instant' })
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 50)))
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  })
}

// Waits until every value shows its final text: none empty, none changing.
async function valuesSettled(page: Page) {
  const values = page.locator(VALUES)
  const read = () => values.allTextContents()
  await expect
    .poll(
      async () => {
        const before = await read()
        await page.waitForTimeout(300)
        const after = await read()
        return before.every((text) => text.trim() !== '') && before.join('|') === after.join('|')
      },
      { message: 'every stat value should show its final text', timeout: 15_000 },
    )
    .toBe(true)
}

async function wholeValueProblems(page: Page, route: string): Promise<string[]> {
  await fontsReady(page)
  await showEachValue(page)
  await valuesSettled(page)

  const values = page.locator(VALUES)
  const texts = (await values.allTextContents()).map((text) => text.trim())
  const lines = await lineBoxes(values)
  const boxes = await values.evaluateAll((elements) =>
    elements.map((el) => ({
      overflow: el.scrollWidth - el.clientWidth,
      right: el.getBoundingClientRect().right,
      viewport: document.documentElement.clientWidth,
    })),
  )
  const width = page.viewportSize()!.width
  const problems: string[] = []
  texts.forEach((text, i) => {
    const mustBeOneLine = PHONE_WIDTHS.includes(width) || /\d/.test(text)
    if (mustBeOneLine && lines[i] !== 1) problems.push(`${route}: "${text}" takes ${lines[i]} lines`)
    if (boxes[i].overflow > 1) problems.push(`${route}: "${text}" runs ${boxes[i].overflow} px out of its box`)
    if (boxes[i].right > boxes[i].viewport + 1) problems.push(`${route}: "${text}" ends at ${Math.round(boxes[i].right)} px, past the ${boxes[i].viewport} px viewport`)
  })
  return problems
}

for (const route of CHECKED_ROUTES) {
  test(`stat values stay whole: ${route}`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(expectedStatus(route))
    // The homepage has three hero numbers and the exhibit stats; a case study
    // has its metrics. /archive is a list of lines and shows no stat values.
    if (route === '/') expect(await page.locator(VALUES).count()).toBeGreaterThan(3)
    else if (route.startsWith('/projects/')) expect(await page.locator(VALUES).count()).toBeGreaterThan(0)
    else expect(await page.locator(VALUES).count(), `${route} should show no stat values`).toBe(0)
    const problems = await wholeValueProblems(page, route)
    expect(problems, `at ${viewportName(page.viewportSize()!)}:\n${problems.join('\n')}`).toEqual([])
  })
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('stat values stay whole: every other case study', async ({ page }) => {
    expect(OTHER_CASE_STUDY_ROUTES.length).toBeGreaterThan(0)
    const problems: string[] = []
    for (const route of OTHER_CASE_STUDY_ROUTES) {
      const response = await page.goto(route)
      expect(response?.status(), route).toBe(200)
      problems.push(...(await wholeValueProblems(page, route)))
    }
    expect(problems, `at ${viewportName(page.viewportSize()!)}:\n${problems.join('\n')}`).toEqual([])
  })
})

// The case study stat grid takes as many columns as it has stats, so every
// row is full and no empty cell shows the grid's hairline background, which
// reads as a tile that failed to load (round-2 review of the short release).
test('every row of a case study stat grid is full', async ({ page }) => {
  test.setTimeout(120_000)
  const problems: string[] = []
  for (const route of [...CHECKED_ROUTES.filter((r) => r.startsWith('/projects/')), ...OTHER_CASE_STUDY_ROUTES]) {
    const response = await page.goto(route)
    expect(response?.status(), route).toBe(200)
    const grid = await page.evaluate(() => {
      const cell = document.querySelector('main [data-stat-value]')?.parentElement
      const el = cell?.parentElement
      if (!el) return null
      return { columns: getComputedStyle(el).gridTemplateColumns.split(' ').length, cells: el.children.length }
    })
    if (grid && grid.cells % grid.columns !== 0) problems.push(`${route}: ${grid.cells} stats in ${grid.columns} columns leave an empty cell`)
  }
  expect(problems, `at ${viewportName(page.viewportSize()!)}:\n${problems.join('\n')}`).toEqual([])
})
