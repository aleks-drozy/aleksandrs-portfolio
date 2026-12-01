import data from '../known-failures.json'
import { CHECKED_ROUTES } from './routes'
import { MODES, type Mode } from './modes'
import { VIEWPORT_SETS, viewportName } from './viewports'

// The ratchet (plan section 5.1): a failure that is not listed fails the run,
// and a listed failure that no longer happens fails the run until its entry
// is deleted. So the list can only shrink. It is empty by the end of WP-11a.
//
// Every entry names the routes it covers. `viewports` and `modes` narrow it;
// left out, the entry covers every viewport and mode the spec runs in.

type Scope = { routes: string[]; viewports?: string[]; modes?: string[] }
export type AxeEntry = Scope & { rule: string; nodes: number; note?: string }
export type ScrollWidthEntry = Scope & { scrollWidth: number; note?: string }
export type ConsoleEntry = Scope & { text: string; note?: string }
export type CheckEntry = Scope & { check: string; note?: string }

export type KnownFailures = {
  axe: AxeEntry[]
  scrollWidth: ScrollWidthEntry[]
  console: ConsoleEntry[]
  checks: CheckEntry[]
}

export type Where = { route: string; viewport: string; mode: Mode }

const ALL_VIEWPORTS = new Set(Object.values(VIEWPORT_SETS).flat().map(viewportName))

// Throws on an entry that could never match, so a typo cannot hide a stale entry.
export function validate(list: KnownFailures): KnownFailures {
  const problems: string[] = []
  const sections = ['axe', 'scrollWidth', 'console', 'checks'] as const
  for (const section of sections) {
    if (!Array.isArray(list[section])) problems.push(`"${section}" must be an array`)
  }
  if (problems.length) throw new Error(`e2e/known-failures.json is invalid:\n${problems.join('\n')}`)
  for (const section of sections) {
    for (const [i, entry] of list[section].entries()) {
      const at = `${section}[${i}]`
      if (!Array.isArray(entry.routes) || entry.routes.length === 0) problems.push(`${at}: "routes" must list at least one route`)
      for (const route of entry.routes ?? []) {
        if (!(CHECKED_ROUTES as readonly string[]).includes(route)) problems.push(`${at}: route ${route} is not a checked route`)
      }
      for (const viewport of entry.viewports ?? []) {
        if (!ALL_VIEWPORTS.has(viewport)) problems.push(`${at}: viewport ${viewport} is in no viewport set`)
      }
      for (const mode of entry.modes ?? []) {
        if (!(MODES as readonly string[]).includes(mode)) problems.push(`${at}: mode ${mode} is not a known mode`)
      }
    }
  }
  for (const [i, entry] of list.axe.entries()) {
    if (!entry.rule || !(entry.nodes > 0)) problems.push(`axe[${i}]: needs "rule" and a positive "nodes"`)
  }
  for (const [i, entry] of list.scrollWidth.entries()) {
    if (!(entry.scrollWidth > 0)) problems.push(`scrollWidth[${i}]: needs a positive "scrollWidth"`)
  }
  for (const [i, entry] of list.console.entries()) {
    if (!entry.text) problems.push(`console[${i}]: needs "text"`)
  }
  for (const [i, entry] of list.checks.entries()) {
    if (!entry.check) problems.push(`checks[${i}]: needs "check"`)
  }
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

// Compares the page's scroll width with the list. A listed width is a ceiling:
// wider fails, and no overflow at all fails until the entry is deleted.
export function compareScrollWidth(size: { scrollWidth: number; clientWidth: number }, where: Where, list: KnownFailures = knownFailures): string[] {
  const entry = list.scrollWidth.find((e) => covers(e, where))
  const overflows = size.scrollWidth > size.clientWidth
  if (!entry) {
    return overflows ? [`Sideways scroll on ${label(where)}: scrollWidth ${size.scrollWidth} is wider than clientWidth ${size.clientWidth}`] : []
  }
  if (!overflows) return [`The listed sideways scroll on ${label(where)} is gone: delete it from e2e/known-failures.json (or narrow its scope)`]
  if (size.scrollWidth > entry.scrollWidth) {
    return [`Sideways scroll on ${label(where)} got worse: scrollWidth ${size.scrollWidth}, the list allows ${entry.scrollWidth}`]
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

// True when a named check is listed as failing here; the spec marks the test
// as expected to fail, so it fails the run once it starts passing.
export function isKnownCheckFailure(check: string, where: Where, list: KnownFailures = knownFailures): boolean {
  return list.checks.some((entry) => entry.check === check && covers(entry, where))
}
