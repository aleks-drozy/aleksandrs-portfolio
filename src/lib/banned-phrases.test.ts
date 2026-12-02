import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { dataModuleText, sourceFileText, type PlacedText } from './claim-text'

// H-03: none of the banned words and stale phrases appears in what the site
// shows: the data modules (homepage and all 20 case studies) and the text
// the page and component files write themselves, metadata included, and
// the repo's README.md and PRODUCT.md (WP-17).

const ROOT = path.resolve(__dirname, '../..')

// The two documents a visitor to the public repo reads first.
const REPO_DOCS = ['README.md', 'PRODUCT.md']

function pageFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`
    if (entry.isDirectory()) out.push(...pageFiles(rel))
    else if (entry.name.endsWith('.tsx') && !entry.name.includes('.test.')) out.push(rel)
  }
  return out
}

const shown: PlacedText[] = [
  ...dataModuleText(),
  ...[...pageFiles('src/app'), ...pageFiles('src/components')].flatMap((f) => sourceFileText(ROOT, f)),
  ...REPO_DOCS.map((f) => ({ place: `file:${f}`, text: readFileSync(path.join(ROOT, f), 'utf8') })),
]

type Rule = { phrase: string; pattern: RegExp; where?: (place: string) => boolean; why: string }

// The two services whose hosting account was terminated (cv.md: offline since July 2026).
const offlineService = (place: string) => /:(dublin-bikes-forecast|ghost-bus-tracker)$/.test(place)

const RULES: Rule[] = [
  { phrase: 'passionate', pattern: /\bpassionate\b/i, why: 'empty praise' },
  { phrase: 'rockstar', pattern: /\brock ?star\b/i, why: 'empty praise' },
  { phrase: 'ninja', pattern: /\bninja\b/i, why: 'empty praise' },
  { phrase: '10x', pattern: /\b10x\b/i, why: 'empty praise' },
  { phrase: 'guru', pattern: /\bguru\b/i, why: 'empty praise' },
  { phrase: 'live SaaS', pattern: /\blive\s+SaaS\b/i, why: 'Maken is dormant and DailyAtlas is paused' },
  // Any verb: "written", "built" or "coded from scratch" all read as hand-written code.
  { phrase: 'from scratch', pattern: /\bfrom scratch\b/i, why: 'reads as hand-written code (rule 2)' },
  { phrase: 'Solo', pattern: /\bsolo\b/i, why: 'wrong for work built with Claude Code; covers "built solo"' },
  // Alex, 2026-12-02: every project was coded by Claude Code and led by him,
  // Java ones included; his own Java is college work and LeetCode. Nothing
  // may read as code he typed himself, or set his Java projects apart.
  { phrase: 'hand-built', pattern: /\bhand[- ]?(built|written|coded|rolled|made)\b/i, why: 'every project was coded with Claude Code' },
  { phrase: 'I wrote', pattern: /\bI wrote\b/i, why: 'every project was coded with Claude Code' },
  { phrase: 'outside Java', pattern: /\boutside (of )?Java\b|\belsewhere,? I\b|\bin other languages\b/i, why: 'implies his Java projects were typed by hand' },
  { phrase: 'under review', pattern: /\bunder (active )?(maintainer )?review\b/i, why: 'the open pull request sentence is gone (section 4.3)' },
  // The round-2 honesty seat: phrases that promise an explanation no one has confirmed he can give.
  { phrase: 'built to be explained', pattern: /\bbuilt to be explained\b/i, why: 'implies a walk-through that is not confirmed' },
  { phrase: 'walk through', pattern: /\bwalk(s|ed|ing)? (you |me |them )?through\b/i, why: 'implies a walk-through that is not confirmed' },
  { phrase: 'the commit trailers say so', pattern: /\bcommit (trailers|history)\b[^.]*\bsays? so\b/i, why: 'most exhibit repos have no Co-Authored-By trailers' },
  {
    phrase: 'Part-Time beside DLT Capital',
    pattern: /part[- ]time/i,
    where: (place) => place === 'home:experience:DLT Capital',
    why: 'cv.md: a full-time internship',
  },
  {
    phrase: 'paused, for the two offline services',
    pattern: /\bpaus(e|ed|ing)\b|\bsuspend|\bappeal\b|\bresum(e|es|ed)\b/i,
    where: offlineService,
    why: 'cv.md: offline since July 2026, the hosting account was terminated',
  },
]

function hits(rule: Rule, texts: PlacedText[]): string[] {
  return texts
    .filter((t) => (rule.where ? rule.where(t.place) : true))
    .filter((t) => rule.pattern.test(t.text))
    .map((t) => `${t.place}: "${t.text.match(rule.pattern)![0]}" (${rule.why})`)
}

describe('the banned phrase rules', () => {
  it.each([
    ['A passionate 10x engineer', 'passionate'],
    ['Solo: design, agent, infra', 'Solo'],
    ['Ships production full-stack live SaaS', 'live SaaS'],
    ['A job queue written from scratch in Go', 'from scratch'],
    ['A hand-written Java service', 'hand-built'],
    ['Hand-rolled SVG for the chart', 'hand-built'],
    ['I wrote the matching engine', 'I wrote'],
    ['Like my other work outside Java, they were built with Claude Code.', 'outside Java'],
    ['Elsewhere I set the question and what counts as a pass', 'outside Java'],
    ['Built from scratch', 'from scratch'],
    ['Nine more fixes are open under maintainer review.', 'under review'],
    ['the systems-programming piece, built to be explained rather than just to run', 'built to be explained'],
    ['I can walk you through the reasoning on any commit', 'walk through'],
    ['the commit history on these repos says so openly', 'the commit trailers say so'],
  ])('finds "%s"', (text, phrase) => {
    const rule = RULES.find((r) => r.phrase === phrase)!
    expect(hits(rule, [{ place: 'home:intro', text }])).toHaveLength(1)
  })

  it('finds "Part-Time" only on the DLT Capital entry', () => {
    const rule = RULES.find((r) => r.phrase === 'Part-Time beside DLT Capital')!
    expect(hits(rule, [{ place: 'home:experience:DLT Capital', text: 'Software Engineer (Part-Time)' }])).toHaveLength(1)
    expect(hits(rule, [{ place: 'home:experience:Circle K', text: 'Sales Assistant (Part-Time)' }])).toHaveLength(0)
  })

  it('finds "paused" only on the two offline services', () => {
    const rule = RULES.find((r) => r.phrase === 'paused, for the two offline services')!
    expect(hits(rule, [{ place: 'case:ghost-bus-tracker', text: 'Collection is paused.' }])).toHaveLength(1)
    expect(hits(rule, [{ place: 'home:exhibit:dublin-bikes-forecast', text: 'an appeal is filed' }])).toHaveLength(1)
    expect(hits(rule, [{ place: 'case:personal-performance-os', text: 'Paused, feature-complete' }])).toHaveLength(0)
  })

  it('leaves plain words alone', () => {
    const text = 'Directed by me. Designed and built with Claude Code. Checked by tests and CI. Offline since July 2026. I did not hand-write the code.'
    expect(RULES.flatMap((r) => hits(r, [{ place: 'case:ghost-bus-tracker', text }]))).toEqual([])
  })
})

describe('the site', () => {
  it('reads the homepage, all 20 case studies and the page files', () => {
    const places = new Set(shown.map((t) => t.place))
    expect([...places].filter((p) => p.startsWith('case:'))).toHaveLength(20)
    expect(places).toContain('home:experience:DLT Capital')
    // Titles, descriptions and link preview text (WP-13), which until then sat in src/app/layout.tsx.
    expect(places).toContain('meta:home')
    expect(places).toContain('og:home')
    expect(places).toContain('file:README.md')
    expect(places).toContain('file:PRODUCT.md')
    expect([...places].filter((p) => p.startsWith('meta:case:'))).toHaveLength(20)
    expect([...places].filter((p) => p.startsWith('og:case:'))).toHaveLength(20)
  })

  it.each(RULES.map((r) => [r.phrase, r] as const))('never shows "%s"', (_phrase, rule) => {
    const found = hits(rule, shown)
    expect(found, found.join('\n')).toEqual([])
  })
})
