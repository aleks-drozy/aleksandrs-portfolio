import { describe, expect, it } from 'vitest'
import { caseStudies } from './case-studies'
import { character, factRows, factText } from './data'
import { EXHIBIT_KEYS, howBuiltFor, selectedWorkNote } from './exhibit-order'
import { APPROVED_LINES, ENDINGS, howBuiltLine, LEADS, NOT_STATED_SLUGS } from './how-built'
import { HOME_DESCRIPTION } from './metadata'
import { HOME_FACTS } from './og-copy'

// H-06: each of the 20 case studies shows a "How it was built" line made only
// from the approved constants, or its slug is on the short not-stated list.
// None says "Solo".

describe('the approved constants', () => {
  it('are the plan’s two leads and three endings, word for word', () => {
    expect(LEADS).toEqual({
      A: 'Designed and directed by me. Built with Claude Code.',
      B: 'Directed by me. Designed and built with Claude Code.',
    })
    expect(ENDINGS).toEqual({ testsAndCi: 'Checked by tests and CI.', tests: 'Checked by tests.', none: '' })
  })

  it('make six lines, each a lead with or without an ending', () => {
    expect(APPROVED_LINES).toHaveLength(6)
    expect(howBuiltLine({ lead: 'B', ending: 'tests' })).toBe('Directed by me. Designed and built with Claude Code. Checked by tests.')
    expect(howBuiltLine({ lead: 'B', ending: 'none' })).toBe(LEADS.B)
    expect(howBuiltLine('not-stated')).toBeUndefined()
  })
})

describe('every case study', () => {
  it('there are 20', () => {
    expect(caseStudies).toHaveLength(20)
  })

  it.each(caseStudies.map((cs) => [cs.slug, cs] as const))('%s shows an approved line, or is on the not-stated list', (slug, cs) => {
    const line = howBuiltLine(cs.howBuilt)
    if (NOT_STATED_SLUGS.includes(slug)) {
      expect(cs.howBuilt).toBe('not-stated')
    } else {
      expect(line).toBeDefined()
      expect(APPROVED_LINES).toContain(line)
    }
    expect(line ?? '').not.toMatch(/solo/i)
  })

  it('only slugs on the not-stated list leave the line out, and the list is short', () => {
    const unstated = caseStudies.filter((cs) => cs.howBuilt === 'not-stated').map((cs) => cs.slug)
    expect(unstated).toEqual([...NOT_STATED_SLUGS])
    expect(NOT_STATED_SLUGS.length).toBeLessThanOrEqual(2)
  })

  // Every case study stores lead B, the weaker claim. Only an exhibit's
  // how-built key (src/lib/exhibit-order.ts, tested in exhibit-order.test.ts)
  // moves its shown line to lead A.
  it('stores lead B on every stated line', () => {
    for (const cs of caseStudies) {
      if (cs.howBuilt !== 'not-stated') expect(cs.howBuilt.lead, cs.slug).toBe('B')
    }
  })
})

// The round-2 board: lead B says "Designed and built with Claude Code", so
// while any project the site shows carries lead B, no sentence that speaks
// for all his work outside Java may say he set the design. The words "the
// design" belong only in the Selected work note, and only once every listed
// exhibit is lead A ("Designed and directed by me").
describe('the sentences about all his work outside Java', () => {
  const DESIGN = /\b(the|my) design\b|\bI design\b|\bdesigned by me\b/i
  const universal = () => [
    ...factRows.filter((r) => r.term === 'How I build').map(factText),
    ...character.filter((c) => c.title === 'How I work with AI').map((c) => c.copy),
    ...HOME_FACTS,
    HOME_DESCRIPTION,
  ]

  it('names each sentence it checks', () => {
    expect(universal().length).toBeGreaterThanOrEqual(4)
  })

  it('claim the design only if no shown project carries lead B', () => {
    const leadB = caseStudies.filter((cs) => {
      const how = howBuiltFor(cs.slug, cs.howBuilt)
      return how !== 'not-stated' && how.lead === 'B'
    })
    if (leadB.length > 0) {
      for (const text of universal()) expect(text, `"${text}" claims the design while ${leadB.length} projects carry lead B`).not.toMatch(DESIGN)
    }
  })

  it('let the Selected work note claim the design only when every listed exhibit is lead A', () => {
    expect(selectedWorkNote()).not.toMatch(DESIGN)
    const allLeadA = Object.fromEntries(Object.keys(EXHIBIT_KEYS).map((slug) => [slug, 'lead-a' as const]))
    expect(selectedWorkNote(allLeadA)).toMatch(DESIGN)
  })
})
