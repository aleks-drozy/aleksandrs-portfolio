import { expect, test, type Page } from '@playwright/test'
import { caseStudies } from '../src/lib/case-studies'
import { findDashes } from '../src/lib/dashes'
import { describeModes, figureKind, THREE_MODES } from './helpers/modes'
import { openFigurePanels, revealAll } from './helpers/page'
import { CHECKED_ROUTES, expectedStatus } from './helpers/routes'

// H-01, rendered half: no en dash, em dash or double hyphen used as a dash in
// what a page shows or says about itself. src/lib/no-dashes.test.ts checks
// the source files with the same rule (src/lib/dashes.ts).
//
// Read per page: the title and every meta tag's content, the JSON-LD, every
// text node in the body (hidden ones too, so a closed menu counts), the
// text in alt, title, aria-label and placeholder attributes, and any CSS
// generated content, so a marker drawn in CSS cannot be a dash either.

type Part = { where: string; text: string }

async function pageText(page: Page): Promise<Part[]> {
  return page.evaluate(() => {
    const parts: Part[] = [{ where: 'title', text: document.title }]
    for (const meta of document.querySelectorAll('meta[content]')) {
      const name = meta.getAttribute('name') ?? meta.getAttribute('property') ?? meta.getAttribute('itemprop') ?? '?'
      parts.push({ where: `meta ${name}`, text: meta.getAttribute('content') ?? '' })
    }
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      parts.push({ where: 'JSON-LD', text: script.textContent ?? '' })
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => (node.parentElement?.closest('script, style, template') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    })
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? ''
      if (text.trim()) parts.push({ where: `text in <${node.parentElement?.tagName.toLowerCase()}>`, text })
    }
    for (const attribute of ['alt', 'title', 'aria-label', 'aria-description', 'placeholder']) {
      for (const el of document.body.querySelectorAll(`[${attribute}]`)) {
        parts.push({ where: `${attribute} on <${el.tagName.toLowerCase()}>`, text: el.getAttribute(attribute) ?? '' })
      }
    }
    for (const el of document.body.querySelectorAll('*')) {
      for (const pseudo of ['::before', '::after', '::marker']) {
        const content = getComputedStyle(el, pseudo).content
        if (content && content !== 'none' && content !== 'normal') {
          parts.push({ where: `${pseudo} on <${el.tagName.toLowerCase()} class="${el.getAttribute('class') ?? ''}">`, text: content })
        }
      }
    }
    return parts
  })
}

function dashes(parts: Part[]): string[] {
  return parts.flatMap((part) =>
    findDashes(part.text).map((hit) => {
      const around = part.text.slice(Math.max(0, hit.index - 30), hit.index + hit.match.length + 30)
      return `${part.where}: ${hit.rule} ${JSON.stringify(hit.match)} in ${JSON.stringify(around)}`
    }),
  )
}

// The checked routes, with every figure panel open, in the three modes (the
// static Fig. 02 figures have captions of their own).
describeModes(THREE_MODES, (mode) => {
  for (const route of CHECKED_ROUTES) {
    test(`no dashes: ${route}`, async ({ page }) => {
      const response = await page.goto(route, { waitUntil: 'networkidle' })
      expect(response?.status()).toBe(expectedStatus(route))
      await openFigurePanels(page, figureKind(mode))
      await revealAll(page)
      const found = dashes(await pageText(page))
      expect(found, found.join('\n')).toEqual([])
    })
  }
})

// Every other case study, as served, in the default mode.
const OTHER_CASE_STUDIES = caseStudies
  .map((cs) => `/projects/${cs.slug}`)
  .filter((route) => !(CHECKED_ROUTES as readonly string[]).includes(route))

test('no dashes: every other case study', async ({ page }) => {
  expect(OTHER_CASE_STUDIES.length).toBeGreaterThan(0)
  const found: string[] = []
  for (const route of OTHER_CASE_STUDIES) {
    const response = await page.goto(route)
    expect(response?.status(), route).toBe(200)
    found.push(...dashes(await pageText(page)).map((line) => `${route} ${line}`))
  }
  expect(found, found.join('\n')).toEqual([])
})
