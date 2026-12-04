import { expect, test } from '@playwright/test'
import { fontsReady, lineTexts } from './helpers/page'
import { viewportName } from './helpers/viewports'

// Phrases joined by middle dots (src/components/DotJoined.tsx): the Fig. 01
// caption on the first screen, and the identity line on case studies and
// /archive. No line of either starts with a middle dot, at every header width
// (320 to 1440) and every fold size (the round-3 designer review found one at
// 375). The caption is balanced, so no word sits alone on its last line.

const DOT = '·'

const PLACES = [
  { route: '/', selector: '#top figure[data-figure="hero"] figcaption', what: 'the Fig. 01 caption' },
  { route: '/projects/options-pricing-engine', selector: '[data-identity] p', what: 'the identity line' },
  { route: '/archive', selector: '[data-identity] p', what: 'the identity line' },
] as const

for (const { route, selector, what } of PLACES) {
  test(`no line of ${what} on ${route} starts with a middle dot`, async ({ page }) => {
    const response = await page.goto(route)
    expect(response?.status()).toBe(200)
    await fontsReady(page)
    const lines = await lineTexts(page.locator(selector))
    expect(lines.length, `${what} has no text`).toBeGreaterThan(0)
    const at = viewportName(page.viewportSize()!)
    expect(
      lines.filter((line) => line.startsWith(DOT)),
      `at ${at}, ${what} breaks before a dot: ${JSON.stringify(lines)}`,
    ).toEqual([])
  })
}

test('the Fig. 01 caption never leaves one word alone on its last line', async ({ page }) => {
  await page.goto('/')
  await fontsReady(page)
  const lines = await lineTexts(page.locator(PLACES[0].selector))
  const at = viewportName(page.viewportSize()!)
  if (lines.length > 1) {
    expect(lines.at(-1)!.split(/\s+/).length, `at ${at}, the caption ends on one word: ${JSON.stringify(lines)}`).toBeGreaterThan(1)
  }
})
