import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { ledger } from '@/content/claims-ledger'
import { caseStudies } from './case-studies'
import { numberTokens } from './claim-text'
import { findDashes } from './dashes'
import { site } from './data'
import {
  CASE_CARD_ALT,
  CASE_FIGURES,
  caseCard,
  caseCardText,
  homeCard,
  homeCardText,
  OG_BYLINE,
  OG_COLOURS,
  OG_FONT_DIR,
  OG_FONTS,
  OG_IDENTITY,
  OG_MARGIN,
  OG_MIN_TEXT,
  OG_SIZE,
  OG_TYPE,
} from './og-copy'

// O-01 to O-03 (WP-13): the text, sizes and colours of the link preview
// images, checked before any image is drawn. e2e/metadata.spec.ts fetches
// each image and checks its status, type and pixel size.

const ROOT = path.resolve(__dirname, '../..')
const SLUGS = caseStudies.map((cs) => cs.slug)

const cards = [
  { place: 'og:home', text: homeCardText() },
  ...SLUGS.map((slug) => ({ place: `og:case:${slug}`, text: caseCardText(caseCard(slug)) })),
]

describe('O-01: what each card carries', () => {
  it('the homepage card: the name, "Graduate software engineer, Dublin" and the three facts', () => {
    const card = homeCard()
    expect(card.name).toBe(site.name)
    expect(card.identity).toBe('Graduate software engineer, Dublin')
    expect(card.facts).toHaveLength(3)
    expect(card.facts[0]).toMatch(/^Computer Science and Software Engineering, Maynooth, 2:1$/)
    expect(card.facts[1]).toMatch(/DLT Capital/)
    expect(card.facts[2]).toMatch(/Java/)
    expect(card.facts[2]).toMatch(/Claude Code/)
  })

  it('every case study has a card with its title and his name, and a figure or a status in words', () => {
    expect(Object.keys(CASE_FIGURES).sort()).toEqual([...SLUGS].sort())
    for (const cs of caseStudies) {
      const card = caseCard(cs.slug)
      expect(card.title).toBe(cs.title)
      expect(card.byline).toBe(OG_BYLINE)
      expect(card.byline).toContain(site.name)
      expect(card.figure ?? card.status, cs.slug).toBeTruthy()
    }
  })

  it('a project that is offline, dormant or paused says so on its card', () => {
    expect(caseCard('dublin-bikes-forecast').status).toMatch(/^Offline since July 2026/)
    expect(caseCard('ghost-bus-tracker').status).toMatch(/^Offline since July 2026/)
    expect(caseCard('maken').status).toMatch(/^Dormant/)
    expect(caseCard('personal-performance-os').status).toMatch(/^Paused/)
  })
})

describe('O-02: sizes', () => {
  it('is 1200 x 630 with 64 px margins', () => {
    expect(OG_SIZE).toEqual({ width: 1200, height: 630 })
    expect(OG_MARGIN).toBe(64)
  })

  it('has no text size under 32 px', () => {
    expect(OG_MIN_TEXT).toBe(32)
    for (const [name, px] of Object.entries(OG_TYPE)) expect(px, name).toBeGreaterThanOrEqual(OG_MIN_TEXT)
  })

  it('the renderer takes every font size from OG_TYPE and its padding from OG_MARGIN', () => {
    const code = readFileSync(path.join(ROOT, 'src/lib/og-image.tsx'), 'utf8')
    const sizes = [...code.matchAll(/fontSize:\s*([^,}\s]+)/g)].map((m) => m[1])
    expect(sizes.length).toBeGreaterThan(0)
    for (const s of sizes) expect(s, `fontSize: ${s}`).toMatch(/^OG_TYPE\.\w+$/)
    expect(code).toMatch(/padding:\s*OG_MARGIN\b/)
  })

  it('reads the typefaces from TTF files that exist, so no face falls back unseen', () => {
    expect(OG_FONT_DIR).toBe('node_modules/geist/dist/fonts')
    // og-image.tsx spells the same folder out, so the build traces only it.
    expect(readFileSync(path.join(ROOT, 'src/lib/og-image.tsx'), 'utf8')).toContain(
      `path.join(process.cwd(), ${OG_FONT_DIR.split('/').map((p) => `'${p}'`).join(', ')}, f.file)`,
    )
    for (const font of OG_FONTS) {
      const bytes = readFileSync(path.join(ROOT, OG_FONT_DIR, font.file))
      expect(bytes.subarray(0, 4).toString('hex'), font.file).toBe('00010000')
    }
  })
})

describe('O-03: honest, light and plain', () => {
  it('the background is the light paper token', () => {
    expect(OG_COLOURS.paper).toBe('#f5f7fa')
    const code = readFileSync(path.join(ROOT, 'src/lib/og-image.tsx'), 'utf8')
    expect(code).not.toMatch(/prefers-color-scheme|dark/i)
  })

  it.each(cards.map((c) => [c.place, c] as const))('%s has no dash', (_place, { text }) => {
    for (const t of text) expect(findDashes(t), t).toEqual([])
  })

  it('no card carries a stale or private claim', () => {
    const all = cards.flatMap((c) => c.text).join('\n')
    expect(all).not.toMatch(/790/)
    expect(all).not.toMatch(/live\s+SaaS/i)
    expect(all).not.toMatch(/Open to 2026 roles/i)
    expect(all).not.toMatch(/available now/i)
  })

  it('every card has alt text naming what it shows', () => {
    expect(homeCard().alt).toContain(site.name)
    expect(homeCard().alt).toContain(OG_IDENTITY)
    for (const fact of homeCard().facts) expect(homeCard().alt).toContain(fact)
    expect(CASE_CARD_ALT).toContain(OG_BYLINE)
  })

  // A figure on a card is taken from the claims ledger: each number on it
  // belongs to a row the ledger marks ok and that names the card.
  it.each(cards.map((c) => [c.place, c] as const))('every number on %s is an ok ledger row', (place, { text }) => {
    const missing: string[] = []
    for (const token of new Set(text.flatMap(numberTokens))) {
      const rows = ledger.filter((r) => r.shown.includes(place) && r.numbers.includes(token))
      if (rows.length === 0 || rows.some((r) => r.status !== 'ok')) missing.push(token)
    }
    expect(missing).toEqual([])
  })

  it('no pending ledger row is shown in a search result or on a card', () => {
    const pending = ledger.filter((r) => r.status === 'pending' && r.shown.some((p) => /^(og|meta):/.test(p))).map((r) => r.id)
    expect(pending).toEqual([])
  })

  it('the Job-Hunt Analytics card shows no application count', () => {
    const text = caseCardText(caseCard('job-hunt-analytics')).join(' ')
    expect(text).not.toMatch(/application|interview|rejection/i)
    expect(numberTokens(text)).not.toContain('50')
  })
})
