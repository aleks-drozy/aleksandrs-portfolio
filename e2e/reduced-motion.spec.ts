import { expect, test, type Page, type Response } from '@playwright/test'
import { describeModes } from './helpers/modes'
import { openFigurePanels, settleAnimations } from './helpers/page'
import { CHECKED_ROUTES, expectedStatus } from './helpers/routes'
import { walkForFaint } from './helpers/visibility'
import { viewportName } from './helpers/viewports'

// R-01 and R-02 (plan section 5.6): with reduced motion on, nothing animates.
// Fig. 01 is fully drawn at first paint, no block fades or moves, and the
// Fig. 02 panels show their static figures without asking for any WebGL code.

// Routes that render Fig. 01.
const FIG_01_ROUTES = ['/', '/projects/fyp-trading-strategy']

// The animations that move something: every scroll-driven one, and every
// time-based one still running. (Under reduced motion the stylesheet cuts any
// transition to 0.01 ms, so a finished one is no motion.)
async function movingAnimations(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    document
      .getAnimations()
      .filter((animation) => animation.timeline !== document.timeline || animation.playState === 'running')
      .map((animation) => {
        const target = (animation.effect as KeyframeEffect | null)?.target
        const name =
          animation instanceof CSSAnimation
            ? animation.animationName
            : animation instanceof CSSTransition
              ? `transition of ${animation.transitionProperty}`
              : 'script animation'
        return `${name} on ${target ? `<${target.tagName.toLowerCase()} class="${target.getAttribute('class') ?? ''}">` : 'nothing'}`
      }),
  )
}

// How much of Fig. 01's width the clip over its curve shows, from 0 to 1: the
// clip rect's width times any horizontal scale on it, over the chart's width.
// (A rect inside a clipPath has no layout box, so it is read from its geometry.)
async function fig01Drawn(page: Page): Promise<number> {
  return page.locator('figure svg[role="img"]').first().evaluate((svg) => {
    const clip = svg.querySelector('clipPath rect') as SVGRectElement | null
    if (!clip) return 0
    const transform = getComputedStyle(clip).transform
    const scale = transform === 'none' ? 1 : new DOMMatrix(transform).a
    return (clip.width.baseVal.value * scale) / (svg as SVGSVGElement).viewBox.baseVal.width
  })
}

describeModes(['reduced-motion'], () => {
  for (const route of CHECKED_ROUTES) {
    test(`nothing animates: ${route}`, async ({ page }) => {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' })
      expect(response?.status()).toBe(expectedStatus(route))
      const viewport = viewportName(page.viewportSize()!)

      // Fig. 01 is whole from the first paint, before any script has run.
      if (FIG_01_ROUTES.includes(route)) {
        expect(await fig01Drawn(page), 'Fig. 01 should be fully drawn at first paint').toBeCloseTo(1, 2)
      }

      await page.waitForLoadState('networkidle')
      await settleAnimations(page)
      if (FIG_01_ROUTES.includes(route)) expect(await fig01Drawn(page)).toBeCloseTo(1, 2)

      // No animation runs, time-based or tied to scrolling.
      expect(await movingAnimations(page), `at ${viewport}`).toEqual([])

      // At every scroll position everything in view is at full opacity.
      const problems = await walkForFaint(page, 0)
      expect(problems, `at ${viewport}:\n${problems.join('\n')}`).toEqual([])
      expect(await movingAnimations(page), `after scrolling, at ${viewport}`).toEqual([])
    })
  }
})

// Script responses that carry the three.js WebGL renderer.
function watchWebGLCode(page: Page): { urls: string[]; done: () => Promise<void> } {
  const urls: string[] = []
  const pending: Promise<void>[] = []
  page.on('response', (response: Response) => {
    if (response.request().resourceType() !== 'script') return
    pending.push(
      response
        .text()
        .then((body) => {
          if (body.includes('WebGLRenderer')) urls.push(response.url())
        })
        .catch(() => undefined),
    )
  })
  return { urls, done: async () => void (await Promise.all(pending)) }
}

describeModes(['reduced-motion'], () => {
  test('Fig. 02 shows static figures and requests no WebGL code', async ({ page }) => {
    const webgl = watchWebGLCode(page)
    const response = await page.goto('/', { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(200)
    expect(await openFigurePanels(page, 'fallback')).toBe(2)
    await expect(page.locator('main canvas')).toHaveCount(0)
    await webgl.done()
    expect(webgl.urls, 'scripts with WebGL code').toEqual([])
  })
})

// The control for the test above: with motion allowed the same panels do load
// the WebGL code, so the watcher can see it.
describeModes(['default'], () => {
  test('with motion allowed, opening Fig. 02 loads the WebGL code', async ({ page }) => {
    const webgl = watchWebGLCode(page)
    const response = await page.goto('/', { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(200)
    await webgl.done()
    expect(webgl.urls, 'no WebGL code before a figure is opened').toEqual([])
    expect(await openFigurePanels(page, 'webgl')).toBe(2)
    await webgl.done()
    expect(webgl.urls.length).toBeGreaterThan(0)
  })
})
