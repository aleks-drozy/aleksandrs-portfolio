// "How it was built" (plan section 4.1, H-06). Every case study shows one
// line made only from these approved constants: no free text, and no "Solo".
// It replaces the old "Role" cell, which read as hand-written work.

// Lead A is only for a project Alex has confirmed, at the question 7 gate,
// that he can walk through at design level: the main design decisions and
// one alternative he rejected. Until he answers, every stated line uses
// lead B, the weaker claim. WP-07 ties lead A to the gate file.
export const LEADS = {
  A: 'Designed and directed by me. Built with Claude Code.',
  B: 'Directed by me. Designed and built with Claude Code.',
} as const

// The ending is chosen by fact, from cv.md and article-digest.md, and the
// claims ledger records why: a CI workflow runs the tests, there are tests
// and no CI is recorded, or no tests are recorded (no ending).
export const ENDINGS = {
  testsAndCi: 'Checked by tests and CI.',
  tests: 'Checked by tests.',
  none: '',
} as const

export type Lead = keyof typeof LEADS
export type Ending = keyof typeof ENDINGS
export type HowBuilt = { lead: Lead; ending: Ending } | 'not-stated'

// Projects whose build method the source files do not record. Their line is
// left out until Alex states it, and only these slugs may leave it out.
// fyp-trading-strategy: the 2025 Pine Script strategy (WP-00b item 6e).
export const NOT_STATED_SLUGS: readonly string[] = ['fyp-trading-strategy']

export function howBuiltLine(how: HowBuilt): string | undefined {
  if (how === 'not-stated') return undefined
  return [LEADS[how.lead], ENDINGS[how.ending]].filter(Boolean).join(' ')
}

// Every line the site may show.
export const APPROVED_LINES: readonly string[] = (Object.keys(LEADS) as Lead[]).flatMap((lead) =>
  (Object.keys(ENDINGS) as Ending[]).map((ending) => howBuiltLine({ lead, ending })!),
)
