import { expect, test } from '@playwright/test'
import { CHECKED_ROUTES, expectedStatus } from './helpers/routes'
import { viewportName } from './helpers/viewports'

// A-03 (plan section 5.2, WP-11a): one h1 per route, heading levels that
// never skip on the way down, and a heading in every section of main. Read
// as a screen reader meets them: a heading that is not rendered, or sits
// inside aria-hidden, is left out. axe's heading-order rule runs on top of
// this in e2e/a11y.spec.ts. Default mode.

type Heading = { level: number; text: string }

for (const route of CHECKED_ROUTES) {
  test(`one h1 and no skipped heading level: ${route}`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(expectedStatus(route))
    const at = `${route} at ${viewportName(page.viewportSize()!)}`

    const outline: Heading[] = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6, [role="heading"]')]
        .filter((el) => el.getClientRects().length > 0 && !el.closest('[aria-hidden="true"]'))
        .map((el) => ({
          level: Number(el.getAttribute('aria-level') ?? el.tagName.slice(1)),
          text: (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 50),
        })),
    )
    const shown = outline.map((h) => `h${h.level} ${h.text}`).join('\n')

    expect(outline.filter((h) => h.level === 1), `${at}: exactly one h1\n${shown}`).toHaveLength(1)
    expect(outline[0]?.level, `${at}: the first heading is the h1\n${shown}`).toBe(1)
    const skips: string[] = []
    outline.forEach((h, i) => {
      if (i > 0 && h.level > outline[i - 1].level + 1) skips.push(`h${outline[i - 1].level} "${outline[i - 1].text}" is followed by h${h.level} "${h.text}"`)
    })
    expect(skips, `${at}: heading levels skip\n${skips.join('\n')}\n\nOutline:\n${shown}`).toEqual([])
  })

  test(`every section in main has a heading: ${route}`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(expectedStatus(route))
    const bare = await page.evaluate(() =>
      [...document.querySelectorAll('main section')]
        .filter((s) => !s.querySelector('h1, h2, h3, h4, h5, h6, [role="heading"]'))
        .map((s) => `<section${s.id ? ` id="${s.id}"` : ''}> ${(s.textContent ?? '').trim().slice(0, 40)}`),
    )
    expect(bare, `${route}: sections without a heading`).toEqual([])
  })
}
