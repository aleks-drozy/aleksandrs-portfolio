import { getCaseStudy } from './case-studies'
import { OPEN_SOURCE, site } from './data'
import { archiveList } from './exhibit-order'
import { SITE_HOST } from './site-url'

// The words and sizes of the link preview images (O-01 to O-03, WP-13): the
// card LinkedIn, Slack or a messaging app shows when a page is shared. The
// images are drawn at build time by src/lib/og-image.tsx from what this file
// returns, so src/lib/og-copy.test.ts checks the text before any image is
// made. Every number on a card has a row in the claims ledger (it reads the
// cards through src/lib/claim-text.ts as places "og:home" and "og:case:<slug>").

export const OG_SIZE = { width: 1200, height: 630 } as const
export const OG_CONTENT_TYPE = 'image/png'

// O-02: 64 px of clear space on every side, so nothing is lost in LinkedIn's
// 1200 x 627 frame, and no text under 32 px at 1200 wide, so a card shown
// 552 px wide still reads. The renderer takes every size from here.
export const OG_MARGIN = 64
export const OG_MIN_TEXT = 32
export const OG_TYPE = {
  // The name on the homepage card, and the project title on a case study card.
  name: 72,
  title: 60,
  // The one figure on a case study card.
  figure: 64,
  // "Graduate software engineer, Dublin" under the name.
  identity: 40,
  // Facts, labels, status lines, the byline and the address.
  text: 32,
} as const

// O-03: light in both colour schemes. The site's own light tokens
// (src/app/globals.css), so a card matches the page it links to.
export const OG_COLOURS = {
  paper: '#f5f7fa',
  ink: '#12151c',
  ink2: '#434a57',
  ink3: '#5d6575',
  cobalt: '#1e3fcc',
  hair: '#e1e5ec',
} as const

// The typefaces on the cards: Geist and Geist Mono, the site's sans and mono
// faces, read from the geist package as TTF (next/og cannot read WOFF2).
// Fraunces, the site's serif, is not used: the repo has no TTF of it, and a
// face that cannot be loaded would fall back without warning. Files are
// relative to OG_FONT_DIR, which is relative to the project root.
export const OG_FONT_DIR = 'node_modules/geist/dist/fonts'
export const OG_FONTS = [
  { name: 'Geist', weight: 400, file: 'geist-sans/Geist-Regular.ttf' },
  { name: 'Geist', weight: 600, file: 'geist-sans/Geist-SemiBold.ttf' },
  { name: 'Geist Mono', weight: 400, file: 'geist-mono/GeistMono-Regular.ttf' },
] as const

export const OG_IDENTITY = 'Graduate software engineer, Dublin'
export const OG_BYLINE = `${site.name} · ${OG_IDENTITY}`

export type HomeCard = { name: string; identity: string; facts: string[]; address: string; alt: string }

// The homepage card: the name, what he is and where, and the three fact rows
// of the first screen (factRows in data.ts), each cut to one line that fits
// at 32 px. Nothing from a private repo, and no count that can go stale.
export const HOME_FACTS = [
  'Computer Science and Software Engineering, Maynooth, 2:1',
  'Six months full time at DLT Capital',
  'Strongest in Java; elsewhere Claude Code writes the code',
] as const

export function homeCard(): HomeCard {
  const facts = [...HOME_FACTS]
  return {
    name: site.name,
    identity: OG_IDENTITY,
    facts,
    address: SITE_HOST,
    alt: `${site.name}, ${OG_IDENTITY}. ${facts.join('. ')}.`,
  }
}

export type OgFigure = { value: string; label: string }

export type CaseCard = {
  eyebrow: string
  title: string
  figure?: OgFigure
  // A state in words (offline, dormant, a verdict), never by colour alone.
  status?: string
  byline: string
}

// One alt text for every case study card: Next.js reads it once for the
// route, not once per case study. The card's own title is in og:title.
export const CASE_CARD_ALT = `A case study card: the project title, one figure from it or its status in words, and the byline ${OG_BYLINE}.`

// One figure per case study, each from a row the claims ledger marks ok
// (src/lib/og-copy.test.ts checks). Two projects have no such figure and show
// their status in words instead. Job-Hunt Analytics shows its tests, never an
// application count (plan section 4.5).
export const CASE_FIGURES: Readonly<Record<string, OgFigure | null>> = {
  'options-pricing-engine': { value: '7/7', label: 'numerical gates pass' },
  'fyp-strategy-engine': { value: '1,402', label: 'out-of-sample trades; the edge was disproven' },
  jobq: { value: '0', label: 'acknowledged jobs lost across 5 crash rounds' },
  'irish-property-price-index': { value: '797,774', label: 'Property Price Register sales' },
  'registry-resolve': { value: '898,481', label: 'rows in the entity spine' },
  'alpha-signal-lab': { value: '0.0100', label: 'honest rank IC; a leaky copy scores 0.1506' },
  'prompt-placebo': { value: '6', label: 'prompt techniques tested on 2026 models' },
  'dublin-bikes-forecast': { value: '~115', label: 'stations forecast and scored in public' },
  'ghost-bus-tracker': { value: '6', label: 'outcomes for each scheduled trip' },
  'personal-performance-os': { value: '792', label: 'tests' },
  maken: null,
  jarvis: { value: '100%', label: 'local speech-to-text' },
  'job-hunt-analytics': { value: '164', label: 'tests (1 skipped)' },
  'football-trajectory': { value: '24,057', label: 'player-seasons' },
  'polymarket-favourite-bias': { value: '90.6%', label: 'favourites win, and still lose about 1% after fees' },
  'fyp-trading-strategy': { value: '+$28,400', label: 'in-sample backtest' },
  'monte-carlo-robustness': { value: '1.11 to 2.67', label: 'profit-factor interval, 5% to 95%' },
  'trading-dashboard': { value: '230+', label: 'commits' },
  'backtest-engine': null,
  'speed-to-lead': { value: '0 deps', label: 'a self-contained demo' },
}

// The status a project carries in the archive, if it is there.
function statusOf(slug: string): string | undefined {
  return archiveList().find((p) => p.slug === slug)?.status
}

export function caseCard(slug: string): CaseCard {
  const cs = getCaseStudy(slug)
  if (!cs) throw new Error(`no case study ${slug}`)
  const figure = CASE_FIGURES[slug] ?? undefined
  const archived = statusOf(slug)
  // "Open source" is the plain case and says nothing a reader needs on a
  // card, unless there is no figure to show instead.
  const status = archived && (archived !== OPEN_SOURCE || !figure) ? archived : undefined
  return { eyebrow: 'Case study', title: cs.title, figure, status, byline: OG_BYLINE }
}

// Everything a card shows, in reading order, for the tests and the claims ledger.
export function homeCardText(card: HomeCard = homeCard()): string[] {
  return [card.name, card.identity, ...card.facts, card.address, card.alt]
}

export function caseCardText(card: CaseCard): string[] {
  return [card.eyebrow, card.title, card.figure?.value, card.figure?.label, card.status, card.byline, CASE_CARD_ALT].filter(
    (t): t is string => Boolean(t),
  )
}
