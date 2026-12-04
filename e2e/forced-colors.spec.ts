import { expect, test } from '@playwright/test'
import { LINK_ROW_FROM, menuButton } from './helpers/header'
import { hydrated } from './helpers/page'

// A-19 (plan section 5.2, WP-11a): with forced colours on, the menu button
// still shows its glyph (drawn with strokes in the current text colour, not
// with a background colour, which forced colours paints over), the focus
// ring shows, and the chips keep their borders.

test.use({ forcedColors: 'active' })

test('the menu button still draws its glyph', async ({ page }) => {
  test.skip(page.viewportSize()!.width >= LINK_ROW_FROM, 'the link row shows from 1024; there is no menu button')
  await page.goto('/', { waitUntil: 'networkidle' })
  const button = menuButton(page)
  await expect(button).toBeVisible()
  const glyph = await button.evaluate((el) => {
    const background = getComputedStyle(el).backgroundColor
    const strokes = [...el.querySelectorAll('svg line, svg path, svg polyline, svg rect')].map((shape) => {
      const style = getComputedStyle(shape)
      return { stroke: style.stroke, width: parseFloat(style.strokeWidth), visible: shape.getClientRects().length > 0 }
    })
    return { background, strokes }
  })
  const drawn = glyph.strokes.filter((s) => s.visible && s.stroke !== 'none' && s.width > 0 && s.stroke !== glyph.background)
  expect(drawn.length, `strokes ${JSON.stringify(glyph.strokes)} on ${glyph.background}`).toBeGreaterThanOrEqual(2)
})

test('the focus ring shows on the skip link and the header links', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await hydrated(page.getByRole('banner').getByRole('link').first())
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab')
    const ring = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement
      const style = getComputedStyle(el)
      return { name: (el.textContent ?? '').trim(), style: style.outlineStyle, width: parseFloat(style.outlineWidth) }
    })
    expect(ring.style, `the ring on "${ring.name}"`).not.toBe('none')
    expect(ring.width, `the ring on "${ring.name}"`).toBeGreaterThanOrEqual(2)
  }
})

test('the AI-agent-built chips keep their borders', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  const chips = page.locator('#ai-built li').getByText('AI-agent-built', { exact: true })
  expect(await chips.count()).toBeGreaterThan(0)
  for (const chip of await chips.all()) {
    await expect(chip).toHaveCSS('border-top-style', 'solid')
    await expect(chip).toHaveCSS('border-top-width', '1px')
  }
})
