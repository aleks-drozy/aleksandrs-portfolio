import { expect, test, type Page } from '@playwright/test'
import { hydrated } from './helpers/page'
import { CHECKED_ROUTES, expectedStatus, NOT_FOUND_ROUTE } from './helpers/routes'
import { viewportName } from './helpers/viewports'

// A-09 (plan section 5.2), the part WP-11a's scroll padding answers: no
// focused element sits under the sticky header. scroll-padding-top is the
// header's height plus 16 px on every route that has one, and walking a page
// backwards with Shift+Tab, where the browser brings each stop in from the
// top, leaves every stop's top edge at or below the header's bottom edge.
// On / and a case study, at the core and reflow viewports (1440 x 900,
// 375 x 812 and 320 x 256 among them). The focus ring half of A-09 joins with
// the shared header.

const WALK_ROUTES = ['/', '/projects/options-pricing-engine']
const MAX_STOPS = 400

// The route's sticky header, read as its height and bottom edge.
async function stickyHeader(page: Page) {
  return page.evaluate(() => {
    const header = [...document.querySelectorAll('header')].find((h) => getComputedStyle(h).position === 'sticky')
    if (!header) return null
    const box = header.getBoundingClientRect()
    return { height: box.height, bottom: box.bottom }
  })
}

for (const route of CHECKED_ROUTES) {
  test(`scroll padding is the sticky header plus 16 px: ${route}`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(expectedStatus(route))
    const header = await stickyHeader(page)
    // The not-found page has no header; every other route does.
    if (route !== NOT_FOUND_ROUTE) expect(header, 'the route should have a sticky header').not.toBeNull()
    if (!header) return
    const padding = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop))
    expect(Math.abs(padding - (header.height + 16)), `scroll-padding-top ${padding} px, header ${header.height} px`).toBeLessThanOrEqual(1)
  })
}

for (const route of WALK_ROUTES) {
  test(`Shift+Tab never leaves focus under the sticky header: ${route}`, async ({ page }) => {
    test.setTimeout(120_000)
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(expectedStatus(route))
    await hydrated(page.locator('main a[href]').first())

    // Start from the last focusable element on the page.
    await page.evaluate(() => {
      const all = [...document.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].filter((el) => el.getClientRects().length > 0)
      all[all.length - 1].focus()
    })

    const problems: string[] = []
    let stops = 0
    let ended = ''
    for (; stops < MAX_STOPS; stops++) {
      await page.keyboard.press('Shift+Tab')
      const stop = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null
        if (!el || el === document.body) return { done: true, inHeader: false, top: 0, bottom: 0, name: 'the page body' }
        const header = [...document.querySelectorAll('header')].find((h) => getComputedStyle(h).position === 'sticky')
        const box = el.getBoundingClientRect()
        return {
          done: el.classList.contains('skip-link'),
          inHeader: !!header && header.contains(el),
          top: box.top,
          bottom: header ? header.getBoundingClientRect().bottom : 0,
          name: `<${el.tagName.toLowerCase()}> ${(el.textContent ?? el.getAttribute('aria-label') ?? '').trim().slice(0, 40)}`,
        }
      })
      if (stop.done) {
        ended = stop.name
        break
      }
      if (!stop.inHeader && stop.top < stop.bottom - 0.5) {
        problems.push(`${stop.name} has its top at ${Math.round(stop.top)} px, under the header that ends at ${Math.round(stop.bottom)} px`)
      }
    }
    // The walk crosses the whole page and ends at the skip link, the first stop.
    expect(ended, 'the walk should end at the skip link').toMatch(/^<a> Skip to main content/)
    expect(stops, 'stops passed on the way').toBeGreaterThan(route === '/' ? 40 : 3)
    expect(problems, `at ${viewportName(page.viewportSize()!)}:\n${problems.join('\n')}`).toEqual([])
  })
}
