import { expect, test, type Page } from '@playwright/test'
import { CHECKED_ROUTES, expectedStatus } from './helpers/routes'
import { faintInView } from './helpers/visibility'
import { viewportName } from './helpers/viewports'

// R-04 (c) and V-01 (plan sections 5.3 and 5.6): nothing inside the first
// viewport has an entrance effect that starts at opacity 0 or sits in a fade
// block, and the largest element on the first screen is in the server HTML.
// At the core viewports, 375 x 812 and 1440 x 900 among them. Default mode,
// where motion is allowed.

// Elements in the first viewport that an opacity animation (time-based or
// scroll-driven) runs on, read at scroll position 0.
async function fadingInFirstViewport(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = []
    for (const animation of document.getAnimations()) {
      const effect = animation.effect as KeyframeEffect | null
      const target = effect?.target
      if (!effect || !(target instanceof Element)) continue
      const fades = effect.getKeyframes().some((frame) => 'opacity' in frame && Number(frame.opacity) < 1)
      if (!fades) continue
      const box = target.getBoundingClientRect()
      if (box.bottom > 0 && box.top < window.innerHeight && box.width > 0) {
        const name = animation instanceof CSSAnimation ? animation.animationName : 'script animation'
        found.push(`<${target.tagName.toLowerCase()} class="${target.getAttribute('class') ?? ''}"> runs ${name} at ${Math.round(box.top)} px`)
      }
    }
    return found
  })
}

// The text of an HTML document as a reader sees it: tags and comments removed,
// the common entities decoded, whitespace collapsed.
function htmlText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
}

type Largest = { tag: string; text: string; url: string } | null

// The last largest-contentful-paint candidate the browser reported.
async function largestContentfulPaint(page: Page): Promise<Largest> {
  return page.evaluate(
    () =>
      new Promise<Largest>((resolve) => {
        const timer = setTimeout(() => resolve(null), 5_000)
        new PerformanceObserver((list) => {
          const entries = list.getEntries() as (PerformanceEntry & { element: Element | null; url: string })[]
          const last = entries[entries.length - 1]
          if (!last) return
          clearTimeout(timer)
          resolve({
            tag: last.element?.tagName.toLowerCase() ?? '',
            text: (last.element?.textContent ?? '').trim().replace(/\s+/g, ' '),
            url: last.url,
          })
        }).observe({ type: 'largest-contentful-paint', buffered: true })
      }),
  )
}

for (const route of CHECKED_ROUTES) {
  test(`nothing on the first screen fades in: ${route}`, async ({ page }) => {
    // Read as early as the document is parsed, before any script has run,
    // and again once the page has loaded and hydrated.
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' })
    expect(response?.status()).toBe(expectedStatus(route))
    const viewport = viewportName(page.viewportSize()!)
    const early = await faintInView(page)
    const earlyFades = await fadingInFirstViewport(page)

    await page.waitForLoadState('networkidle')
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    const late = await faintInView(page)
    const lateFades = await fadingInFirstViewport(page)

    const problems = [
      ...early.map((f) => `at first parse: <${f.tag}> "${f.text}" at ${f.top} px has opacity ${f.opacity}`),
      ...late.map((f) => `after load: <${f.tag}> "${f.text}" at ${f.top} px has opacity ${f.opacity}`),
      ...earlyFades.map((f) => `at first parse: ${f}`),
      ...lateFades.map((f) => `after load: ${f}`),
    ]
    expect(problems, `at ${viewport}:\n${problems.join('\n')}`).toEqual([])
  })

  test(`the largest element on the first screen is in the server HTML: ${route}`, async ({ page, request }, testInfo) => {
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(expectedStatus(route))
    const largest = await largestContentfulPaint(page)
    expect(largest, 'the browser should report a largest contentful paint').not.toBeNull()

    const html = await (await request.get(route)).text()
    const where = `<${largest!.tag}> "${largest!.text.slice(0, 80)}" ${largest!.url}`
    testInfo.annotations.push({ type: 'largest-contentful-paint', description: `${where} at ${viewportName(page.viewportSize()!)}` })
    if (largest!.url) {
      // An image: its address is in the HTML (as the img src or its preload).
      const url = new URL(largest!.url)
      expect(html.replace(/&amp;/g, '&'), `the largest element is ${where}`).toContain(url.pathname + url.search)
    } else {
      // Text: the same words are in the HTML.
      expect(largest!.text.length, `the largest element is ${where}`).toBeGreaterThan(0)
      expect(htmlText(html), `the largest element is ${where}`).toContain(largest!.text)
    }
  })
}
