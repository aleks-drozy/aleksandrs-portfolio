import type { Page } from '@playwright/test'

// R-04 (plan section 5.6): content never needs JavaScript, a finished
// animation or a lucky scroll position to be visible. These helpers find the
// text and figures a reader can see in the viewport that are not at full
// opacity. Everything in the page runs synchronously and every wait is taken
// from the test side, so the same code works with JavaScript off.

export type Faint = { text: string; tag: string; opacity: number; top: number }

// The resting-contrast rule for the scroll effect (round-2 accessibility
// review, WP-09): nothing more than 48 px above the viewport's bottom edge
// may be under full opacity, at any scroll position, because text that comes
// to rest part transparent fails 1.4.3. The extra 2 px cover rounding.
export const FADE_DISTANCE = 50

// How far apart the scroll positions are that walkForFaint checks.
export const WALK_STEP = 100

// Elements that carry what a reader sees: an element with text of its own,
// an image, or an SVG figure. Each one whose box meets the band from the top of
// the viewport to `bottomInset` px above its bottom edge is returned if its
// effective opacity (its own times every ancestor's) is under 1.
export async function faintInView(page: Page, bottomInset = 0): Promise<Faint[]> {
  return page.evaluate((inset) => {
    const bandBottom = window.innerHeight - inset
    const found: { text: string; tag: string; opacity: number; top: number }[] = []
    for (const el of document.body.querySelectorAll('*')) {
      const ownText = [...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
      if (!ownText && !el.matches('img, svg[role="img"]')) continue
      const style = getComputedStyle(el)
      if (style.visibility !== 'visible' || style.display === 'none') continue
      const box = el.getBoundingClientRect()
      if (box.width === 0 || box.height === 0 || box.bottom <= 0 || box.top >= bandBottom) continue
      let opacity = 1
      for (let node: Element | null = el; node; node = node.parentElement) opacity *= parseFloat(getComputedStyle(node).opacity)
      if (opacity < 0.999) {
        found.push({
          text: (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 60),
          tag: el.tagName.toLowerCase(),
          opacity: Math.round(opacity * 1000) / 1000,
          top: Math.round(box.top),
        })
      }
    }
    return found
  }, bottomInset)
}

const show = (y: number, items: Faint[]) =>
  items.map((f) => `at scroll ${y}: <${f.tag}> "${f.text}" at ${f.top} px has opacity ${f.opacity}`)

// Waits long enough for the browser to paint a new frame after a scroll, so a
// scroll-driven animation has caught up with the new position.
const nextFrames = (page: Page) => page.waitForTimeout(120)

// Scrolls from the top to the bottom of the page in WALK_STEP steps.
// At every stop, everything whose box meets the band ending `bottomInset` px
// above the viewport's bottom edge must be at full opacity; at the last stop
// (the very bottom of the page) the band is the whole viewport. Returns one
// line per problem, and leaves the page at the bottom.
export async function walkForFaint(page: Page, bottomInset: number): Promise<string[]> {
  const problems: string[] = []
  const { scrollHeight, innerHeight } = await page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
  }))
  const last = Math.max(0, scrollHeight - innerHeight)
  for (let y = 0; ; y = Math.min(last, y + WALK_STEP)) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
    await nextFrames(page)
    const at = await page.evaluate(() => Math.round(window.scrollY))
    problems.push(...show(at, await faintInView(page, y === last ? 0 : bottomInset)))
    if (y === last) break
  }
  return problems
}
