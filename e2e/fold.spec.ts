import { expect, test, type Locator, type Page } from '@playwright/test'
import { factRows, factText, heroFigure, heroMetrics, site } from '../src/lib/data'
import { fontsReady, lineBoxes } from './helpers/page'
import { specViewports, viewportName } from './helpers/viewports'

// WP-10, the first screen (plan section 3) at the seven fold viewports.
// M-04: "above the fold" means a block's bottom edge is inside the viewport at
// scroll position 0, and the fold rules say which blocks that must hold for at
// each size. The first screen's type scale, order and layout are checked here
// too, and its ARIA snapshot (A-15). Default mode: the layout is the same with
// reduced motion. Each block carries data-first-screen (src/components/Hero.tsx).

const BLOCKS = ['identity', 'headline', 'facts', 'actions', 'lede', 'numbers'] as const
type Block = (typeof BLOCKS)[number]

const BLOCKS_1_TO_4 = BLOCKS.slice(0, 4)

// Plan section 3, "Fold rules". Every size also needs a CV control in view:
// the hero's Download CV button is in block 4, and at 375 the header's CV
// button counts too, but never one inside the closed menu.
const ABOVE_THE_FOLD: Record<string, readonly Block[]> = {
  '1440x900': BLOCKS,
  '1536x730': BLOCKS_1_TO_4,
  '1366x768': BLOCKS_1_TO_4,
  '1366x650': BLOCKS_1_TO_4,
  '1024x700': BLOCKS_1_TO_4,
  '375x812': BLOCKS_1_TO_4,
  '375x667': BLOCKS_1_TO_4,
}

// The space a block must leave below it at the two tightest fold sizes.
const CLEARANCE: Record<string, number> = { '375x667': 8, '1366x650': 8 }

const block = (page: Page, name: Block) => page.locator(`[data-first-screen="${name}"]`)

const INK = 'rgb(18, 21, 28)'
const INK_2 = 'rgb(67, 74, 87)'
const INK_3 = 'rgb(93, 101, 117)'
const COBALT = 'rgb(30, 63, 204)'

async function openHome(page: Page) {
  const response = await page.goto('/', { waitUntil: 'networkidle' })
  expect(response?.status()).toBe(200)
  await fontsReady(page)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
}

type Box = { top: number; bottom: number; left: number; right: number; width: number; height: number }

const box = (locator: Locator): Promise<Box> =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height }
  })

const css = (locator: Locator, property: string) => locator.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property)
const px = async (locator: Locator, property: string) => parseFloat(await css(locator, property))

// The characters on each line of an element's text, each line trimmed, so a
// space where the line breaks is not counted.
function lineTexts(locator: Locator): Promise<string[]> {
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

test('the fold rules name every fold viewport', () => {
  expect(Object.keys(ABOVE_THE_FOLD).sort()).toEqual(specViewports('fold').sort())
})

test('the first screen has its six blocks, in order, and the fold rules hold', async ({ page }) => {
  await openHome(page)
  const viewport = viewportName(page.viewportSize()!)
  const innerHeight = await page.evaluate(() => window.innerHeight)

  // All six blocks are there, visible and in the plan's order: the tie-break
  // has cut nothing (the lede and the numbers are cut only if it must).
  for (const name of BLOCKS) {
    await expect(block(page, name), `block ${name}`).toHaveCount(1)
    await expect(block(page, name), `block ${name}`).toBeVisible()
  }
  const order = await page.locator('[data-first-screen]').evaluateAll((els) => els.map((el) => el.getAttribute('data-first-screen')))
  expect(order).toEqual([...BLOCKS])

  // At the two tightest sizes a block must clear the fold by 8 px, so a
  // font-rendering difference cannot flip the result (round-2 designer review).
  const clearance = CLEARANCE[viewport] ?? 0
  const problems: string[] = []
  for (const name of ABOVE_THE_FOLD[viewport]) {
    const { bottom } = await box(block(page, name))
    if (bottom > innerHeight - clearance) {
      problems.push(`block ${name} ends at ${Math.round(bottom)} px, not ${clearance} px clear of the ${innerHeight} px fold`)
    }
  }

  // A CV control is in view without opening anything.
  const cvControls = page.getByRole('link', { name: /\bCV\b/ })
  let cvInView = 0
  for (const control of await cvControls.all()) {
    if (!(await control.isVisible())) continue
    const { top, bottom } = await box(control)
    if (top >= 0 && bottom <= innerHeight) cvInView++
  }
  if (cvInView === 0) problems.push('no CV control is fully in view at scroll 0')

  expect(problems, `at ${viewport}:\n${problems.join('\n')}`).toEqual([])
})

// The type scale (round-2 designer review): no h2 on the page is set larger
// than the h1, at any fold viewport. The Contact heading once was.
test('no h2 outranks the h1 in size', async ({ page }) => {
  await openHome(page)
  const at = `at ${viewportName(page.viewportSize()!)}`
  const sizes = await page.evaluate(() => {
    const size = (el: Element) => parseFloat(getComputedStyle(el).fontSize)
    return {
      h1: size(document.querySelector('h1')!),
      h2: [...document.querySelectorAll('h2')].map((el) => ({ text: (el.textContent ?? '').trim().slice(0, 40), size: size(el) })),
    }
  })
  expect(sizes.h2.length).toBeGreaterThan(0)
  const larger = sizes.h2.filter((h) => h.size >= sizes.h1).map((h) => `"${h.text}" is ${h.size} px`)
  expect(larger, `${at}: h2s not smaller than the ${sizes.h1} px h1`).toEqual([])
})

test('the first screen keeps the type scale and layout of the spec', async ({ page }) => {
  await openHome(page)
  const { width } = page.viewportSize()!
  const at = `at ${viewportName(page.viewportSize()!)}`
  const phone = width < 768

  // 1. Identity and status: headshot 44 px at 375 (the tie-break's first
  // step), 56 px to 767, 64 px from 768. Name in Fraunces, 20 px, 22 px from
  // 768. Status in Geist 14 px, sentence case, ink-2, at most two lines at 375.
  const identity = block(page, 'identity')
  const headshot = await box(identity.locator('img'))
  const headshotSize = width < 640 ? 44 : width < 768 ? 56 : 64
  expect(Math.round(headshot.width), `${at}: headshot`).toBe(headshotSize)
  expect(Math.round(headshot.height), `${at}: headshot`).toBe(headshotSize)
  const name = identity.getByText(site.name, { exact: true })
  expect(await px(name, 'font-size'), `${at}: name`).toBe(phone ? 20 : 22)
  expect(await css(name, 'font-family'), `${at}: name`).toMatch(/Fraunces/)
  const status = identity.getByText(site.status, { exact: true })
  expect(await px(status, 'font-size'), `${at}: status`).toBe(14)
  expect(await css(status, 'text-transform'), `${at}: status`).toBe('none')
  expect(await css(status, 'color'), `${at}: status`).toBe(INK_2)
  if (width === 375) expect((await lineBoxes(status))[0], `${at}: status lines`).toBeLessThanOrEqual(2)

  // 2. Headline: Fraunces, line height 1.05; 34 px below 640 (three lines at
  // most at 375), 44 px to 1023, 40 px to 1279, 48 px from 1280 (two lines).
  const h1 = block(page, 'headline')
  await expect(h1).toHaveText(`${site.headline} ${site.headlineAccent}`)
  const h1Size = width < 640 ? 34 : width < 1024 ? 44 : width < 1280 ? 40 : 48
  expect(await px(h1, 'font-size'), `${at}: headline`).toBe(h1Size)
  expect(await px(h1, 'line-height'), `${at}: headline line height`).toBeCloseTo(h1Size * 1.05, 1)
  expect(await css(h1, 'font-family'), `${at}: headline`).toMatch(/Fraunces/)
  const h1Lines = (await box(h1)).height / (h1Size * 1.05)
  if (width === 375) expect(Math.round(h1Lines), `${at}: headline lines`).toBeLessThanOrEqual(3)
  else expect(Math.round(h1Lines), `${at}: headline lines`).toBe(2)

  // 3. Fact rows: a definition list, term before value, a hairline between
  // rows. Term in Geist Mono 12 px, uppercase, 0.08em, ink-3. Value in Geist,
  // ink, line height 1.5: 15 px from 768 in a grid with a 7.5rem term column,
  // 14 px and stacked below 768.
  const facts = block(page, 'facts')
  expect(await facts.evaluate((el) => el.tagName)).toBe('DL')
  const rows = facts.locator(':scope > div')
  await expect(rows).toHaveCount(factRows.length)
  for (const [i, fact] of factRows.entries()) {
    const row = rows.nth(i)
    expect(await row.evaluate((el) => [...el.children].map((c) => c.tagName)), `${at}: row ${fact.term}`).toEqual(['DT', 'DD'])
    expect(await px(row, 'border-top-width'), `${at}: hairline over ${fact.term}`).toBe(1)
    const dt = row.locator('dt')
    const dd = row.locator('dd')
    await expect(dt).toHaveText(fact.term)
    await expect(dd).toHaveText(factText(fact))
    expect(await px(dt, 'font-size'), `${at}: term`).toBe(12)
    expect(await css(dt, 'text-transform'), `${at}: term`).toBe('uppercase')
    expect((await px(dt, 'letter-spacing')) / 12, `${at}: term tracking`).toBeCloseTo(0.08, 2)
    expect(await css(dt, 'font-family'), `${at}: term`).toMatch(/Geist ?Mono/i)
    expect(await css(dt, 'color'), `${at}: term`).toBe(INK_3)
    const valueSize = phone ? 14 : 15
    expect(await px(dd, 'font-size'), `${at}: value`).toBe(valueSize)
    expect(await px(dd, 'line-height'), `${at}: value line height`).toBeCloseTo(valueSize * 1.5, 1)
    expect(await css(dd, 'color'), `${at}: value`).toBe(INK)
    const t = await box(dt)
    const d = await box(dd)
    if (phone) {
      expect(d.top, `${at}: ${fact.term} value sits under its term`).toBeGreaterThanOrEqual(t.bottom - 1)
    } else {
      expect(Math.round(t.width), `${at}: term column`).toBe(120)
      expect(d.left, `${at}: ${fact.term} value sits right of its term`).toBeGreaterThanOrEqual(t.right)
      expect(Math.abs(d.top - t.top), `${at}: ${fact.term} term and value share a line`).toBeLessThan(6)
    }
  }

  // 4. Actions: two 46 px buttons side by side; Email, GitHub and LinkedIn on
  // the same row from 768 and on the next line below it.
  const actions = block(page, 'actions')
  const see = actions.getByRole('link', { name: 'See the work' })
  const cv = actions.getByRole('link', { name: 'Download CV' })
  await expect(see).toHaveAttribute('href', '#work')
  await expect(cv).toHaveAttribute('download', 'Aleksandrs-Drozdovs-CV.pdf')
  const s = await box(see)
  const c = await box(cv)
  expect(s.height, `${at}: See the work`).toBeCloseTo(46, 0)
  expect(c.height, `${at}: Download CV`).toBeCloseTo(46, 0)
  expect(Math.abs(s.top - c.top), `${at}: the buttons sit side by side`).toBeLessThan(1)
  expect(c.left, `${at}: the buttons sit side by side`).toBeGreaterThan(s.right)
  for (const label of ['Email', 'GitHub', 'LinkedIn']) {
    const link = await box(actions.getByRole('link', { name: label, exact: true }))
    if (phone) expect(link.top, `${at}: ${label} sits on the next line`).toBeGreaterThanOrEqual(c.bottom)
    else expect(Math.abs(link.top + link.height / 2 - (c.top + c.height / 2)), `${at}: ${label} sits on the button row`).toBeLessThan(2)
    expect(link.height, `${at}: ${label} target`).toBeGreaterThanOrEqual(24)
  }

  // 5. Lede: Geist 16 px, ink-2, at most 48 characters per line, under a
  // hairline that it shares with the numbers.
  const lede = block(page, 'lede')
  await expect(lede).toHaveText(site.lede)
  expect(await px(lede, 'font-size'), `${at}: lede`).toBe(16)
  expect(await css(lede, 'color'), `${at}: lede`).toBe(INK_2)
  const ledeLines = await lineTexts(lede)
  expect(ledeLines.join(' ')).toBe(site.lede)
  for (const line of ledeLines) expect(line.length, `${at}: lede line "${line}"`).toBeLessThanOrEqual(48)
  const strip = lede.locator('xpath=..')
  expect(await px(strip, 'border-top-width'), `${at}: the proof strip's hairline`).toBe(1)
  expect(await strip.locator('[data-first-screen="numbers"]').count(), `${at}: lede and numbers share one strip`).toBe(1)

  // 6. Numbers: each a link to its evidence. Value in Fraunces 30 px, cobalt;
  // label in Geist Mono 12 px, 0.08em, at most two lines.
  const numbers = block(page, 'numbers').getByRole('link')
  await expect(numbers).toHaveCount(heroMetrics.length)
  for (const [i, metric] of heroMetrics.entries()) {
    const link = numbers.nth(i)
    await expect(link).toHaveAttribute('href', metric.href)
    await expect(link).toHaveAccessibleName(`${metric.value} ${metric.label}`)
    const value = link.locator('[data-stat-value]')
    await expect(value).toHaveText(metric.value)
    expect(await px(value, 'font-size'), `${at}: ${metric.value}`).toBe(30)
    expect(await css(value, 'font-family'), `${at}: ${metric.value}`).toMatch(/Fraunces/)
    expect(await css(value, 'color'), `${at}: ${metric.value}`).toBe(COBALT)
    const label = link.getByText(metric.label, { exact: true })
    expect(await px(label, 'font-size'), `${at}: ${metric.label}`).toBe(12)
    expect((await px(label, 'letter-spacing')) / 12, `${at}: ${metric.label} tracking`).toBeCloseTo(0.08, 2)
    expect(await css(label, 'font-family'), `${at}: ${metric.label}`).toMatch(/Geist ?Mono/i)
    expect((await lineBoxes(label))[0], `${at}: "${metric.label}" lines`).toBeLessThanOrEqual(2)
  }

  // Fig. 01, hero variant: beside the six blocks from 1024, below them under
  // it. Caption in Geist Mono 12 px, at most two lines at 375. Three rows, each
  // on its own line; the in-sample figure in ink.
  const figure = page.locator('#top figure[data-figure="hero"]')
  await expect(figure).toBeVisible()
  const f = await box(figure)
  const left = await box(block(page, 'identity').locator('xpath=..'))
  if (width >= 1024) expect(f.left, `${at}: Fig. 01 sits right of the six blocks`).toBeGreaterThanOrEqual(left.right)
  else expect(f.top, `${at}: Fig. 01 sits under the six blocks`).toBeGreaterThanOrEqual(left.bottom)
  const caption = figure.locator('figcaption')
  await expect(caption).toHaveText(`Fig. 01 · ${heroFigure.caption}`)
  expect(await px(caption, 'font-size'), `${at}: caption`).toBe(12)
  expect(await css(caption, 'font-family'), `${at}: caption`).toMatch(/Geist ?Mono/i)
  if (width === 375) expect((await lineBoxes(caption))[0], `${at}: caption lines`).toBeLessThanOrEqual(2)
  const figureRows = figure.locator('dl > div')
  await expect(figureRows).toHaveCount(heroFigure.rows.length)
  let previousBottom = -Infinity
  for (const [i, row] of heroFigure.rows.entries()) {
    const r = await box(figureRows.nth(i))
    expect(r.top, `${at}: "${row.label}" starts its own line`).toBeGreaterThanOrEqual(previousBottom - 1)
    previousBottom = r.bottom
  }
  expect(await css(figure.getByText(heroFigure.rows[0].value, { exact: true }), 'color'), `${at}: in-sample figure`).toBe(INK)
})

// A-15: the first screen's ARIA snapshot. Generated from the data, so it
// follows the copy; it fixes the structure and reading order: name, status,
// the h1, the three terms and values, the buttons and links, the lede, the
// three number links, then Fig. 01 with its rows.
function firstScreenSnapshot(): string {
  // A regex for the text: special characters escaped, and ": " written ":\s"
  // because the template is YAML.
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/: /g, ':\\s')
  // A value with a link in it is text, the link and its target, then text.
  const facts = factRows
    .map((row) => {
      const parts = row.value.map((part) =>
        typeof part === 'string' ? `  - text: /${escape(part)}/` : `  - link "${part.text}":\n    - /url: "${part.href}"`,
      )
      return row.value.length === 1 ? `- term: ${row.term}\n- definition: /${escape(factText(row))}/` : `- term: ${row.term}\n- definition:\n${parts.join('\n')}`
    })
    .join('\n')
  const numbers = heroMetrics.map((m) => `  - listitem:\n    - link "${m.value} ${m.label}":\n      - /url: "${m.href}"`).join('\n')
  const figureRows = heroFigure.rows
    .map((row) =>
      row.link
        ? `  - term: "${row.label}:"\n  - definition:\n    - text: /${escape(row.value)}/\n    - link "${row.link.text}":\n      - /url: ${row.link.href}`
        : `  - term: "${row.label}:"\n  - definition: /${escape(row.value)}/`,
    )
    .join('\n')
  return `
- paragraph: ${site.name}
- paragraph: ${site.status}
- heading "${site.headline} ${site.headlineAccent}" [level=1]
${facts}
- link "See the work":
  - /url: "#work"
- link "Download CV":
  - /url: /cv.pdf
- list:
  - listitem:
    - link "Email"
  - listitem:
    - link "GitHub"
  - listitem:
    - link "LinkedIn"
- paragraph: /${escape(site.lede)}/
- list:
${numbers}
- figure "Fig. 01 · ${heroFigure.caption}":
  - img
${figureRows}
`
}

test('the first screen matches its ARIA snapshot', async ({ page }) => {
  await openHome(page)
  await expect(page.locator('#top')).toMatchAriaSnapshot(firstScreenSnapshot())
  await expect(page.getByRole('link', { name: 'where my Java comes from' })).toHaveAttribute('href', '#skills')
  await expect(page.getByRole('link', { name: 'Read the verdict' })).toHaveAttribute('href', '/projects/fyp-strategy-engine')
})
