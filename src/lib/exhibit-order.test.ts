import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from 'next/constants'
import { afterEach, describe, expect, it, vi } from 'vitest'
import config from '../../next.config'
import { caseStudies } from './case-studies'
import { archiveProjects, exhibits, OPEN_SOURCE } from './data'
import {
  allLeadB,
  archiveList,
  archiveTitle,
  assertExhibitOrder,
  EXHIBIT_KEYS,
  howBuiltFor,
  orderProblems,
  selectedWork,
  selectedWorkNote,
  selectedWorkTitle,
  SETTLED_NOTE,
  type ExhibitKey,
  type ExhibitKeys,
} from './exhibit-order'
import { howBuiltLine, LEADS } from './how-built'

// H-07 (plan section 4.1): the exhibit order follows the key file. An exhibit
// keyed to the archive moves there, a lead-a exhibit's case study says lead
// A, and a release build fails while any key is pending, while Selected work
// would be empty, or while the order is neither of the two closed answers:
// the first three listed lead A, or every listed exhibit lead B in the plan's
// order (the plan amendment of 2026-12-02).

// next.config.ts runs the claims ledger's check beside this one, and the
// ledger is not ready yet either. This file tests the exhibit order on its
// own, so the ledger reports nothing here.
vi.mock('../content/claims-ledger', () => ({ ledgerReport: () => ({ check: 'the claims ledger', problems: [] }) }))

const ORDER = exhibits.map((e) => e.slug)
const keysOf = (key: ExhibitKey, overrides: Record<string, ExhibitKey> = {}): ExhibitKeys => ({
  ...Object.fromEntries(ORDER.map((slug) => [slug, key])),
  ...overrides,
})

describe('the key file', () => {
  it('holds exactly one key per exhibit', () => {
    expect(Object.keys(EXHIBIT_KEYS).sort()).toEqual([...ORDER].sort())
  })

  it('holds the answer of 2026-12-02: all seven listed, in the plan’s order, with lead B', () => {
    expect(Object.values(EXHIBIT_KEYS).every((k) => k === 'lead-b')).toBe(true)
    expect(allLeadB()).toBe(true)
    expect(orderProblems()).toEqual([])
  })
})

describe('the order Selected work renders', () => {
  it('is the plan’s order while nothing is keyed to the archive', () => {
    expect(selectedWork().map((e) => e.slug)).toEqual(ORDER)
    expect(archiveList()).toEqual(archiveProjects)
  })

  it('labels Fig. 02, then Exhibit 03 to 08', () => {
    expect(selectedWork().map((e) => e.label)).toEqual(['Fig. 02', 'Exhibit 03', 'Exhibit 04', 'Exhibit 05', 'Exhibit 06', 'Exhibit 07', 'Exhibit 08'])
  })

  it('moves an exhibit keyed to the archive to the end of the archive, and renumbers the rest', () => {
    const keys = keysOf('lead-a', { jobq: 'archive' })
    const work = selectedWork(keys)
    expect(work.map((e) => e.slug)).toEqual(ORDER.filter((slug) => slug !== 'jobq'))
    expect(work.map((e) => e.label)).toEqual(['Fig. 02', 'Exhibit 03', 'Exhibit 04', 'Exhibit 05', 'Exhibit 06', 'Exhibit 07'])
    const archive = archiveList(keys)
    expect(archive).toHaveLength(archiveProjects.length + 1)
    expect(archive.at(-1)).toMatchObject({ slug: 'jobq', status: OPEN_SOURCE })
    expect(archive.at(-1)?.line).toBe(exhibits.find((e) => e.slug === 'jobq')!.line)
  })

  it('gives the third place to the next exhibit still listed', () => {
    const keys = keysOf('lead-a', { jobq: 'archive', 'irish-property-price-index': 'archive' })
    expect(selectedWork(keys).slice(0, 3).map((e) => e.slug)).toEqual(['options-pricing-engine', 'fyp-strategy-engine', 'registry-resolve'])
  })

  it('calls only the figure exhibit "Fig."; without it the numbering still starts at 02', () => {
    const work = selectedWork(keysOf('lead-a', { 'options-pricing-engine': 'archive' }))
    expect(work[0]).toMatchObject({ slug: 'fyp-strategy-engine', label: 'Exhibit 02' })
    expect(work.some((e) => e.label.startsWith('Fig.'))).toBe(false)
  })

  it('counts its headings from the lists', () => {
    expect(selectedWorkTitle()).toBe('Seven exhibits, one direction.')
    expect(archiveTitle()).toBe('Twelve more projects, one line each.')
    const keys = keysOf('lead-a', { jobq: 'archive' })
    expect(selectedWorkTitle(keys)).toBe('Six exhibits, one direction.')
    expect(archiveTitle(keys)).toBe('13 more projects, one line each.')
  })
})

describe('the "How it was built" lead', () => {
  it('is lead B on every case study while no key is lead-a', () => {
    for (const keys of [EXHIBIT_KEYS, keysOf('pending'), keysOf('lead-b')]) {
      for (const cs of caseStudies) {
        const how = howBuiltFor(cs.slug, cs.howBuilt, keys)
        if (how !== 'not-stated') expect(how.lead, cs.slug).toBe('B')
      }
    }
  })

  it('is lead A only for an exhibit keyed lead-a', () => {
    const keys = keysOf('pending', { jobq: 'lead-a', 'registry-resolve': 'archive' })
    for (const cs of caseStudies) {
      const how = howBuiltFor(cs.slug, cs.howBuilt, keys)
      if (how === 'not-stated') continue
      expect(how.lead, cs.slug).toBe(cs.slug === 'jobq' ? 'A' : 'B')
      // The ending is the case study's own, chosen by fact.
      if (cs.howBuilt !== 'not-stated') expect(how.ending).toBe(cs.howBuilt.ending)
    }
    expect(howBuiltLine(howBuiltFor('jobq', { lead: 'B', ending: 'tests' }, keys))).toBe(`${LEADS.A} Checked by tests.`)
  })

  it('never gives lead A to a project outside the exhibits, whatever the keys say', () => {
    const keys: ExhibitKeys = { ...keysOf('lead-a'), jarvis: 'lead-a' }
    expect(howBuiltFor('jarvis', { lead: 'B', ending: 'testsAndCi' }, keys)).toEqual({ lead: 'B', ending: 'testsAndCi' })
  })

  it('keeps the shared note at lead B until every listed exhibit is lead A, then uses the plan’s note', () => {
    expect(selectedWorkNote()).toBe(LEADS.B)
    expect(selectedWorkNote(keysOf('lead-a', { 'prompt-placebo': 'pending' }))).toBe(LEADS.B)
    // Lead B for all is a closed answer, but it does not claim the design.
    expect(selectedWorkNote(keysOf('lead-b'))).toBe(LEADS.B)
    expect(selectedWorkNote(keysOf('lead-a', { 'prompt-placebo': 'lead-b' }))).toBe(LEADS.B)
    expect(selectedWorkNote(keysOf('lead-a', { 'prompt-placebo': 'archive' }))).toBe(SETTLED_NOTE)
    expect(SETTLED_NOTE).toBe('I set the question, the design and what counts as a pass. Claude Code writes the code. Tests decide whether it is done.')
  })
})

describe('the release check', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('lists every pending key, and any first-three exhibit not lead A', () => {
    expect(orderProblems(keysOf('pending'))).toEqual(ORDER.map((slug) => `${slug} has no how-built key yet`).concat(
      ORDER.slice(0, 3).map((slug, i) => `${slug} is number ${i + 1} in Selected work but is not lead A`),
    ))
    expect(orderProblems(keysOf('lead-a'))).toEqual([])
    expect(orderProblems(keysOf('lead-a', { jobq: 'archive', 'alpha-signal-lab': 'archive' }))).toEqual([])
    expect(orderProblems({ ...keysOf('lead-a'), 'bond-auction-recompute': 'lead-a' })).toEqual([
      'bond-auction-recompute has a key but is not an exhibit',
    ])
  })

  it('accepts lead B for every listed exhibit in the plan’s order, the second closed answer', () => {
    expect(orderProblems(keysOf('lead-b'))).toEqual([])
    expect(orderProblems(keysOf('lead-b', { jobq: 'archive' }))).toEqual([])
    // One exhibit still pending keeps the gate shut, and the first-three rule applies again.
    expect(orderProblems(keysOf('lead-b', { 'prompt-placebo': 'pending' }))).toEqual([
      'prompt-placebo has no how-built key yet',
      ...ORDER.slice(0, 3).map((slug, i) => `${slug} is number ${i + 1} in Selected work but is not lead A`),
    ])
  })

  it('keeps the first-three rule for a mix of lead A and lead B', () => {
    expect(orderProblems(keysOf('lead-b', { 'options-pricing-engine': 'lead-a' }))).toEqual([
      'fyp-strategy-engine is number 2 in Selected work but is not lead A',
      'jobq is number 3 in Selected work but is not lead A',
    ])
    expect(orderProblems(keysOf('lead-b', { 'options-pricing-engine': 'lead-a', 'fyp-strategy-engine': 'lead-a', jobq: 'lead-a' }))).toEqual([])
  })

  it('never ships an empty Selected work list', () => {
    expect(orderProblems(keysOf('archive'))).toEqual(['Selected work would be empty: every exhibit is keyed to the archive'])
    expect(allLeadB(keysOf('archive'))).toBe(false)
  })

  it('lets a preview or development build through', () => {
    expect(() => assertExhibitOrder({})).not.toThrow()
    expect(() => assertExhibitOrder({ RELEASE: '0' })).not.toThrow()
    expect(() => assertExhibitOrder({ VERCEL_ENV: 'preview' })).not.toThrow()
  })

  it('stops a RELEASE=1 build while any key is pending, and names it', () => {
    expect(() => assertExhibitOrder({ RELEASE: '1' }, keysOf('lead-a', { 'prompt-placebo': 'pending' }))).toThrow(
      /the exhibit order[\s\S]*prompt-placebo has no how-built key yet/,
    )
  })

  it('stops Vercel’s production build the same way, with no RELEASE set', () => {
    expect(() => assertExhibitOrder({ VERCEL_ENV: 'production' }, keysOf('lead-a', { jobq: 'pending' }))).toThrow(/jobq has no how-built key yet/)
  })

  it('lets a release build through once no key is pending and the first three are lead A', () => {
    expect(() => assertExhibitOrder({ RELEASE: '1' }, keysOf('lead-a', { 'registry-resolve': 'archive' }))).not.toThrow()
  })

  it('lets next.config.ts make a release build with the keys as they stand (the ledger is mocked clean here)', () => {
    vi.stubEnv('RELEASE', '1')
    expect(() => config(PHASE_PRODUCTION_BUILD)).not.toThrow()
    vi.stubEnv('RELEASE', '')
    vi.stubEnv('VERCEL_ENV', 'production')
    expect(() => config(PHASE_PRODUCTION_BUILD)).not.toThrow()
  })

  it('is what next.config.ts runs for a production build, and only for one', async () => {
    vi.resetModules()
    vi.doMock('./exhibit-order', async (importOriginal) => ({
      ...(await importOriginal<typeof import('./exhibit-order')>()),
      orderReport: () => ({ check: 'the exhibit order (src/lib/exhibit-order.ts)', problems: ['jobq has no how-built key yet'] }),
    }))
    try {
      const { default: openConfig } = await import('../../next.config')
      vi.stubEnv('RELEASE', '1')
      expect(() => openConfig(PHASE_PRODUCTION_BUILD)).toThrow(/the exhibit order \(src\/lib\/exhibit-order\.ts\)[\s\S]*jobq has no how-built key yet/)
      expect(() => openConfig(PHASE_DEVELOPMENT_SERVER)).not.toThrow()
      vi.stubEnv('RELEASE', '')
      vi.stubEnv('VERCEL_ENV', 'production')
      expect(() => openConfig(PHASE_PRODUCTION_BUILD)).toThrow(/the exhibit order/)
      vi.stubEnv('VERCEL_ENV', 'preview')
      expect(() => openConfig(PHASE_PRODUCTION_BUILD)).not.toThrow()
    } finally {
      vi.doUnmock('./exhibit-order')
      vi.resetModules()
    }
  })
})
