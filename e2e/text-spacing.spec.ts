import { expect, test, type Page } from '@playwright/test'
import { fontsReady } from './helpers/page'
import { viewportName } from './helpers/viewports'

// A-07 (plan section 5.2, 1.4.4 and 1.4.12, WP-11a), by the method the
// board named: the WCAG text spacing values injected, at every core
// viewport and at 200% zoom (emulated as a 720 x 450 viewport at device
// scale factor 2), on / and one case study. No element that clips its
// overflow may hold content taller or wider than its box. A scrolling
// region (overflow auto or scroll) is allowed: it scrolls, it does not clip.

const ROUTES = ['/', '/projects/jobq']

// WCAG 2.2 success criterion 1.4.12.
const TEXT_SPACING = `
  * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
  p { margin-bottom: 2em !important; }
`

async function clippedText(page: Page): Promise<string[]> {
  await page.addStyleTag({ content: TEXT_SPACING })
  await fontsReady(page)
  await page.waitForTimeout(100)
  return page.evaluate(() => {
    const found: string[] = []
    for (const el of document.body.querySelectorAll<HTMLElement>('*')) {
      if (!(el.textContent ?? '').trim()) continue
      const style = getComputedStyle(el)
      const clips = (value: string) => value === 'hidden' || value === 'clip'
      if (!clips(style.overflowX) && !clips(style.overflowY)) continue
      const box = el.getBoundingClientRect()
      // A visually hidden label (the skip link at rest, an sr-only name) is meant to be clipped.
      if (box.width <= 1 || box.height <= 1 || style.clipPath !== 'none' || style.display === 'none') continue
      const tall = clips(style.overflowY) && el.scrollHeight > el.clientHeight + 1
      const wide = clips(style.overflowX) && el.scrollWidth > el.clientWidth + 1
      if (tall || wide) {
        found.push(`<${el.tagName.toLowerCase()} class="${el.className}"> ${(el.textContent ?? '').trim().slice(0, 50)}: content ${el.scrollWidth} x ${el.scrollHeight}, box ${el.clientWidth} x ${el.clientHeight}`)
      }
    }
    return found
  })
}

for (const route of ROUTES) {
  test(`no text is clipped with the WCAG text spacing: ${route}`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(200)
    const problems = await clippedText(page)
    expect(problems, `${route} at ${viewportName(page.viewportSize()!)}:\n${problems.join('\n')}`).toEqual([])
  })
}

test.describe('at 200% zoom', () => {
  test.use({ viewport: { width: 720, height: 450 }, deviceScaleFactor: 2 })

  for (const route of ROUTES) {
    test(`no text is clipped with the WCAG text spacing: ${route}`, async ({ page }, testInfo) => {
      test.skip(!testInfo.project.name.endsWith('1440x900'), 'one run is enough: the zoomed viewport is the same in every project')
      const response = await page.goto(route, { waitUntil: 'networkidle' })
      expect(response?.status()).toBe(200)
      const problems = await clippedText(page)
      expect(problems, `${route} at 720 x 450, scale 2:\n${problems.join('\n')}`).toEqual([])
    })
  }
})
