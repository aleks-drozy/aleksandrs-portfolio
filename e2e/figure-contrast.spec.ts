import { expect, test, type Page } from '@playwright/test'
import { describeModes } from './helpers/modes'
import { fontsReady, openFigurePanels, settleAnimations } from './helpers/page'
import { viewportName } from './helpers/viewports'

// The round-3 accessibility review: axe cannot see what lies under text that
// sits on an SVG, so it marks those nodes "incomplete". This spec measures
// the real background instead. With reduced motion, or without WebGL, the
// opened Fig. 02a and Fig. 02b panels show their static SVG figures. For
// every piece of text in them (and Fig. 01's two date labels on the first
// screen), it reads the text colour and its real opacity, makes all the text
// in the figure transparent, takes a screenshot of the text's box, and
// computes the contrast of that colour against every pixel behind it. A-01
// and A-05: at least 4.5:1.
//
// The bar is the 5th percentile of those pixels: a hairline or a point
// marker crossing a corner of the box does not fail a label, but a label
// that sits on a coloured area, or is drawn faded, does.

const MIN_RATIO = 4.5
const PERCENTILE = 0.05

type Rgb = [number, number, number]
type Probe = { id: string; text: string; color: Rgb; opacity: number; where: string }

const luminance = ([r, g, b]: Rgb) => {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

const ratio = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const blend = (fg: Rgb, bg: Rgb, alpha: number): Rgb => [0, 1, 2].map((i) => fg[i] * alpha + bg[i] * (1 - alpha)) as Rgb

// Tags every element in the figures that holds text of its own, and reads
// its colour (fill for SVG text) and the product of its own and its
// ancestors' opacity.
async function probes(page: Page, roots: string): Promise<Probe[]> {
  return page.evaluate((selector) => {
    const parse = (value: string): [number, number, number] => {
      const m = value.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/)
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0]
    }
    const out: { id: string; text: string; color: [number, number, number]; opacity: number; where: string }[] = []
    let n = 0
    for (const root of document.querySelectorAll(selector)) {
      root.setAttribute('data-contrast-root', '')
      for (const el of root.querySelectorAll('*')) {
        const own = [...el.childNodes].filter((c) => c.nodeType === Node.TEXT_NODE).map((c) => c.textContent ?? '').join('').trim()
        if (!own) continue
        const style = getComputedStyle(el)
        if (style.display === 'none' || style.visibility === 'hidden') continue
        const svg = el instanceof SVGElement
        let opacity = 1
        for (let node: Element | null = el; node && node !== document.documentElement; node = node.parentElement) {
          opacity *= Number(getComputedStyle(node).opacity)
        }
        const id = `c${n++}`
        el.setAttribute('data-contrast-probe', id)
        out.push({ id, text: own, color: parse(svg ? style.fill : style.color), opacity, where: svg ? 'svg text' : el.tagName.toLowerCase() })
      }
    }
    return out
  }, roots)
}

// Every piece of text in the measured figures, made transparent, so a
// screenshot of a text's box shows only what is behind it.
const HIDE_TEXT = `
  [data-contrast-root], [data-contrast-root] * { color: transparent !important; -webkit-text-fill-color: transparent !important; }
  [data-contrast-root] text { fill: transparent !important; }
`

// The background pixels behind one probe.
async function backgroundPixels(page: Page, id: string): Promise<Rgb[]> {
  const png = await page.locator(`[data-contrast-probe="${id}"]`).screenshot({ animations: 'disabled' })
  return page.evaluate(async (b64) => {
    const img = new Image()
    img.src = `data:image/png;base64,${b64}`
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    const data = ctx.getImageData(0, 0, img.width, img.height).data
    const pixels: [number, number, number][] = []
    for (let i = 0; i < data.length; i += 4) pixels.push([data[i], data[i + 1], data[i + 2]])
    return pixels
  }, png.toString('base64'))
}

function worstRatio(probe: Probe, pixels: Rgb[]): number {
  const ratios = pixels.map((bg) => ratio(blend(probe.color, bg, probe.opacity), bg)).sort((a, b) => a - b)
  return ratios[Math.floor(ratios.length * PERCENTILE)] ?? Infinity
}

async function measure(page: Page, roots: string): Promise<string[]> {
  const failures: string[] = []
  const list = await probes(page, roots)
  expect(list.length, `no text found in ${roots}`).toBeGreaterThan(0)
  await page.addStyleTag({ content: HIDE_TEXT })
  for (const probe of list) {
    const pixels = await backgroundPixels(page, probe.id)
    if (pixels.length === 0) continue
    const worst = worstRatio(probe, pixels)
    if (worst < MIN_RATIO) failures.push(`"${probe.text}" (${probe.where}, opacity ${probe.opacity.toFixed(2)}): ${worst.toFixed(2)}:1`)
  }
  return failures
}

describeModes(['reduced-motion', 'no-webgl'], () => {
  test('the static Fig. 02 figures keep every label at 4.5:1 on its real background', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await fontsReady(page)
    expect(await openFigurePanels(page, 'fallback')).toBe(2)
    await settleAnimations(page)
    const failures = await measure(page, 'main button[aria-expanded="true"][aria-controls] + div figure')
    expect(failures, `at ${viewportName(page.viewportSize()!)}:\n${failures.join('\n')}`).toEqual([])
  })

  test('Fig. 01 on the first screen keeps its date labels at 4.5:1 on their real background', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await fontsReady(page)
    await settleAnimations(page)
    const failures = await measure(page, '#top figure[data-figure="hero"] div.relative')
    expect(failures, `at ${viewportName(page.viewportSize()!)}:\n${failures.join('\n')}`).toEqual([])
  })
})
