import { expect, test } from '@playwright/test'
import { CHECKED_ROUTES, expectedStatus } from './helpers/routes'
import { viewportName } from './helpers/viewports'

// A-02 (plan section 5.2, WP-11a): on every checked route the first Tab
// focuses a visible "Skip to main content" link. Activating it moves focus to
// main#main (tabindex -1), and the next Tab lands on the first focusable
// element inside main. The sticky header is outside main. Default mode.

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex="-1"])'
const FIRST_IN_MAIN = 'data-e2e-first-in-main'

for (const route of CHECKED_ROUTES) {
  test(`the skip link is the first Tab stop and moves focus into main: ${route}`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(expectedStatus(route))
    const at = viewportName(page.viewportSize()!)

    const skip = page.getByRole('link', { name: 'Skip to main content', exact: true })
    await expect(skip).toHaveCount(1)
    await expect(skip).toHaveAttribute('href', '#main')
    // Hidden until it has focus.
    expect((await skip.boundingBox())?.width ?? 0, 'the skip link should be hidden before it has focus').toBeLessThanOrEqual(1)

    await page.keyboard.press('Tab')
    await expect(skip, `the first Tab stop at ${at}`).toBeFocused()
    await expect(skip).toBeInViewport({ ratio: 1 })
    const box = (await skip.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(24)
    expect(box.height).toBeGreaterThanOrEqual(24)
    // Nothing covers it, the sticky header included.
    const onTop = await skip.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const shown = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return !!shown && el.contains(shown)
    })
    expect(onTop, 'the focused skip link should be drawn above everything else').toBe(true)

    // The first focusable element inside main, in document order.
    const found = await page.evaluate(
      ({ selector, mark }) => {
        const main = document.querySelector('main#main')
        if (!main) return null
        const first = [...main.querySelectorAll(selector)].find((el) => {
          const style = getComputedStyle(el)
          return el.getClientRects().length > 0 && style.visibility === 'visible'
        })
        first?.setAttribute(mark, '')
        return first ? `<${first.tagName.toLowerCase()}> ${(first.textContent ?? '').trim().slice(0, 40)}` : ''
      },
      { selector: FOCUSABLE, mark: FIRST_IN_MAIN },
    )
    expect(found, 'the route should have main#main').not.toBeNull()
    // Every route has something to Tab to inside main, so the check below always runs.
    expect(found, 'main should hold a visible focusable element').toBeTruthy()

    await page.keyboard.press('Enter')
    const main = page.locator('main#main')
    await expect(main).toBeFocused()
    await expect(main).toHaveAttribute('tabindex', '-1')

    await page.keyboard.press('Tab')
    await expect(page.locator(`[${FIRST_IN_MAIN}]`), `the next Tab should land on ${found}`).toBeFocused()

    // The sticky header is outside main.
    const headerInMain = await page.evaluate(() =>
      [...document.querySelectorAll('header')].some((h) => getComputedStyle(h).position === 'sticky' && !!h.closest('main')),
    )
    expect(headerInMain, 'the sticky header should sit outside main').toBe(false)
  })
}
