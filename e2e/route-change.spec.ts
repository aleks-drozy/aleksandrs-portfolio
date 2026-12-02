import { expect, test, type Page } from '@playwright/test'
import { describeModes } from './helpers/modes'
import { hydrated, settleAnimations } from './helpers/page'
import { CHECKED_ROUTES } from './helpers/routes'

// R-03 (plan section 5.6): no smooth scrolling anywhere. In-page jumps land at
// once, and after following an exhibit link with Enter the new page is at the
// top, its first Tab stop is the skip link (added in WP-11a) and the route
// announcer names the new page.
//
// Runs with and without reduced motion: neither may animate a scroll.

const SCROLL_LOG = '__scrollLog'

// One entry per scroll event: the window's scroll position and, when a target
// is given, the distance from the viewport top to the target's top edge.
type ScrollEntry = { y: number; targetTop: number | null }

// Records every scroll event from now on. A client side navigation keeps the
// window, so the log survives it.
async function recordScrolls(page: Page, targetSelector: string | null = null): Promise<void> {
  await page.evaluate(
    ({ key, selector }) => {
      const log: { y: number; targetTop: number | null }[] = []
      ;(window as unknown as Record<string, typeof log>)[key] = log
      window.addEventListener(
        'scroll',
        () => {
          const target = selector ? document.querySelector(selector) : null
          log.push({ y: Math.round(window.scrollY), targetTop: target ? Math.round(target.getBoundingClientRect().top) : null })
        },
        { passive: true },
      )
    },
    { key: SCROLL_LOG, selector: targetSelector },
  )
}

async function scrollLog(page: Page): Promise<ScrollEntry[]> {
  return page.evaluate((key) => [...((window as unknown as Record<string, ScrollEntry[]>)[key] ?? [])], SCROLL_LOG)
}

// Waits until no scroll event has arrived for quietMs, so an animated scroll
// has finished (or never started) before the log is judged.
async function scrollsSettled(page: Page, quietMs = 400, timeout = 5_000): Promise<ScrollEntry[]> {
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
    if (Date.now() - begin > timeout) throw new Error(`scrolling still going after ${timeout} ms: ${show(log)}`)
    await page.waitForTimeout(50)
  }
}

const show = (log: ScrollEntry[]) => log.map((e) => (e.targetTop === null ? `${e.y}` : `${e.y} (target at ${e.targetTop})`)).join(', ')

const distinct = (values: number[]) => [...new Set(values)]

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// How far from its landing line the target may sit at the first scroll event.
// An animated scroll's first frame moves the page a small step, so the target
// is then still hundreds of pixels down.
const LANDING_TOLERANCE = 2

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
    // Playwright scrolls a link into view before it clicks it, and on a short
    // viewport the link sits below the first screen. Bring it into view now,
    // so the only scroll recorded is the jump itself.
    await jump.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    // Late fonts and entrance animations change the layout above the target.
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    await settleAnimations(page)
    const startY = await page.evaluate(() => window.scrollY)

    // Where the target's top edge lands after a jump: the scroll padding plus its scroll margin.
    const landing = await page.locator('#work').evaluate((el) => {
      const px = (value: string) => parseFloat(value) || 0
      return px(getComputedStyle(document.documentElement).scrollPaddingTop) + px(getComputedStyle(el).scrollMarginTop)
    })
    await recordScrolls(page, '#work')

    await jump.click()
    const log = await scrollsSettled(page)

    expect(log.length, 'the jump should move the page').toBeGreaterThan(0)
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(startY)
    // Judged on the first scroll event only. An instant jump has the target at
    // its landing line by then; an animated scroll has it far below. Later
    // events are allowed: when the layout above changes after the jump, the
    // browser moves the page again to keep the target in place, and that is a
    // second jump, not an animation.
    const first = log[0]
    expect(
      Math.abs(first.targetTop! - landing),
      `#work should be at ${landing} px from the top at the first scroll event. Scroll positions seen: ${show(log)}`,
    ).toBeLessThanOrEqual(LANDING_TOLERANCE)
  })

  test('following an exhibit link with Enter lands at the top, starts Tab at the skip link and announces the new page by its title or h1', async ({ page }) => {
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
    const inBetween = distinct(log.map((e) => e.y)).filter((y) => y !== 0 && y !== startY)
    // One other position is allowed: the browser clamps the old offset once
    // when the shorter new page replaces the old one, before the jump to 0.
    expect(inBetween.length, `scroll positions seen on the way to the top: ${show(log)}`).toBeLessThanOrEqual(1)

    // The page's own title arrives (streamed after the route commits) and names
    // the case study shown in its h1.
    const heading = (await page.locator('main h1').innerText()).trim()
    await expect.poll(() => page.title(), { message: 'the new page should have its own title, naming its h1' }).toContain(heading)
    const newTitle = await page.title()
    expect(newTitle).not.toBe(homeTitle)

    // The route announcer (a live region Next.js keeps in a shadow root) reads
    // document.title as the route commits and, if the streamed title has not
    // arrived yet, falls back to the page's h1. Seen both ways at 375 on this
    // site, so either is accepted; nothing else is. WP-13 gives every route its
    // own title and tightens this to the title alone.
    await expect(page.locator('#__next-route-announcer__')).toHaveText(new RegExp(`^(${escapeRegExp(newTitle)}|${escapeRegExp(heading)})$`))

    // The first Tab stop on the new page is its skip link, shown on focus,
    // and the page is still at the top.
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Skip to main content' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport()
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  // A link back to a place on the homepage keeps the keyboard there: after
  // Enter on "Back to all work" (/#work) the page is at #work and the next Tab
  // goes into it, as on a fresh load of /#work, not back to the skip link.
  test('following a link to /#work with Enter starts Tab inside #work', async ({ page }) => {
    await page.goto('/projects/jobq', { waitUntil: 'networkidle' })
    const back = page.locator('main a[href="/#work"]').last()
    await hydrated(back)
    await back.focus()
    await page.evaluate(() => ((window as unknown as Record<string, boolean>).__beforeRouteChange = true))
    await page.keyboard.press('Enter')
    await page.waitForURL((url) => url.pathname === '/' && url.hash === '#work')
    expect(
      await page.evaluate(() => (window as unknown as Record<string, boolean>).__beforeRouteChange === true),
      'Enter on the link should navigate on the client, without a full reload',
    ).toBe(true)
    await scrollsSettled(page)
    await expect.poll(() => page.locator('#work').evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBeLessThan(200)

    await page.keyboard.press('Tab')
    const inWork = await page.evaluate(() => {
      const el = document.activeElement
      return { inside: !!el && !!document.getElementById('work')?.contains(el), name: (el?.textContent ?? '').trim().slice(0, 40) }
    })
    expect(inWork.inside, `the next Tab landed on "${inWork.name}", outside #work`).toBe(true)
  })
})
