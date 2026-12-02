import { describe, expect, it } from 'vitest'
import { caseStudies } from './case-studies'
import { APPROVED_LINES, ENDINGS, howBuiltLine, LEADS, NOT_STATED_SLUGS } from './how-built'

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

  // Every case study stores lead B, the weaker claim. Only the walk-through
  // gate (src/lib/exhibit-gate.ts, tested in exhibit-gate.test.ts) moves a
  // confirmed exhibit's shown line to lead A.
  it('stores lead B on every stated line', () => {
    for (const cs of caseStudies) {
      if (cs.howBuilt !== 'not-stated') expect(cs.howBuilt.lead, cs.slug).toBe('B')
    }
  })
})
