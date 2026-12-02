import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from 'next/constants'
import { afterEach, describe, expect, it, vi } from 'vitest'
import config from '../../next.config'
import { caseStudies } from './case-studies'
import { archiveProjects, exhibits, OPEN_SOURCE } from './data'
import {
  archiveList,
  archiveTitle,
  assertExhibitGate,
  gateProblems,
  GATE_CLOSED_NOTE,
  howBuiltFor,
  selectedWork,
  selectedWorkNote,
  selectedWorkTitle,
  WALK_THROUGH,
  type Gate,
  type WalkThrough,
} from './exhibit-gate'
import { howBuiltLine, LEADS } from './how-built'

// H-07 (plan section 4.1, question 7): the exhibit order follows the gate
// file. An exhibit Alex cannot walk through moves to the archive, the first
// three are ones he can, a confirmed exhibit's case study says lead A, and a
// release build fails while any exhibit is unanswered or any of the first
// three is not confirmed.

// The release gate in next.config.ts runs the claims ledger first, and the
// ledger is not closed yet either. This file tests the walk-through gate on
// its own, so the ledger's check is replaced here.
vi.mock('../content/claims-ledger', () => ({ assertReleaseReady: () => undefined }))

const ORDER = exhibits.map((e) => e.slug)
const gateOf = (answer: WalkThrough, overrides: Record<string, WalkThrough> = {}): Gate => ({
  ...Object.fromEntries(ORDER.map((slug) => [slug, answer])),
  ...overrides,
})

describe('the gate file', () => {
  it('holds exactly one answer per exhibit', () => {
    expect(Object.keys(WALK_THROUGH).sort()).toEqual([...ORDER].sort())
  })

  it('holds no answer Alex has not given: all seven are unanswered on 2026-12-02', () => {
    expect(Object.values(WALK_THROUGH).every((a) => a === 'unanswered')).toBe(true)
  })
})

describe('the order Selected work renders', () => {
  it('is the plan’s order while nothing is answered "no"', () => {
    expect(selectedWork().map((e) => e.slug)).toEqual(ORDER)
    expect(archiveList()).toEqual(archiveProjects)
  })

  it('labels Fig. 02, then Exhibit 03 to 08', () => {
    expect(selectedWork().map((e) => e.label)).toEqual(['Fig. 02', 'Exhibit 03', 'Exhibit 04', 'Exhibit 05', 'Exhibit 06', 'Exhibit 07', 'Exhibit 08'])
  })

  it('moves an exhibit answered "no" to the end of the archive, and renumbers the rest', () => {
    const gate = gateOf('confirmed', { jobq: 'no' })
    const work = selectedWork(gate)
    expect(work.map((e) => e.slug)).toEqual(ORDER.filter((slug) => slug !== 'jobq'))
    expect(work.map((e) => e.label)).toEqual(['Fig. 02', 'Exhibit 03', 'Exhibit 04', 'Exhibit 05', 'Exhibit 06', 'Exhibit 07'])
    const archive = archiveList(gate)
    expect(archive).toHaveLength(archiveProjects.length + 1)
    expect(archive.at(-1)).toMatchObject({ slug: 'jobq', status: OPEN_SOURCE })
    expect(archive.at(-1)?.line).toBe(exhibits.find((e) => e.slug === 'jobq')!.line)
  })

  it('gives the third place to the next exhibit he can walk through', () => {
    const gate = gateOf('confirmed', { jobq: 'no', 'irish-property-price-index': 'no' })
    expect(selectedWork(gate).slice(0, 3).map((e) => e.slug)).toEqual(['options-pricing-engine', 'fyp-strategy-engine', 'registry-resolve'])
  })

  it('calls only the figure exhibit "Fig."; without it the numbering still starts at 02', () => {
    const work = selectedWork(gateOf('confirmed', { 'options-pricing-engine': 'no' }))
    expect(work[0]).toMatchObject({ slug: 'fyp-strategy-engine', label: 'Exhibit 02' })
    expect(work.some((e) => e.label.startsWith('Fig.'))).toBe(false)
  })

  it('counts its headings from the lists', () => {
    expect(selectedWorkTitle()).toBe('Seven exhibits, one direction.')
    expect(archiveTitle()).toBe('Twelve more projects, one line each.')
    const gate = gateOf('confirmed', { jobq: 'no' })
    expect(selectedWorkTitle(gate)).toBe('Six exhibits, one direction.')
    expect(archiveTitle(gate)).toBe('13 more projects, one line each.')
  })
})

describe('the "How it was built" lead', () => {
  it('is lead B on every case study while question 7 is unanswered', () => {
    for (const cs of caseStudies) {
      const how = howBuiltFor(cs.slug, cs.howBuilt)
      if (how !== 'not-stated') expect(how.lead, cs.slug).toBe('B')
    }
  })

  it('is lead A only for an exhibit the gate confirms', () => {
    const gate = gateOf('unanswered', { jobq: 'confirmed', 'registry-resolve': 'no' })
    for (const cs of caseStudies) {
      const how = howBuiltFor(cs.slug, cs.howBuilt, gate)
      if (how === 'not-stated') continue
      expect(how.lead, cs.slug).toBe(cs.slug === 'jobq' ? 'A' : 'B')
      // The ending is the case study's own, chosen by fact.
      if (cs.howBuilt !== 'not-stated') expect(how.ending).toBe(cs.howBuilt.ending)
    }
    expect(howBuiltLine(howBuiltFor('jobq', { lead: 'B', ending: 'tests' }, gate))).toBe(`${LEADS.A} Checked by tests.`)
  })

  it('never gives lead A to a project outside the exhibits, whatever the gate says', () => {
    const gate: Gate = { ...gateOf('confirmed'), jarvis: 'confirmed' }
    expect(howBuiltFor('jarvis', { lead: 'B', ending: 'testsAndCi' }, gate)).toEqual({ lead: 'B', ending: 'testsAndCi' })
  })

  it('keeps the shared note at lead B until the gate is closed, then uses the plan’s note', () => {
    expect(selectedWorkNote()).toBe(LEADS.B)
    expect(selectedWorkNote(gateOf('confirmed', { 'prompt-placebo': 'unanswered' }))).toBe(LEADS.B)
    expect(selectedWorkNote(gateOf('confirmed', { 'prompt-placebo': 'no' }))).toBe(GATE_CLOSED_NOTE)
    expect(GATE_CLOSED_NOTE).toBe('I set the question, the design and what counts as a pass. Claude Code writes the code. Tests decide whether it is done.')
  })
})

describe('the release gate', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('lists every unanswered exhibit, and any first-three exhibit not confirmed', () => {
    expect(gateProblems()).toEqual(ORDER.map((slug) => `${slug} is unanswered`).concat(
      ORDER.slice(0, 3).map((slug, i) => `${slug} is number ${i + 1} in Selected work but is not confirmed`),
    ))
    expect(gateProblems(gateOf('confirmed'))).toEqual([])
    expect(gateProblems(gateOf('confirmed', { jobq: 'no', 'alpha-signal-lab': 'no' }))).toEqual([])
    expect(gateProblems({ ...gateOf('confirmed'), 'bond-auction-recompute': 'confirmed' })).toEqual([
      'bond-auction-recompute has an answer but is not an exhibit',
    ])
  })

  it('lets any build through without RELEASE=1', () => {
    expect(() => assertExhibitGate({})).not.toThrow()
    expect(() => assertExhibitGate({ RELEASE: '0' })).not.toThrow()
  })

  it('stops a RELEASE=1 build while any exhibit is unanswered, and names it', () => {
    expect(() => assertExhibitGate({ RELEASE: '1' }, gateOf('confirmed', { 'prompt-placebo': 'unanswered' }))).toThrow(
      /walk-through gate \(question 7\) is not closed[\s\S]*prompt-placebo is unanswered/,
    )
  })

  it('lets a RELEASE=1 build through once every exhibit is answered and the first three are confirmed', () => {
    expect(() => assertExhibitGate({ RELEASE: '1' }, gateOf('confirmed', { 'registry-resolve': 'no' }))).not.toThrow()
  })

  it('is what next.config.ts runs for a production build, and only for one', () => {
    vi.stubEnv('RELEASE', '1')
    expect(() => config(PHASE_PRODUCTION_BUILD)).toThrow(/walk-through gate \(question 7\) is not closed/)
    expect(() => config(PHASE_DEVELOPMENT_SERVER)).not.toThrow()
    vi.stubEnv('RELEASE', '')
    expect(() => config(PHASE_PRODUCTION_BUILD)).not.toThrow()
  })
})
