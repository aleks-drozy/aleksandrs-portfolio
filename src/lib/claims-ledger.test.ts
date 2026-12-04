import { readdirSync } from 'node:fs'
import path from 'node:path'
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from 'next/constants'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  assertReleaseReady,
  ledger,
  NEITHER,
  pendingRows,
  SELF_REPORTED,
  type LedgerRow,
} from '@/content/claims-ledger'
import config from '../../next.config'
import { dataModuleText, numberTokens, sourceFileText, type PlacedText } from './claim-text'
import { verdicts } from './data'

// H-04: every number the site shows, and every listed claim in words, has a
// row in src/content/claims-ledger.ts with its source and its evidence, and a
// release build (RELEASE=1, or Vercel's production build) fails while any
// row is pending.

// next.config.ts runs the exhibit order's check beside the ledger's, and the
// order is not settled yet either. The wiring test below is about the ledger
// alone, so the order reports nothing here (src/lib/exhibit-order.test.ts
// tests it).
vi.mock('./exhibit-order', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./exhibit-order')>()),
  orderReport: () => ({ check: 'the exhibit order', problems: [] }),
}))

const ROOT = path.resolve(__dirname, '../..')

// The source files that put text on a page themselves.
function pageFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`
    if (entry.isDirectory()) out.push(...pageFiles(rel))
    else if (entry.name.endsWith('.tsx') && !entry.name.includes('.test.')) out.push(rel)
  }
  return out
}

const shownText: PlacedText[] = [
  ...dataModuleText(),
  ...[...pageFiles('src/app'), ...pageFiles('src/components')].flatMap((f) => sourceFileText(ROOT, f)),
]

// Every (place, token) pair the site shows.
function shownTokens(): Map<string, Set<string>> {
  const byPlace = new Map<string, Set<string>>()
  for (const { place, text } of shownText) {
    const tokens = byPlace.get(place) ?? new Set<string>()
    for (const t of numberTokens(text)) tokens.add(t)
    byPlace.set(place, tokens)
  }
  return byPlace
}

function textAt(place: string): string {
  return shownText
    .filter((p) => p.place === place)
    .map((p) => p.text)
    .join('\n')
}

describe('reading numbers out of copy', () => {
  it('reads digits, dates, times, versions and exponents as one token each', () => {
    expect(numberTokens('+$28,400 over 72 trades; 2.84e-14 and 5.57e-6; 08:30 daily; v3.0.0 on 2026-07-15')).toEqual([
      '28,400', '72', '2.84e-14', '5.57e-6', '08:30', 'v3.0.0', '2026-07-15',
    ])
  })

  it('leaves signs, units and currency symbols off the token', () => {
    expect(numberTokens('-$15,650, ~$15K, 65µs, 671K, 4.47M, 13.6-15.9%, -3.79pp')).toEqual([
      '15,650', '15', '65', '671', '4.47', '13.6', '15.9', '3.79',
    ])
  })

  it('reads spelled-out numbers, whatever their case', () => {
    expect(numberTokens('Nine exhibits across three markets, zero lost')).toEqual(['nine', 'three', 'zero'])
  })

  it('skips figure and exhibit labels, and digits inside names', () => {
    expect(numberTokens('Fig. 02a, Exhibit 07, NQ1! futures and GSM8K')).toEqual([])
  })

  it('reads "one" before a unit of time, and leaves any other "one" alone', () => {
    expect(numberTokens('Built in one week, one weekend and one day')).toEqual(['one', 'one', 'one'])
    expect(numberTokens('one direction, one mistake, one-minute chart')).toEqual(['one'])
  })
})

describe('the claims ledger', () => {
  const tokens = shownTokens()

  it('reads the whole site: the homepage, all 20 case studies, the figure and the page files', () => {
    const places = [...tokens.keys()]
    expect(places).toContain('home:hero')
    expect(places).toContain('fig:01')
    expect(places).toContain('file:src/app/page.tsx')
    expect(places.filter((p) => p.startsWith('case:'))).toHaveLength(20)
  })

  it('has a row for every number the site shows, in every place it shows it', () => {
    const missing: string[] = []
    for (const [place, set] of tokens) {
      for (const token of set) {
        const covered = ledger.some((r) => r.shown.includes(place) && r.numbers.includes(token))
        if (!covered) missing.push(`${place}  "${token}"`)
      }
    }
    expect(missing, `numbers with no ledger row:\n${missing.join('\n')}`).toEqual([])
  })

  it('names no number or place the site no longer shows', () => {
    const stale: string[] = []
    for (const row of ledger.filter((r) => r.numbers.length > 0)) {
      for (const place of row.shown) {
        const at = tokens.get(place)
        if (!at) stale.push(`${row.id}: place ${place} shows no numbers`)
        else if (!row.numbers.some((t) => at.has(t))) stale.push(`${row.id}: none of its numbers is shown at ${place}`)
      }
      for (const token of row.numbers) {
        if (!row.shown.some((place) => tokens.get(place)?.has(token))) stale.push(`${row.id}: "${token}" is not shown anywhere it names`)
      }
    }
    expect(stale, stale.join('\n')).toEqual([])
  })

  it('finds each quoted claim in words in every place the row names', () => {
    const lost: string[] = []
    for (const row of ledger.filter((r) => r.quote)) {
      for (const place of row.shown) {
        if (!textAt(place).includes(row.quote!)) lost.push(`${row.id}: "${row.quote}" is not at ${place}`)
      }
    }
    expect(lost, lost.join('\n')).toEqual([])
  })

  it('gives every row a unique id, a source and evidence, and every pending row what it waits on', () => {
    const ids = ledger.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const row of ledger) {
      expect(row.claim.trim(), row.id).not.toBe('')
      expect(row.source.trim(), row.id).not.toBe('')
      expect(row.evidence.trim(), row.id).not.toBe('')
      if (row.status === 'pending') expect(row.waitingOn, row.id).toMatch(/^(WP-00b item|WP-\d)/)
      else expect(row.waitingOn, row.id).toBeUndefined()
      // A claim in words that is shown needs a quote the test can find.
      if (row.numbers.length === 0 && row.shown.length > 0) expect(row.quote, row.id).toBeTruthy()
    }
  })

  it('backs every ok claim about Alex with a source file and a public URL or "self-reported"', () => {
    const NOT_ABOUT_ALEX = ['the current year, not a claim about Alex', 'the page (it has three Character panels)', 'the page (a count of its own list)', 'a model input in src/lib/black-scholes.ts, not a result']
    const weak: string[] = []
    for (const row of ledger.filter((r) => r.status === 'ok')) {
      if (NOT_ABOUT_ALEX.includes(row.source)) continue
      if (row.source === NEITHER || !/^(cv\.md|article-digest\.md)/.test(row.source)) weak.push(`${row.id}: source "${row.source}"`)
      const checkable = row.evidence.includes('https://') || row.evidence === SELF_REPORTED || /^each (repo README|row links its pull request)$/.test(row.evidence)
      if (!checkable) weak.push(`${row.id}: evidence "${row.evidence}"`)
    }
    expect(weak, weak.join('\n')).toEqual([])
  })

  it('marks every figure that is in neither source file as pending', () => {
    const wrong = ledger.filter((r) => r.source === NEITHER && r.status !== 'pending').map((r) => r.id)
    expect(wrong).toEqual([])
  })

  it('lists the claims in words the plan names (WP-00b item 8)', () => {
    const ids = ledger.map((r) => r.id)
    for (const id of ['java-strongest', 'funded-account', 'judo-medals', 'judo-coaching', 'agent-built-skipped-test', 'agent-built-role-line']) {
      expect(ids).toContain(id)
    }
    // The six pull request summaries, and one "How it was built" line per case study.
    expect(ids.filter((id) => id.startsWith('oss-summary-'))).toHaveLength(6)
    expect(ids.filter((id) => id.startsWith('how-built-'))).toHaveLength(20)
    // Each study behind the hero number has pre-registration evidence: one row per study.
    expect(ids.filter((id) => id.startsWith('prereg-'))).toHaveLength(verdicts.length)
  })

  it('quotes the AI-agent-built role line exactly', () => {
    const row = ledger.find((r) => r.id === 'agent-built-role-line')
    expect(row?.claim).toBe('Commissioned by Alex. Researched, chosen, designed, written and tested by AI agents.')
  })
})

describe('the release gate', () => {
  const okRow: LedgerRow = { id: 'x', claim: 'x', numbers: [], shown: [], source: 'cv.md, x', evidence: SELF_REPORTED, status: 'ok' }
  const pendingRow: LedgerRow = { ...okRow, id: 'y', status: 'pending', waitingOn: 'WP-00b item 7' }

  afterEach(() => vi.unstubAllEnvs())

  it('lets a preview, development or plain local build through', () => {
    expect(() => assertReleaseReady({}, [pendingRow])).not.toThrow()
    expect(() => assertReleaseReady({ RELEASE: '0' }, [pendingRow])).not.toThrow()
    expect(() => assertReleaseReady({ VERCEL_ENV: 'preview' }, [pendingRow])).not.toThrow()
  })

  it('stops a RELEASE=1 build while a row is pending, and names the row', () => {
    expect(() => assertReleaseReady({ RELEASE: '1' }, [okRow, pendingRow])).toThrow(/the claims ledger \(1\):\n {2}y \(waiting on WP-00b item 7\)/)
  })

  // Fail closed: a merge to master builds on Vercel without RELEASE set.
  it('stops Vercel’s production build the same way, with no RELEASE set', () => {
    expect(() => assertReleaseReady({ VERCEL_ENV: 'production' }, [okRow, pendingRow])).toThrow(/y \(waiting on WP-00b item 7\)/)
  })

  it('lets a release build through once nothing is pending', () => {
    expect(() => assertReleaseReady({ RELEASE: '1' }, [okRow])).not.toThrow()
  })

  it('is what next.config.ts runs for a production build, and only for one', () => {
    vi.stubEnv('RELEASE', '1')
    if (pendingRows().length > 0) expect(() => config(PHASE_PRODUCTION_BUILD)).toThrow(/the claims ledger \(\d+\)/)
    else expect(() => config(PHASE_PRODUCTION_BUILD)).not.toThrow()
    expect(() => config(PHASE_DEVELOPMENT_SERVER)).not.toThrow()
    vi.stubEnv('RELEASE', '')
    vi.stubEnv('VERCEL_ENV', 'production')
    if (pendingRows().length > 0) expect(() => config(PHASE_PRODUCTION_BUILD)).toThrow(/the claims ledger/)
    vi.stubEnv('VERCEL_ENV', 'preview')
    expect(config(PHASE_PRODUCTION_BUILD).headers).toBeTypeOf('function')
  })
})
