import { expect, test, type Page } from '@playwright/test'
import { LINK_ROW_FROM, MENU_BUTTON_NAME, menuButton, openMenu } from './helpers/header'
import { hydrated } from './helpers/page'
import { viewportName } from './helpers/viewports'

// M-06 and the menu half of A-12 and A-15 (plan sections 5.2 and 5.4,
// WP-11a). Below 1024 the header has a 44 x 44 menu button with a stable
// name and aria-controls. The open panel is never taller than the visible
// viewport: it is capped and scrolls inside, so every item can be reached by
// keyboard and is fully in view when focused, at 667 x 375 and 320 x 256
// too. It closes on Escape, on choosing a link, when focus leaves it, and
// when the page (not the panel) scrolls more than 80 px. Default mode.

const ROUTES = ['/', '/projects/jobq']

async function open(page: Page, route: string) {
  test.skip(page.viewportSize()!.width >= LINK_ROW_FROM, 'the link row shows from 1024; there is no menu')
  const response = await page.goto(route, { waitUntil: 'networkidle' })
  expect(response?.status()).toBe(200)
}

const inView = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement
    const box = el.getBoundingClientRect()
    return { top: box.top, bottom: box.bottom, height: window.innerHeight, name: (el.textContent ?? '').trim() }
  })

for (const route of ROUTES) {
  test(`the menu button is 44 x 44, keeps its name and names its panel: ${route}`, async ({ page }) => {
    await open(page, route)
    const button = menuButton(page)
    await expect(button).toHaveCount(1)
    const box = (await button.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await openMenu(page)
    // The same name open and closed (A-15).
    await expect(page.getByRole('button', { name: MENU_BUTTON_NAME, exact: true })).toHaveAttribute('aria-expanded', 'true')
  })

  test(`the open panel fits the viewport and every item is fully in view when focused: ${route}`, async ({ page }) => {
    await open(page, route)
    const { button, panel } = await openMenu(page)
    const at = `${route} at ${viewportName(page.viewportSize()!)}`
    const bottom = await panel.evaluate((el) => el.getBoundingClientRect().bottom)
    const height = await page.evaluate(() => window.innerHeight)
    expect(bottom, `${at}: the panel ends below the viewport`).toBeLessThanOrEqual(height + 0.5)

    const items = panel.getByRole('link')
    const count = await items.count()
    expect(count).toBeGreaterThan(0)
    await button.focus()
    const problems: string[] = []
    for (let i = 0; i < count; i++) {
      await page.keyboard.press('Tab')
      await expect(items.nth(i)).toBeFocused()
      const item = await inView(page)
      if (item.top < 0 || item.bottom > item.height + 0.5) {
        problems.push(`"${item.name}" spans ${Math.round(item.top)} to ${Math.round(item.bottom)} px in a ${item.height} px viewport`)
      }
    }
    expect(problems, `${at}:\n${problems.join('\n')}`).toEqual([])
  })

  test(`Escape closes the menu and returns focus to its button: ${route}`, async ({ page }) => {
    await open(page, route)
    const { button, panel } = await openMenu(page)
    await panel.getByRole('link').first().focus()
    await page.keyboard.press('Escape')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(panel).toBeHidden()
    await expect(button).toBeFocused()
  })

  test(`choosing a link closes the menu: ${route}`, async ({ page }) => {
    await open(page, route)
    const { panel } = await openMenu(page)
    await panel.getByRole('link', { name: 'Contact', exact: true }).click()
    await page.waitForURL(/#contact$/)
    const button = menuButton(page)
    await hydrated(button)
    await expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  test(`focus leaving the menu closes it: ${route}`, async ({ page }) => {
    await open(page, route)
    const { button, panel } = await openMenu(page)
    await panel.getByRole('link').last().focus()
    await page.keyboard.press('Tab')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  test(`scrolling the page 80 px or more closes it; scrolling the panel does not: ${route}`, async ({ page }) => {
    await open(page, route)
    const { button, panel } = await openMenu(page)
    const scrollable = await panel.evaluate((el) => el.scrollHeight > el.clientHeight)
    if (scrollable) {
      await panel.evaluate((el) => el.scrollBy({ top: 40, behavior: 'instant' }))
      await page.waitForTimeout(150)
      await expect(button, 'scrolling inside the panel keeps it open').toHaveAttribute('aria-expanded', 'true')
    }
    const start = await page.evaluate(() => window.scrollY)
    await page.evaluate(() => window.scrollBy({ top: 40, behavior: 'instant' }))
    await page.waitForTimeout(150)
    await expect(button, 'a small scroll keeps it open').toHaveAttribute('aria-expanded', 'true')
    await page.evaluate((y) => window.scrollTo({ top: y + 120, behavior: 'instant' }), start)
    await expect(button).toHaveAttribute('aria-expanded', 'false')
  })
}
