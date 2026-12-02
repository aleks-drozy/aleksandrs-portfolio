import data from '../known-failures.json'
import { CHECKED_ROUTES } from './routes'
import { MODES, SMOKE_MODES, THREE_MODES, type Mode } from './modes'
import { specViewports } from './viewports'

// The ratchet (plan section 5.1): a failure that is not listed fails the run,
// and a listed failure that no longer happens fails the run until its entry
// is deleted. So the list can only shrink. It is empty by the end of WP-11a.
//
// Every entry names the routes it covers and the work package that removes it
// (`owner`). `viewports` and `modes` narrow it; left out, the entry covers
// every viewport and mode its spec runs in.

type Scope = { routes: string[]; viewports?: string[]; modes?: string[] }
type Owned = { owner: string; note?: string }
export type AxeEntry = Scope & Owned & { rule: string; nodes: number }
// The width the page measures, per platform (`process.platform`): text
// renders a few pixels wider on the Linux runner than on Windows.
export type ScrollWidthEntry = Scope & Owned & { scrollWidth: Record<string, number> }
export type ConsoleEntry = Scope & Owned & { text: string }
// `actual` is what the check sees today. The spec asserts that value while the
// entry is listed, so a broken test still fails, and a fixed one fails until
// the entry is deleted.
export type CheckEntry = Scope & Owned & { check: string; actual: string }

export type KnownFailures = {
  about?: string
  axe: AxeEntry[]
  scrollWidth: ScrollWidthEntry[]
  console: ConsoleEntry[]
  checks: CheckEntry[]
}

export type Where = { route: string; viewport: string; mode: Mode }

// Where an entry can match: the routes, viewports and modes its spec runs in.
export type Reach = { routes: readonly string[]; viewports: readonly string[]; modes: readonly Mode[] }

export const REACH: Record<'axe' | 'scrollWidth' | 'console', Reach> = {
  // e2e/a11y.spec.ts
  axe: { routes: CHECKED_ROUTES, viewports: specViewports('a11y'), modes: THREE_MODES },
  // e2e/reflow.spec.ts
  scrollWidth: { routes: CHECKED_ROUTES, viewports: specViewports('reflow'), modes: THREE_MODES },
  // e2e/smoke.spec.ts
  console: { routes: CHECKED_ROUTES, viewports: specViewports('smoke'), modes: SMOKE_MODES },
}

// The named checks that report through the list, and where each one runs.
export const CHECKS = {
  // e2e/cv.spec.ts: the file name the CV saves under.
  'cv-download-file-name': { routes: ['/'], viewports: specViewports('cv'), modes: ['default'] },
} as const satisfies Record<string, Reach>

export type CheckName = keyof typeof CHECKS

const PLATFORMS = ['linux', 'win32', 'darwin']
const OWNER = /^WP-\d{2}[ab]?$/

// The part of `reach` that an entry's scope covers.
function scopeIn(entry: Scope, reach: Reach) {
  return {
    routes: entry.routes ?? [],
    viewports: entry.viewports ?? reach.viewports,
    modes: entry.modes ?? reach.modes,
  }
}

const meets = (a: readonly string[], b: readonly string[]) => a.some((x) => b.includes(x))

function overlaps(a: Scope, b: Scope, reach: Reach): boolean {
  const x = scopeIn(a, reach)
  const y = scopeIn(b, reach)
  return meets(x.routes, y.routes) && meets(x.viewports, y.viewports) && meets(x.modes, y.modes)
}

// Throws on an entry that could never match (a typo, or a place its spec never
// runs), so it could never go stale, and on two entries for the same failure
// that cover the same place, where one would hide the other.
export function validate(list: KnownFailures): KnownFailures {
  const problems: string[] = []
  const sections = ['axe', 'scrollWidth', 'console', 'checks'] as const
  for (const section of sections) {
    if (!Array.isArray(list[section])) problems.push(`"${section}" must be an array`)
  }
  if (problems.length) throw new Error(`e2e/known-failures.json is invalid:\n${problems.join('\n')}`)

  const checkScope = (at: string, entry: Scope & Partial<Owned>, reach: Reach) => {
    if (typeof entry.owner !== 'string' || !OWNER.test(entry.owner)) {
      problems.push(`${at}: "owner" must name the work package that removes it, like "WP-11a"`)
    }
    if (!Array.isArray(entry.routes) || entry.routes.length === 0) problems.push(`${at}: "routes" must list at least one route`)
    for (const route of entry.routes ?? []) {
      if (!reach.routes.includes(route)) problems.push(`${at}: route ${route} is not one where this check runs (${reach.routes.join(', ')})`)
    }
    if (entry.viewports !== undefined && entry.viewports.length === 0) problems.push(`${at}: "viewports" is empty; leave it out to mean all`)
    for (const viewport of entry.viewports ?? []) {
      if (!reach.viewports.includes(viewport)) problems.push(`${at}: viewport ${viewport} is not one where this check runs (${reach.viewports.join(', ')})`)
    }
    if (entry.modes !== undefined && entry.modes.length === 0) problems.push(`${at}: "modes" is empty; leave it out to mean all`)
    for (const mode of entry.modes ?? []) {
      if (!(MODES as readonly string[]).includes(mode)) problems.push(`${at}: mode ${mode} is not a known mode`)
      else if (!(reach.modes as readonly string[]).includes(mode)) problems.push(`${at}: mode ${mode} is not one where this check runs (${reach.modes.join(', ')})`)
    }
  }

  const checkOverlaps = <T extends Scope>(section: string, entries: T[], key: (entry: T) => string, reachOf: (entry: T) => Reach | undefined) => {
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const reach = reachOf(entries[i])
        if (reach && key(entries[i]) === key(entries[j]) && overlaps(entries[i], entries[j], reach)) {
          problems.push(`${section}[${i}] and ${section}[${j}] both cover ${key(entries[i]) || 'the same place'} somewhere; merge them or narrow one`)
        }
      }
    }
  }

  for (const [i, entry] of list.axe.entries()) {
    checkScope(`axe[${i}]`, entry, REACH.axe)
    if (!entry.rule || !(Number.isInteger(entry.nodes) && entry.nodes > 0)) problems.push(`axe[${i}]: needs "rule" and a positive whole "nodes"`)
  }
  checkOverlaps('axe', list.axe, (e) => e.rule, () => REACH.axe)

  for (const [i, entry] of list.scrollWidth.entries()) {
    checkScope(`scrollWidth[${i}]`, entry, REACH.scrollWidth)
    const widths = entry.scrollWidth
    if (!widths || typeof widths !== 'object' || Object.keys(widths).length === 0) {
      problems.push(`scrollWidth[${i}]: "scrollWidth" must give the measured width per platform, like {"linux": 389, "win32": 382}`)
    } else {
      for (const [platform, width] of Object.entries(widths)) {
        if (!PLATFORMS.includes(platform)) problems.push(`scrollWidth[${i}]: unknown platform ${platform} (${PLATFORMS.join(', ')})`)
        if (!(Number.isInteger(width) && width > 0)) problems.push(`scrollWidth[${i}]: the ${platform} width must be a positive whole number`)
      }
    }
  }
  // Any two scroll width entries for one place clash: only one width can be measured there.
  checkOverlaps('scrollWidth', list.scrollWidth, () => '', () => REACH.scrollWidth)

  for (const [i, entry] of list.console.entries()) {
    checkScope(`console[${i}]`, entry, REACH.console)
    if (!entry.text) problems.push(`console[${i}]: needs "text"`)
  }
  // Two texts where one contains the other would match the same message.
  for (let i = 0; i < list.console.length; i++) {
    for (let j = i + 1; j < list.console.length; j++) {
      const [a, b] = [list.console[i], list.console[j]]
      if (a.text && b.text && (a.text.includes(b.text) || b.text.includes(a.text)) && overlaps(a, b, REACH.console)) {
        problems.push(`console[${i}] and console[${j}] can match the same message in the same place; merge them or narrow one`)
      }
    }
  }

  for (const [i, entry] of list.checks.entries()) {
    const reach = (CHECKS as Record<string, Reach>)[entry.check]
    if (!reach) {
      problems.push(`checks[${i}]: "${entry.check}" is not a named check (${Object.keys(CHECKS).join(', ')})`)
      continue
    }
    checkScope(`checks[${i}]`, entry, reach)
    if (typeof entry.actual !== 'string' || entry.actual === '') problems.push(`checks[${i}]: needs "actual", the value the check sees today`)
  }
  checkOverlaps('checks', list.checks, (e) => e.check, (e) => (CHECKS as Record<string, Reach>)[e.check])

  if (problems.length) throw new Error(`e2e/known-failures.json is invalid:\n${problems.join('\n')}`)
  return list
}

export const knownFailures: KnownFailures = validate(data as KnownFailures)

function covers(entry: Scope, where: Where): boolean {
  return (
    entry.routes.includes(where.route) &&
    (!entry.viewports || entry.viewports.includes(where.viewport)) &&
    (!entry.modes || entry.modes.includes(where.mode))
  )
}

const label = (where: Where) => `${where.route} at ${where.viewport} in mode ${where.mode}`

export type AxeViolation = { id: string; help: string; nodes: { target: unknown }[] }

// Compares axe violations with the list. Returns one line per problem; an empty array passes.
export function compareAxe(violations: AxeViolation[], where: Where, list: KnownFailures = knownFailures): string[] {
  const expected = list.axe.filter((entry) => covers(entry, where))
  const problems: string[] = []
  for (const violation of violations) {
    const entry = expected.find((e) => e.rule === violation.id)
    const nodes = violation.nodes.length
    const targets = violation.nodes
      .slice(0, 5)
      .map((n) => JSON.stringify(n.target))
      .join(', ')
    if (!entry) {
      problems.push(`New axe violation ${violation.id} (${nodes} nodes) on ${label(where)}: ${violation.help}. Nodes: ${targets}`)
    } else if (nodes > entry.nodes) {
      problems.push(`axe ${violation.id} on ${label(where)} got worse: ${nodes} nodes, the list allows ${entry.nodes}. Nodes: ${targets}`)
    } else if (nodes < entry.nodes) {
      problems.push(`axe ${violation.id} on ${label(where)} improved to ${nodes} nodes: lower "nodes" from ${entry.nodes} to ${nodes} in e2e/known-failures.json`)
    }
  }
  for (const entry of expected) {
    if (!violations.some((v) => v.id === entry.rule)) {
      problems.push(`axe ${entry.rule} no longer fails on ${label(where)}: delete it from e2e/known-failures.json (or narrow its scope)`)
    }
  }
  return problems
}

// How far below the listed width a page may measure before the entry has to be
// lowered. Covers sub-pixel rounding, not a real improvement.
export const SCROLL_WIDTH_TOLERANCE = 2

// Compares the page's scroll width with the list. The listed width for this
// platform is exact within the tolerance: wider fails, narrower by more than
// the tolerance fails until the entry is lowered, and no overflow at all fails
// until it is deleted. On a platform with no width listed, the listed widths
// give the range.
export function compareScrollWidth(
  size: { scrollWidth: number; clientWidth: number },
  where: Where,
  list: KnownFailures = knownFailures,
  platform: string = process.platform,
): string[] {
  const entry = list.scrollWidth.find((e) => covers(e, where))
  const overflows = size.scrollWidth > size.clientWidth
  if (!entry) {
    return overflows ? [`Sideways scroll on ${label(where)}: scrollWidth ${size.scrollWidth} is wider than clientWidth ${size.clientWidth}`] : []
  }
  if (!overflows) return [`The listed sideways scroll on ${label(where)} is gone: delete it from e2e/known-failures.json (or narrow its scope)`]
  const own = entry.scrollWidth[platform]
  const listed = Object.values(entry.scrollWidth)
  const [low, high] = own !== undefined ? [own, own] : [Math.min(...listed), Math.max(...listed)]
  const on = own !== undefined ? ` on ${platform}` : ''
  if (size.scrollWidth > high) {
    return [`Sideways scroll on ${label(where)} got worse: scrollWidth ${size.scrollWidth}, the list allows ${high}${on}`]
  }
  if (size.scrollWidth < low - SCROLL_WIDTH_TOLERANCE) {
    return [`Sideways scroll on ${label(where)} improved to ${size.scrollWidth}: lower the listed width${on} from ${low} in e2e/known-failures.json`]
  }
  return []
}

// Splits console and network problems into those the list expects and those it does not.
export function compareConsole(messages: string[], where: Where, list: KnownFailures = knownFailures): string[] {
  const expected = list.console.filter((entry) => covers(entry, where))
  const problems: string[] = []
  for (const message of messages) {
    if (!expected.some((entry) => message.includes(entry.text))) problems.push(`Unexpected on ${label(where)}: ${message}`)
  }
  for (const entry of expected) {
    if (!messages.some((message) => message.includes(entry.text))) {
      problems.push(`"${entry.text}" no longer appears on ${label(where)}: delete it from e2e/known-failures.json (or narrow its scope)`)
    }
  }
  return problems
}

// The entry listing a named check as failing here, if there is one. The spec
// then expects the entry's `actual` value instead of the right one.
export function knownCheckFailure(check: CheckName, where: Where, list: KnownFailures = knownFailures): CheckEntry | undefined {
  return list.checks.find((entry) => entry.check === check && covers(entry, where))
}
