import { expect, test, type Locator, type Page } from '@playwright/test'
import { describeModes } from './helpers/modes'
import { CHECKED_ROUTES } from './helpers/routes'

// R-03 (plan section 5.6): no smooth scrolling anywhere. In-page jumps land at
// once, and after following an exhibit link with Enter the new page is at the
// top and the route announcer carries the new title. The skip link assertion
// joins in WP-11a.
//
// Runs with and without reduced motion: neither may animate a scroll.

const SCROLL_LOG = '__scrollLog'

// Records the window's scroll position at every scroll event from now on.
// A client side navigation keeps the window, so the log survives it.
async function recordScrolls(page: Page): Promise<void> {
  await page.evaluate((key) => {
    const log: number[] = []
    ;(window as unknown as Record<string, number[]>)[key] = log
    window.addEventListener('scroll', () => log.push(Math.round(window.scrollY)), { passive: true })
  }, SCROLL_LOG)
}

async function scrollLog(page: Page): Promise<number[]> {
  return page.evaluate((key) => [...((window as unknown as Record<string, number[]>)[key] ?? [])], SCROLL_LOG)
}

// Waits until no scroll event has arrived for quietMs, so an animated scroll
// has finished (or never started) before the log is judged.
async function scrollsSettled(page: Page, quietMs = 400, timeout = 5_000): Promise<number[]> {
  const begin = Date.now()
  let previous = -1
  let stableSince = Date.now()
  for (;;) {
    const log = await scrollLog(page)
    if (log.length !== previous) {
      previous = log.length
      stableSince = Date.now()
    } else if (Date.now() - stableSince >= quietMs) {
      return log
    }
    if (Date.now() - begin > timeout) throw new Error(`scrolling still going after ${timeout} ms: ${log.join(', ')}`)
    await page.waitForTimeout(50)
  }
}

// Waits until React has hydrated the element and the main thread is idle.
// Before that, a click is handled by the server HTML alone: a link does a full
// page load, and under reduced motion the hydration mismatch that WP-09
// removes swaps the page's DOM mid jump, which logs a second scroll position.
async function hydrated(locator: Locator): Promise<void> {
  await expect
    .poll(() => locator.evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactProps$'))), {
      message: 'the element should be hydrated',
    })
    .toBe(true)
  await locator.page().evaluate(() => new Promise<void>((resolve) => requestIdleCallback(() => resolve(), { timeout: 10_000 })))
}

const distinct = (values: number[]) => [...new Set(values)]

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

describeModes(['default', 'reduced-motion'], () => {
  for (const route of CHECKED_ROUTES) {
    test(`no element asks for smooth scrolling: ${route}`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' })
      const smooth = await page.evaluate(() =>
        [...document.querySelectorAll('*')]
          .filter((el) => getComputedStyle(el).scrollBehavior === 'smooth')
          .map((el) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '')),
      )
      expect(smooth, `elements with scroll-behavior: smooth: ${smooth.join(', ')}`).toEqual([])
    })
  }

  test('an in-page jump lands at once', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    const jump = page.locator('main a[href="#work"]').first()
    await hydrated(jump)
    await recordScrolls(page)

    await jump.click()
    const log = await scrollsSettled(page)
    const finalY = await page.evaluate(() => window.scrollY)

    expect(finalY, 'the jump should move the page').toBeGreaterThan(0)
    // An animated scroll passes through many positions on its way down.
    expect(distinct(log), `scroll positions seen during the jump: ${log.join(', ')}`).toEqual([finalY])
  })

  test('following an exhibit link with Enter lands at the top and announces the new title', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    const homeTitle = await page.title()

    const link = page.locator('#work article a[href^="/projects/"]').first()
    const href = (await link.getAttribute('href'))!
    await hydrated(link)
    await link.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await link.focus()
    const startY = await page.evaluate(() => window.scrollY)
    expect(startY, 'the exhibit link should sit below the first screen').toBeGreaterThan(0)

    // A marker on the window tells a client side navigation from a full reload.
    await page.evaluate(() => ((window as unknown as Record<string, boolean>).__beforeRouteChange = true))
    await recordScrolls(page)
    await page.keyboard.press('Enter')
    await page.waitForURL((url) => url.pathname === href)
    await expect(page.locator('main h1')).toBeVisible()

    expect(
      await page.evaluate(() => (window as unknown as Record<string, boolean>).__beforeRouteChange === true),
      'Enter on the link should navigate on the client, without a full reload',
    ).toBe(true)

    // The new page is at the top, and it got there in one jump.
    const log = await scrollsSettled(page)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    const inBetween = distinct(log).filter((y) => y !== 0 && y !== startY)
    // One other position is allowed: the browser clamps the old offset once
    // when the shorter new page replaces the old one, before the jump to 0.
    expect(inBetween.length, `scroll positions seen on the way to the top: ${log.join(', ')}`).toBeLessThanOrEqual(1)

    // The route announcer (a live region Next.js keeps in a shadow root) names
    // the new page. Next.js reads document.title as the route commits and, if
    // the streamed title has not arrived yet, falls back to the page's h1. Seen
    // both ways at 375 on this site, so either is accepted; nothing else is.
    const newTitle = await page.title()
    const heading = (await page.locator('main h1').innerText()).trim()
    expect(newTitle).not.toBe(homeTitle)
    await expect(page.locator('#__next-route-announcer__')).toHaveText(new RegExp(`^(${escapeRegExp(newTitle)}|${escapeRegExp(heading)})$`))
  })
})
