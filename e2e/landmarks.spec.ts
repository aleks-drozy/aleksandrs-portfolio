import { expect, test, type Page } from '@playwright/test'
import { findDashes } from '../src/lib/dashes'
import { alphaOf, banner, headerSurface } from './helpers/header'
import { CHECKED_ROUTES, expectedStatus } from './helpers/routes'
import { viewportName } from './helpers/viewports'

// A-04 and A-20 (plan section 5.2, WP-11a), and the header half of A-05.
// Every checked route has one banner, one main, one contentinfo and a
// labelled nav; lang="en"; its own title, with no dash; a term before its
// value in every definition list; and an opaque header at the top of the
// page and once scrolled. The skip link, the header, its Contact link and
// its CV control come in the same order on every route. Default mode.
// The title's dash check uses the shared H-01 rule in src/lib/dashes.ts, so
// this file holds no dash character of its own.

for (const route of CHECKED_ROUTES) {
  test(`one banner, main and contentinfo, a labelled nav, lang and a title: ${route}`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(expectedStatus(route))

    await expect(page.getByRole('banner')).toHaveCount(1)
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
    await expect(page.getByRole('navigation', { name: 'Primary' })).toHaveCount(1)
    // Every nav has a name of its own.
    const unnamed = await page.locator('nav').evaluateAll((navs) => navs.filter((n) => !n.getAttribute('aria-label') && !n.getAttribute('aria-labelledby')).length)
    expect(unnamed, 'every nav should be labelled').toBe(0)
    // The banner sits outside main.
    expect(await banner(page).evaluate((el) => !el.closest('main'))).toBe(true)

    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    const title = await page.title()
    expect(title.trim()).not.toBe('')
    expect(findDashes(title), `the title has no dash: ${title}`).toEqual([])

    // In every definition list each value follows a term.
    const orphans = await page.evaluate(() => {
      const found: string[] = []
      for (const dl of document.querySelectorAll('dl')) {
        const items = [...dl.children].flatMap((child) => (child.tagName === 'DIV' ? [...child.children] : [child]))
        let seenTerm = false
        for (const item of items) {
          if (item.tagName === 'DT') seenTerm = true
          if (item.tagName === 'DD' && !seenTerm) found.push((item.textContent ?? '').trim().slice(0, 40))
        }
      }
      return found
    })
    expect(orphans, 'values with no term before them').toEqual([])
  })

  test(`the header is opaque at the top and once scrolled: ${route}`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(expectedStatus(route))
    const at = `${route} at ${viewportName(page.viewportSize()!)}`
    for (const y of [0, 600]) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
      await page.waitForTimeout(150)
      const { background, backdrop } = await headerSurface(page)
      expect(alphaOf(background), `${at}, scrolled ${y} px: header background ${background}`).toBe(1)
      expect(backdrop, `${at}, scrolled ${y} px: no backdrop blur`).toBe('none')
    }
  })
}

// The skip link, the banner, the banner's Contact link and its CV control, in
// document order. Hidden ones count (the closed menu holds Contact below 1024).
async function order(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const header = [...document.querySelectorAll('header')].find((h) => !h.closest('main, article, aside, nav, section'))
    const links = header ? [...header.querySelectorAll('a[href]')] : []
    const named = (pattern: RegExp) => links.find((a) => pattern.test((a.getAttribute('aria-label') ?? a.textContent ?? '').trim()))
    const items: [string, Element | null | undefined][] = [
      ['skip link', document.querySelector('a.skip-link')],
      ['banner', header],
      ['Contact', named(/^Contact$/i)],
      ['CV', named(/\bCV\b/)],
    ]
    const present = items.filter((item): item is [string, Element] => !!item[1])
    present.sort(([, a], [, b]) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    return [...present.map(([name]) => name), ...items.filter(([, el]) => !el).map(([name]) => `missing: ${name}`)]
  })
}

test('the skip link, header, Contact and CV come in the same order on every route', async ({ page }) => {
  const seen: Record<string, string[]> = {}
  for (const route of CHECKED_ROUTES) {
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(expectedStatus(route))
    seen[route] = await order(page)
  }
  const first = seen[CHECKED_ROUTES[0]]
  expect(first.filter((name) => name.startsWith('missing')), `on ${CHECKED_ROUTES[0]}`).toEqual([])
  for (const route of CHECKED_ROUTES) expect(seen[route], `the order on ${route}`).toEqual(first)
})

test('every checked route has its own title', async ({ page }) => {
  const titles: string[] = []
  for (const route of CHECKED_ROUTES) {
    await page.goto(route, { waitUntil: 'domcontentloaded' })
    titles.push(await page.title())
  }
  expect(new Set(titles).size, titles.join('\n')).toBe(titles.length)
})
