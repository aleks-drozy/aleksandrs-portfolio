import { expect, test, type Page } from '@playwright/test'
import { CHECKED_ROUTES, expectedStatus } from './helpers/routes'
import { viewportName } from './helpers/viewports'

// A-10 (plan section 5.2, 2.4.4 and 2.5.3): every link on a checked route has
// a name; the name holds the link's visible words; no arrow glyph is read out
// as part of a name (arrows are decoration, hidden with aria-hidden); and no
// two links share a name while pointing to different places. Links that are
// not rendered (a closed menu) are not read. Default mode.

const ARROW = /[←-⇿⟵-⟿]/

type LinkInfo = { name: string; visible: string; labelled: boolean; href: string }

// The accessible name as this site builds it: aria-label when there is one,
// otherwise the text content without anything inside aria-hidden.
async function links(page: Page): Promise<LinkInfo[]> {
  return page.evaluate(() => {
    const textOf = (node: Node, withHidden: boolean): string => {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ''
      if (!(node instanceof Element)) return ''
      if (!withHidden && node.getAttribute('aria-hidden') === 'true') return ''
      if (getComputedStyle(node).display === 'none') return ''
      return [...node.childNodes].map((child) => textOf(child, withHidden)).join('')
    }
    const tidy = (text: string) => text.replace(/\s+/g, ' ').trim()
    return [...document.querySelectorAll<HTMLAnchorElement>('a[href]')]
      .filter((a) => a.getClientRects().length > 0 && !a.closest('[aria-hidden="true"]'))
      .map((a) => {
        const label = a.getAttribute('aria-label')
        const content = tidy(textOf(a, false))
        return { name: tidy(label ?? content), visible: content, labelled: label !== null, href: a.href }
      })
  })
}

for (const route of CHECKED_ROUTES) {
  test(`link names are distinct, hold their visible words and read no arrows: ${route}`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: 'networkidle' })
    expect(response?.status()).toBe(expectedStatus(route))
    const at = `${route} at ${viewportName(page.viewportSize()!)}`
    const found = await links(page)
    expect(found.length).toBeGreaterThan(0)

    const problems: string[] = []
    for (const link of found) {
      if (!link.name) problems.push(`a link to ${link.href} has no name`)
      if (ARROW.test(link.name)) problems.push(`"${link.name}" (${link.href}) reads an arrow glyph aloud`)
      if (link.labelled && !link.name.toLowerCase().includes(link.visible.toLowerCase())) {
        problems.push(`"${link.name}" does not hold its visible text "${link.visible}"`)
      }
    }
    const byName = new Map<string, Set<string>>()
    for (const link of found) byName.set(link.name.toLowerCase(), (byName.get(link.name.toLowerCase()) ?? new Set()).add(link.href))
    for (const [name, hrefs] of byName) {
      if (hrefs.size > 1) problems.push(`"${name}" names ${hrefs.size} different places: ${[...hrefs].join(', ')}`)
    }
    expect(problems, `${at}:\n${problems.join('\n')}`).toEqual([])
  })
}
