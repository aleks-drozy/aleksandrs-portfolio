// The walk-through gate (plan section 4.1, question 7, H-07).
//
// Alex is asked which exhibits he can walk through at design level today,
// without notes: the main design decisions and one alternative he rejected.
// WALK_THROUGH below records his answer for each exhibit, and everything that
// depends on it reads it from here:
//   - an exhibit he answers "no" for moves to the archive (it does not drop to
//     the bottom of Selected work), and can come back when he can;
//   - the rest render in the plan's order, so the first three are the first
//     three he can walk through;
//   - a confirmed exhibit's "How it was built" line uses lead A; every other
//     stated line keeps lead B, the weaker claim;
//   - the shared note under the Selected work heading says "I set ... the
//     design" only once every listed exhibit is confirmed;
//   - a release build (RELEASE=1) fails while any exhibit is unanswered or any
//     of the first three is not confirmed (next.config.ts).
//
// An agent never fills in an answer: question 7 is a merge gate (plan rule 11).

// Relative imports: next.config.ts loads this file and does not resolve the @/ alias.
import { OPEN_SOURCE, archiveProjects, countWord, exhibits, type ArchiveEntry, type Exhibit } from './data'
import { LEADS, type HowBuilt } from './how-built'

export type WalkThrough = 'unanswered' | 'confirmed' | 'no'

export type Gate = Readonly<Record<string, WalkThrough>>

// Alex's answer to question 7, one per exhibit. Unanswered on 2026-12-02.
export const WALK_THROUGH: Gate = {
  'options-pricing-engine': 'unanswered',
  'fyp-strategy-engine': 'unanswered',
  jobq: 'unanswered',
  'irish-property-price-index': 'unanswered',
  'registry-resolve': 'unanswered',
  'alpha-signal-lab': 'unanswered',
  'prompt-placebo': 'unanswered',
}

// Only Fig. 02 renders a real figure (Fig. 02a and Fig. 02b), so it alone is
// a "Fig."; every other exhibit is an "Exhibit", numbered on from it.
const FIGURE_EXHIBIT = 'options-pricing-engine'

export type LabelledExhibit = Exhibit & { label: string }

const answer = (slug: string, gate: Gate): WalkThrough => gate[slug] ?? 'unanswered'

// The exhibits that render in Selected work, in the plan's order, without any
// Alex answered "no" for. Fig. 01 is the hero, so numbering starts at 02.
export function selectedWork(gate: Gate = WALK_THROUGH): LabelledExhibit[] {
  return exhibits
    .filter((ex) => answer(ex.slug, gate) !== 'no')
    .map((ex, i) => ({
      ...ex,
      label: ex.slug === FIGURE_EXHIBIT ? `Fig. ${String(i + 2).padStart(2, '0')}` : `Exhibit ${String(i + 2).padStart(2, '0')}`,
    }))
}

// The full archive: the archive projects, then every exhibit Alex cannot walk through yet.
export function archiveList(gate: Gate = WALK_THROUGH): ArchiveEntry[] {
  const demoted = exhibits
    .filter((ex) => answer(ex.slug, gate) === 'no')
    .map((ex) => ({ slug: ex.slug, title: ex.title, status: OPEN_SOURCE, line: ex.line }))
  return [...archiveProjects, ...demoted]
}

// Lead A only for an exhibit Alex has confirmed; lead B everywhere else.
export function howBuiltFor(slug: string, how: HowBuilt, gate: Gate = WALK_THROUGH): HowBuilt {
  if (how === 'not-stated') return how
  const isExhibit = exhibits.some((ex) => ex.slug === slug)
  return { ...how, lead: isExhibit && answer(slug, gate) === 'confirmed' ? 'A' : 'B' }
}

// What is wrong with the gate for a release: an exhibit still unanswered, a
// first-three exhibit that is not confirmed, or an answer for no exhibit.
export function gateProblems(gate: Gate = WALK_THROUGH): string[] {
  const problems: string[] = []
  for (const ex of exhibits) {
    if (answer(ex.slug, gate) === 'unanswered') problems.push(`${ex.slug} is unanswered`)
  }
  selectedWork(gate)
    .slice(0, 3)
    .forEach((ex, i) => {
      if (answer(ex.slug, gate) !== 'confirmed') problems.push(`${ex.slug} is number ${i + 1} in Selected work but is not confirmed`)
    })
  for (const slug of Object.keys(gate)) {
    if (!exhibits.some((ex) => ex.slug === slug)) problems.push(`${slug} has an answer but is not an exhibit`)
  }
  return problems
}

export function gateClosed(gate: Gate = WALK_THROUGH): boolean {
  return gateProblems(gate).length === 0
}

// A release build (RELEASE=1) stops until the gate is closed. Other builds,
// the preview included, go ahead and show the weaker claim.
export function assertExhibitGate(env: Record<string, string | undefined>, gate: Gate = WALK_THROUGH): void {
  if (env.RELEASE !== '1') return
  const problems = gateProblems(gate)
  if (problems.length === 0) return
  throw new Error(
    `RELEASE=1: the exhibit walk-through gate (question 7) is not closed. ` +
      `Record Alex's answer for each exhibit in src/lib/exhibit-gate.ts.\n${problems.map((p) => `  ${p}`).join('\n')}`,
  )
}

export function selectedWorkTitle(gate: Gate = WALK_THROUGH): string {
  return `${countWord(selectedWork(gate).length, { capital: true })} exhibits, one direction.`
}

// The shared note under the Selected work heading. The plan's note is true for
// every exhibit only once the gate is closed; until then it is lead B, the
// same approved words each case study shows.
export const HOW_THESE_WERE_BUILT = 'How these were built:'
export const GATE_CLOSED_NOTE = 'I set the question, the design and what counts as a pass. Claude Code writes the code. Tests decide whether it is done.'

export function selectedWorkNote(gate: Gate = WALK_THROUGH): string {
  return gateClosed(gate) ? GATE_CLOSED_NOTE : LEADS.B
}

export function archiveTitle(gate: Gate = WALK_THROUGH): string {
  return `${countWord(archiveList(gate).length, { capital: true })} more projects, one line each.`
}

export function archiveIntro(gate: Gate = WALK_THROUGH): string {
  return `${countWord(archiveList(gate).length, { capital: true })} projects outside Selected work, each with its status in words, one line, and links to its case study, source and live page where they exist.`
}
