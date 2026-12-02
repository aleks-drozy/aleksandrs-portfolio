import { expect, test, type Page } from '@playwright/test'
import { alphaOf, banner, headerSurface, LINK_ROW_FROM, menuButton } from './helpers/header'
import { fontsReady, lineBoxes } from './helpers/page'
import { NOT_FOUND_ROUTE } from './helpers/routes'
import { viewportName } from './helpers/viewports'

// M-07 and the header half of A-05 and A-12 (plan sections 3, 5.2 and 5.4,
// WP-11a), at 320, 360, 375, 414, 768, 1023, 1024, 1280 and 1440 wide. One
// shared header on every route: a single row that never wraps, at least
// 16 px between the wordmark and the next control, an opaque background,
// the link row from 1024 (Work, Open source, Experience, Archive, Contact on
// the homepage; All work and Contact elsewhere) then the CV button, and below
// 1024 a CV button 44 px tall beside a 44 x 44 menu button. Default mode.

const ROUTES = ['/', '/archive', '/projects/jobq', NOT_FOUND_ROUTE]
const HOME_ROW = ['Work', 'Open source', 'Experience', 'Archive', 'Contact']
const PAGE_ROW = ['All work', 'Contact']
// A 4rem row and its 1 px rule (--site-header-height).
const HEADER_HEIGHT = 65

async function openRoute(page: Page, route: string) {
  const response = await page.goto(route, { waitUntil: 'networkidle' })
  expect(response?.status()).toBe(route === NOT_FOUND_ROUTE ? 404 : 200)
  await fontsReady(page)
}

// The visible links and buttons in the header row (the closed menu panel is not rendered).
async function controls(page: Page) {
  return banner(page).evaluate((header) =>
    [...header.querySelectorAll<HTMLElement>('a[href], button')]
      .filter((el) => el.getClientRects().length > 0)
      .map((el) => {
        const r = el.getBoundingClientRect()
        return { name: (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom }
      }),
  )
}

for (const route of ROUTES) {
  test(`one row, 16 px after the wordmark, inside the viewport, opaque: ${route}`, async ({ page }) => {
    await openRoute(page, route)
    const at = `${route} at ${viewportName(page.viewportSize()!)}`
    const header = (await banner(page).boundingBox())!
    expect(header.height, `${at}: the header is one ${HEADER_HEIGHT} px row`).toBeLessThanOrEqual(HEADER_HEIGHT + 0.5)

    const found = await controls(page)
    expect(found.length).toBeGreaterThanOrEqual(2)
    const width = await page.evaluate(() => document.documentElement.clientWidth)
    const problems: string[] = []
    for (const c of found) {
      const middle = (c.top + c.bottom) / 2
      if (middle < header.y || middle > header.y + header.height) problems.push(`"${c.name}" sits outside the header row`)
      if (c.left < 0 || c.right > width) problems.push(`"${c.name}" runs outside the ${width} px viewport (${Math.round(c.left)} to ${Math.round(c.right)})`)
    }
    // No control wraps onto a second line.
    const lines = await lineBoxes(banner(page).locator('a[href]:visible, button:visible'))
    lines.forEach((n, i) => {
      if (n > 1) problems.push(`"${found[i]?.name}" wraps onto ${n} lines`)
    })
    // The wordmark is the first control; the next one starts at least 16 px after it.
    const [wordmark, ...rest] = [...found].sort((a, b) => a.left - b.left)
    const next = rest[0]
    if (next && next.left - wordmark.right < 16) problems.push(`"${wordmark.name}" and "${next.name}" are ${Math.round(next.left - wordmark.right)} px apart`)
    expect(problems, `${at}:\n${problems.join('\n')}`).toEqual([])

    const { background, backdrop } = await headerSurface(page)
    expect(alphaOf(background), `${at}: header background ${background}`).toBe(1)
    expect(backdrop).toBe('none')
  })

  test(`the link row from 1024; a CV button and a 44 x 44 menu button below it: ${route}`, async ({ page }) => {
    await openRoute(page, route)
    const at = `${route} at ${viewportName(page.viewportSize()!)}`
    const wide = page.viewportSize()!.width >= LINK_ROW_FROM
    const row = route === '/' ? HOME_ROW : PAGE_ROW
    const cv = banner(page).getByRole('link', { name: /\bCV\b/ })
    await expect(cv.first(), `${at}: a CV control in the header`).toBeVisible()
    await expect(cv.first()).toHaveAttribute('href', '/cv.pdf')

    if (wide) {
      const names = (await controls(page)).map((c) => c.name)
      expect(names.slice(1), `${at}: the link row, then the CV button`).toEqual([...row, 'CV'])
      await expect(menuButton(page)).toBeHidden()
    } else {
      const button = menuButton(page)
      await expect(button, `${at}: the menu button`).toBeVisible()
      const b = (await button.boundingBox())!
      expect(b.width, `${at}: menu button width`).toBeGreaterThanOrEqual(44)
      expect(b.height, `${at}: menu button height`).toBeGreaterThanOrEqual(44)
      const c = (await cv.first().boundingBox())!
      expect(c.height, `${at}: CV button height`).toBeGreaterThanOrEqual(44)
      await expect(banner(page).getByRole('link', { name: 'Contact', exact: true }), `${at}: Contact waits in the menu`).toBeHidden()
    }
  })
}
