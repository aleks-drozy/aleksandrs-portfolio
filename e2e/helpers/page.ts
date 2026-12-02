import { expect, type Download, type Locator, type Page, type Request } from '@playwright/test'
import { WEBGL_REQUEST_COUNTER } from './modes'

// Disclosure buttons (Fig. 02a, Fig. 02b) in main. The menu button carries
// aria-controls too, but it sits in the header, outside main.
const CLOSED_DISCLOSURE = 'main button[aria-expanded="false"][aria-controls]'

// Waits until React has hydrated the element and the main thread is idle.
// Before that, a click is handled by the server HTML alone: a disclosure
// button does nothing and a link does a full page load.
export async function hydrated(locator: Locator): Promise<void> {
  await expect
    .poll(() => locator.evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactProps$'))), {
      message: 'the element should be hydrated',
      timeout: 20_000,
    })
    .toBe(true)
  await locator.page().evaluate(() => new Promise<void>((resolve) => requestIdleCallback(() => resolve(), { timeout: 10_000 })))
}

// Tracks requests from the moment it is called. quiet() resolves once nothing
// has been in flight for quietMs. (page.waitForLoadState('networkidle') cannot
// do this: after the first load it resolves at once.)
export function trackNetwork(page: Page) {
  const inFlight = new Set<Request>()
  let lastChange = Date.now()
  const started = (request: Request) => {
    inFlight.add(request)
    lastChange = Date.now()
  }
  const ended = (request: Request) => {
    inFlight.delete(request)
    lastChange = Date.now()
  }
  page.on('request', started)
  page.on('requestfinished', ended)
  page.on('requestfailed', ended)
  return {
    async quiet(quietMs = 500, timeout = 20_000): Promise<void> {
      const begin = Date.now()
      try {
        while (inFlight.size > 0 || Date.now() - lastChange < quietMs) {
          if (Date.now() - begin > timeout) {
            throw new Error(`network still busy after ${timeout} ms: ${[...inFlight].map((r) => r.url()).join(', ')}`)
          }
          await new Promise((resolve) => setTimeout(resolve, 50))
        }
      } finally {
        page.off('request', started)
        page.off('requestfinished', ended)
        page.off('requestfailed', ended)
      }
    },
  }
}

const webglRequests = (page: Page) =>
  page.evaluate((key) => (window as unknown as Record<string, number | undefined>)[key] ?? null, WEBGL_REQUEST_COUNTER)

// Opens every closed disclosure in main and waits until each panel shows what
// this mode should show: a WebGL canvas, or the static SVG figure.
// Returns how many panels were opened (0 on routes without figures).
export async function openFigurePanels(page: Page, kind: 'webgl' | 'fallback'): Promise<number> {
  const network = trackNetwork(page)
  const requestsBefore = await webglRequests(page)
  const panelIds: string[] = []
  const closed = page.locator(CLOSED_DISCLOSURE)
  while ((await closed.count()) > 0) {
    const button = closed.first()
    const id = await button.getAttribute('aria-controls')
    // A click before hydration is lost, and the expectation below would not retry it.
    await hydrated(button)
    await button.click()
    await expect(page.locator(`button[aria-controls="${id}"]`)).toHaveAttribute('aria-expanded', 'true')
    panelIds.push(id!)
  }
  // The figures load their scene code on demand; let it arrive and run.
  await network.quiet()
  for (const id of panelIds) {
    const panel = page.locator(`[id="${id}"]`)
    if (kind === 'webgl') {
      await expect(panel.locator('canvas'), `panel ${id} should render its WebGL scene`).toHaveCount(1, { timeout: 20_000 })
    } else {
      await expect(panel.locator('svg[role="img"]').first(), `panel ${id} should show its static figure`).toBeVisible()
    }
  }
  if (kind === 'fallback') {
    // Under the no-WebGL init script every scene asks for a context before it
    // picks its fallback, so the count proves each scene has made its choice.
    if (requestsBefore !== null && panelIds.length > 0) {
      await expect.poll(() => webglRequests(page), { message: 'each figure should ask for WebGL once' }).toBeGreaterThanOrEqual(requestsBefore + panelIds.length)
    }
    for (const id of panelIds) {
      await expect(page.locator(`[id="${id}"] canvas`), `panel ${id} should not draw a canvas`).toHaveCount(0)
    }
  }
  return panelIds.length
}

// Scrolls through the whole page so anything that loads or starts on scroll
// does, returns to the top, and waits for time-based animations and
// transitions to end. The CSS scroll effect (WP-09) follows the scroll
// position, so back at the top the blocks below the first screen sit 8 px low
// again; a check that reads every block as a visitor sees it once scrolled to
// calls showAtRest() as well.
export async function revealAll(page: Page): Promise<void> {
  await page.evaluate(async () => {
    // 'instant' overrides any CSS smooth scrolling, so each jump lands at once.
    const jump = (top: number) => window.scrollTo({ top, behavior: 'instant' })
    const step = Math.max(200, Math.floor(window.innerHeight * 0.6))
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      jump(y)
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 30)))
    }
    jump(document.documentElement.scrollHeight)
    await new Promise((resolve) => setTimeout(resolve, 100))
    jump(0)
  })
  await settleAnimations(page)
}

// The class of the CSS scroll effect (globals.css). It moves a block 8 px and
// never touches its opacity.
export const SCROLL_FADE = 'scroll-fade'

// Puts every scroll effect block in the state it reaches once scrolled into
// view (no offset), whatever the scroll position. For checks that read the
// whole page at once, such as the axe scan: the effect itself is
// checked by e2e/scroll-fade.spec.ts.
export async function showAtRest(page: Page): Promise<void> {
  await page.addStyleTag({ content: `.${SCROLL_FADE} { animation: none !important; }` })
}

// Waits until no time-based animation or transition is running, and stays
// quiet for three checks in a row, so a transition that starts late is caught
// too. Scroll-driven animations (the scroll fade) follow the scroll position,
// not time, so they are not waited for.
export async function settleAnimations(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const pause = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 50)))
    let quiet = 0
    for (let i = 0; i < 200 && quiet < 3; i++) {
      const running = document
        .getAnimations()
        .filter((a) => a.timeline === document.timeline)
        .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity)
      if (running.length === 0) {
        quiet++
        await pause()
      } else {
        quiet = 0
        await Promise.all(running.map((a) => a.finished.catch(() => undefined)))
      }
    }
  })
}

export async function documentSize(page: Page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollHeight: document.documentElement.scrollHeight,
  }))
}

export type PageProblem = {
  kind: 'console-error' | 'console-warning' | 'page-error' | 'request-failed' | 'bad-status'
  text: string
  url?: string
  resourceType?: string
}

// Collects console errors and warnings, uncaught page errors, failed requests
// and error responses from the moment it is called.
export function watchPage(page: Page): PageProblem[] {
  const problems: PageProblem[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push({ kind: 'console-error', text: msg.text(), url: msg.location().url })
    if (msg.type() === 'warning') problems.push({ kind: 'console-warning', text: msg.text(), url: msg.location().url })
  })
  page.on('pageerror', (error) => problems.push({ kind: 'page-error', text: error.message }))
  page.on('requestfailed', (request) =>
    problems.push({
      kind: 'request-failed',
      text: `${request.failure()?.errorText ?? 'failed'} ${request.url()}`,
      url: request.url(),
      resourceType: request.resourceType(),
    }),
  )
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push({ kind: 'bad-status', text: `${response.status()} ${response.url()}`, url: response.url() })
  })
  return problems
}

// Resolves with the first download started by the page or by any page it opens
// (a CV link with target="_blank" downloads in the new tab).
export function waitForAnyDownload(page: Page, timeout = 15_000): Promise<Download> {
  const context = page.context()
  return new Promise<Download>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no download within ${timeout} ms`)), timeout)
    const done = (download: Download) => {
      clearTimeout(timer)
      resolve(download)
    }
    page.once('download', done)
    context.on('page', (opened) => opened.once('download', done))
  })
}

// The characters on each line of an element's text, each line trimmed, so a
// space where the line breaks is not counted.
export function lineTexts(locator: Locator): Promise<string[]> {
  return locator.evaluate((el) => {
    const lines: { top: number; text: string }[] = []
    const range = document.createRange()
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? ''
      for (let i = 0; i < text.length; i++) {
        range.setStart(node, i)
        range.setEnd(node, i + 1)
        const rect = [...range.getClientRects()].find((r) => r.height > 0)
        if (!rect) continue
        const line = lines.find((l) => Math.abs(l.top - rect.top) < rect.height / 2)
        if (line) line.text += text[i]
        else lines.push({ top: rect.top, text: text[i] })
      }
    }
    return lines.sort((a, b) => a.top - b.top).map((l) => l.text.trim())
  })
}

// Resolves once the page's web fonts have loaded, so text is measured in the
// face it is shown in.
export async function fontsReady(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready
  })
}

// How many line boxes each element's text takes up. The text's client rects
// are taken top to bottom; a rect starts a new line when its top is more
// than half its own height below the current line's top. (Grouping by
// vertical overlap would miss a wrap in tightly set text, where the glyph
// boxes of two lines overlap.)
export async function lineBoxes(locator: Locator): Promise<number[]> {
  return locator.evaluateAll((elements) =>
    elements.map((element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0).sort((a, b) => a.top - b.top)
      let lines = 0
      let lineTop = -Infinity
      for (const rect of rects) {
        if (rect.top - lineTop > rect.height / 2) {
          lines++
          lineTop = rect.top
        }
      }
      return lines
    }),
  )
}
