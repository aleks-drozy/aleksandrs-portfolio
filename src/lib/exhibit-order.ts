// The exhibit order (plan section 4.1, H-07).
//
// Selected work shows the exhibits in the plan's order. Each exhibit has one
// how-built key in EXHIBIT_KEYS below, and everything that depends on it
// reads it from here:
//   - "lead-a": listed in Selected work, and its case study says lead A;
//   - "lead-b": listed in Selected work, and its case study says lead B;
//   - "archive": listed at the end of the archive instead, with lead B;
//   - "pending": listed with lead B, the weaker claim, until its key is set.
// The shared note under the Selected work heading uses the plan's own note
// only once every listed exhibit is lead A; otherwise it is lead B.
//
// A release build (src/lib/release.ts) stops while any key is pending, while
// Selected work would be empty, or while the order is not one of the two
// closed answers: the first three listed exhibits all lead A (the plan's
// rule), or every listed exhibit lead B in the plan's order (the plan
// amendment of 2026-12-02). A mix of lead A and lead B keeps the first rule.
//
// Keys are set only from content Alex has approved. An agent never sets one.

// Relative imports: next.config.ts loads this file and does not resolve the @/ alias.
import { OPEN_SOURCE, archiveProjects, countWord, exhibits, type ArchiveEntry, type Exhibit } from './data'
import { LEADS, type HowBuilt } from './how-built'
import { assertRelease, type Env, type ReleaseReport } from './release'

export type ExhibitKey = 'pending' | 'lead-a' | 'lead-b' | 'archive'

export type ExhibitKeys = Readonly<Record<string, ExhibitKey>>

// One key per exhibit. Set on 2026-12-02 from Alex's answer: all seven stay
// listed, in the plan's order, with lead B.
export const EXHIBIT_KEYS: ExhibitKeys = {
  'options-pricing-engine': 'lead-b',
  'fyp-strategy-engine': 'lead-b',
  jobq: 'lead-b',
  'irish-property-price-index': 'lead-b',
  'registry-resolve': 'lead-b',
  'alpha-signal-lab': 'lead-b',
  'prompt-placebo': 'lead-b',
}

// Only Fig. 02 renders a real figure (Fig. 02a and Fig. 02b), so it alone is
// a "Fig."; every other exhibit is an "Exhibit", numbered on from it.
const FIGURE_EXHIBIT = 'options-pricing-engine'

export type LabelledExhibit = Exhibit & { label: string }

const keyOf = (slug: string, keys: ExhibitKeys): ExhibitKey => keys[slug] ?? 'pending'

// The exhibits that render in Selected work, in the plan's order, without any
// whose key moves it to the archive. Fig. 01 is the hero, so numbering starts at 02.
export function selectedWork(keys: ExhibitKeys = EXHIBIT_KEYS): LabelledExhibit[] {
  return exhibits
    .filter((ex) => keyOf(ex.slug, keys) !== 'archive')
    .map((ex, i) => ({
      ...ex,
      label: ex.slug === FIGURE_EXHIBIT ? `Fig. ${String(i + 2).padStart(2, '0')}` : `Exhibit ${String(i + 2).padStart(2, '0')}`,
    }))
}

// The full archive: the archive projects, then every exhibit keyed to the archive.
export function archiveList(keys: ExhibitKeys = EXHIBIT_KEYS): ArchiveEntry[] {
  const moved = exhibits
    .filter((ex) => keyOf(ex.slug, keys) === 'archive')
    .map((ex) => ({ slug: ex.slug, title: ex.title, status: OPEN_SOURCE, line: ex.line }))
  return [...archiveProjects, ...moved]
}

// Lead A only for an exhibit keyed lead-a; lead B everywhere else.
export function howBuiltFor(slug: string, how: HowBuilt, keys: ExhibitKeys = EXHIBIT_KEYS): HowBuilt {
  if (how === 'not-stated') return how
  const isExhibit = exhibits.some((ex) => ex.slug === slug)
  return { ...how, lead: isExhibit && keyOf(slug, keys) === 'lead-a' ? 'A' : 'B' }
}

// Every exhibit listed in Selected work is keyed lead-b: the second closed
// answer, plan order with lead B for all.
export function allLeadB(keys: ExhibitKeys = EXHIBIT_KEYS): boolean {
  const listed = selectedWork(keys)
  return listed.length > 0 && listed.every((ex) => keyOf(ex.slug, keys) === 'lead-b')
}

// What stops a release: a key still pending, an empty Selected work list, a
// first-three exhibit that is not lead A (unless every listed exhibit is
// lead B), or a key for something that is not an exhibit.
export function orderProblems(keys: ExhibitKeys = EXHIBIT_KEYS): string[] {
  const problems: string[] = []
  for (const ex of exhibits) {
    if (keyOf(ex.slug, keys) === 'pending') problems.push(`${ex.slug} has no how-built key yet`)
  }
  const listed = selectedWork(keys)
  if (listed.length === 0) problems.push('Selected work would be empty: every exhibit is keyed to the archive')
  if (!allLeadB(keys)) {
    listed.slice(0, 3).forEach((ex, i) => {
      if (keyOf(ex.slug, keys) !== 'lead-a') problems.push(`${ex.slug} is number ${i + 1} in Selected work but is not lead A`)
    })
  }
  for (const slug of Object.keys(keys)) {
    if (!exhibits.some((ex) => ex.slug === slug)) problems.push(`${slug} has a key but is not an exhibit`)
  }
  return problems
}

export function orderSettled(keys: ExhibitKeys = EXHIBIT_KEYS): boolean {
  return orderProblems(keys).length === 0
}

// The exhibit order's part of the release check (src/lib/release.ts).
export function orderReport(keys: ExhibitKeys = EXHIBIT_KEYS): ReleaseReport {
  return { check: 'the exhibit order (src/lib/exhibit-order.ts)', problems: orderProblems(keys) }
}

// A release build stops while the order is not settled. Other builds go ahead.
export function assertExhibitOrder(env: Env, keys: ExhibitKeys = EXHIBIT_KEYS): void {
  assertRelease(env, () => [orderReport(keys)])
}

export function selectedWorkTitle(keys: ExhibitKeys = EXHIBIT_KEYS): string {
  return `${countWord(selectedWork(keys).length, { capital: true })} exhibits, one direction.`
}

// The shared note under the Selected work heading. The plan's note claims
// the design, so it is used only once every listed exhibit carries lead A
// ("Designed and directed by me"); otherwise the note is lead B, the same
// approved words each case study shows.
export const HOW_THESE_WERE_BUILT = 'How these were built:'
export const SETTLED_NOTE = 'I set the question, the design and what counts as a pass. Claude Code writes the code. Tests decide whether it is done.'

export function selectedWorkNote(keys: ExhibitKeys = EXHIBIT_KEYS): string {
  const listed = selectedWork(keys)
  const allLeadA = listed.length > 0 && listed.every((ex) => keyOf(ex.slug, keys) === 'lead-a')
  return orderSettled(keys) && allLeadA ? SETTLED_NOTE : LEADS.B
}

export function archiveTitle(keys: ExhibitKeys = EXHIBIT_KEYS): string {
  return `${countWord(archiveList(keys).length, { capital: true })} more projects, one line each.`
}

export function archiveIntro(keys: ExhibitKeys = EXHIBIT_KEYS): string {
  return `${countWord(archiveList(keys).length, { capital: true })} projects outside Selected work, each with its status in words, one line, and links to its case study, source and live page where they exist.`
}
