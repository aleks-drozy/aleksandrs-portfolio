import { expect, type Locator, type Page } from '@playwright/test'
import { hydrated } from './page'

// The shared site header (WP-11a, plan section 3): one banner on every route,
// outside main. From 1024 px it shows the wordmark, the link row and the CV
// button; below 1024 the wordmark, the CV button and a 44 x 44 menu button
// whose panel holds the links.

// Below this width the header shows the menu button instead of the link row (M-07).
export const LINK_ROW_FROM = 1024

export const MENU_BUTTON_NAME = 'Menu'

export const banner = (page: Page): Locator => page.getByRole('banner')

export const menuButton = (page: Page): Locator => banner(page).getByRole('button', { name: MENU_BUTTON_NAME, exact: true })

// Opens the menu and returns its button and the panel the button controls.
export async function openMenu(page: Page): Promise<{ button: Locator; panel: Locator }> {
  const button = menuButton(page)
  await expect(button).toBeVisible()
  await hydrated(button)
  await button.click()
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  const id = await button.getAttribute('aria-controls')
  expect(id, 'the menu button should name its panel in aria-controls').toBeTruthy()
  const panel = page.locator(`[id="${id}"]`)
  await expect(panel).toBeVisible()
  return { button, panel }
}

// The alpha channel of a computed CSS colour: 1 for rgb(), the fourth value for rgba().
export function alphaOf(color: string): number {
  const parts = color.match(/rgba?\(([^)]+)\)/)?.[1].split(/[,\s/]+/).filter(Boolean)
  if (!parts) return color === 'transparent' ? 0 : NaN
  return parts.length === 4 ? parseFloat(parts[3]) : 1
}

// The banner's computed background colour and backdrop filter.
export function headerSurface(page: Page): Promise<{ background: string; backdrop: string }> {
  return banner(page).evaluate((el) => {
    const style = getComputedStyle(el)
    return { background: style.backgroundColor, backdrop: style.backdropFilter || 'none' }
  })
}
