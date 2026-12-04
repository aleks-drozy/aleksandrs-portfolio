import { expect, test, type Page } from '@playwright/test'
import { banner, LINK_ROW_FROM, menuButton } from './helpers/header'
import { hydrated } from './helpers/page'
import { viewportName } from './helpers/viewports'

// A-11 outside the figures (plan section 5.2, WP-11a): everything a pointer
// can do in the header, the menu, the Fig. 02 disclosures and the static
// values table, a keyboard can do. Tab walks the header in order; the menu
// opens from the keyboard and Escape closes it and returns focus to its
// button; Enter and Space work each disclosure; the table region takes
// focus and scrolls with the arrow keys. Inside the 3D figures is WP-11b.

const HOME_ROW = ['Work', 'Open source', 'Experience', 'Archive', 'Contact']

const focusedName = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null
    return (el?.getAttribute('aria-label') ?? el?.textContent ?? '').replace(/\s+/g, ' ').trim()
  })

test('Tab walks the header in order, after the skip link', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await hydrated(banner(page).getByRole('link').first())
  const wide = page.viewportSize()!.width >= LINK_ROW_FROM
  const expected = ['Skip to main content', 'A·DROZDOVS', ...(wide ? [...HOME_ROW, 'CV'] : ['CV', 'Menu'])]
  const seen: string[] = []
  for (let i = 0; i < expected.length; i++) {
    await page.keyboard.press('Tab')
    seen.push(await focusedName(page))
  }
  expect(seen, `at ${viewportName(page.viewportSize()!)}`).toEqual(expected)
})

test('the menu opens from the keyboard, Tab enters it, and Escape closes it and returns focus', async ({ page }) => {
  test.skip(page.viewportSize()!.width >= LINK_ROW_FROM, 'the link row shows from 1024; there is no menu')
  await page.goto('/', { waitUntil: 'networkidle' })
  const button = menuButton(page)
  await hydrated(button)
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Tab')
  expect(await focusedName(page)).toBe(HOME_ROW[0])
  await page.keyboard.press('Escape')
  await expect(button).toHaveAttribute('aria-expanded', 'false')
  await expect(button).toBeFocused()
  // Space opens it too.
  await page.keyboard.press('Space')
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(button).toBeFocused()
})

test('Enter and Space open and close each Fig. 02 disclosure', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  const buttons = page.locator('main button[aria-controls]')
  expect(await buttons.count()).toBeGreaterThanOrEqual(2)
  for (const button of await buttons.all()) {
    await hydrated(button)
    await button.focus()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('Enter')
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Space')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
  }
})

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('the static values table is a labelled region that takes focus and scrolls by keyboard', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    const disclosure = page.getByRole('button', { name: /Fig\. 02b/ })
    await hydrated(disclosure)
    await disclosure.click()
    await expect(disclosure).toHaveAttribute('aria-expanded', 'true')
    const region = page.getByRole('region', { name: 'SPY at-the-money values by expiry' })
    await expect(region).toHaveCount(1)
    await expect(region).toHaveAttribute('tabindex', '0')
    // Tab reaches it from the disclosure button.
    await disclosure.focus()
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab')
      if (await region.evaluate((el) => el === document.activeElement)) break
    }
    await expect(region).toBeFocused()
    const { scrollWidth, clientWidth } = await region.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }))
    if (scrollWidth > clientWidth) {
      await page.keyboard.press('ArrowRight')
      await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    }
  })
})
