import { expect, test } from '@playwright/test'
import {
  compareScrollWidth,
  knownCheckFailure,
  knownFailures,
  validate,
  type KnownFailures,
} from './helpers/known-failures'

// Unit checks of the ratchet in helpers/known-failures.ts. They open no page.

const empty = (): KnownFailures => ({ axe: [], scrollWidth: [], console: [], checks: [] })
const list = (part: Partial<KnownFailures>): KnownFailures => ({ ...empty(), ...part })

const heading = { rule: 'heading-order', nodes: 4, routes: ['/'], owner: 'WP-11a' }
const overflow = { scrollWidth: { linux: 389, win32: 382 }, routes: ['/'], viewports: ['375x812'], owner: 'WP-12a' }
const cvName = { check: 'cv-download-file-name', actual: 'cv.pdf', routes: ['/'], owner: 'WP-01' }

test('the committed list is valid', () => {
  expect(() => validate(knownFailures)).not.toThrow()
})

test('accepts entries inside the places their spec runs', () => {
  expect(() =>
    validate(
      list({
        axe: [heading, { ...heading, routes: ['/projects/jobq'] }],
        scrollWidth: [overflow, { ...overflow, viewports: ['1440x900'] }],
        console: [{ text: 'some error', routes: ['/'], modes: ['blocked-chunks'], owner: 'WP-09' }],
        checks: [cvName],
      }),
    ),
  ).not.toThrow()
})

// Each of these could never match, so it could never go stale.
const outOfReach: [string, Partial<KnownFailures>, RegExp][] = [
  ['an axe entry at a reflow-only viewport', { axe: [{ ...heading, viewports: ['320x256'] }] }, /viewport 320x256 is not one where this check runs/],
  ['an axe entry in a mode axe does not run in', { axe: [{ ...heading, modes: ['no-js'] }] }, /mode no-js is not one where this check runs/],
  ['a scroll width entry at a fold-only viewport', { scrollWidth: [{ ...overflow, viewports: ['1366x768'] }] }, /viewport 1366x768 is not one where this check runs/],
  ['a console entry at a reflow-only viewport', { console: [{ text: 'x', routes: ['/'], viewports: ['320x256'], owner: 'WP-09' }] }, /viewport 320x256/],
  ['a check on a route it does not run on', { checks: [{ ...cvName, routes: ['/projects/jobq'] }] }, /route \/projects\/jobq is not one where this check runs/],
  ['a check in a mode it does not run in', { checks: [{ ...cvName, modes: ['reduced-motion'] }] }, /mode reduced-motion is not one where this check runs/],
  ['a check with no such name', { checks: [{ ...cvName, check: 'no-such-check' }] }, /"no-such-check" is not a named check/],
  ['a route nobody checks', { axe: [{ ...heading, routes: ['/nowhere'] }] }, /route \/nowhere/],
  ['an unknown mode', { axe: [{ ...heading, modes: ['dark'] }] }, /mode dark is not a known mode/],
]

for (const [what, part, message] of outOfReach) {
  test(`rejects ${what}`, () => {
    expect(() => validate(list(part))).toThrow(message)
  })
}

test('rejects an entry without an owner, and a check without its actual value', () => {
  const unowned = { rule: 'heading-order', nodes: 4, routes: ['/'] }
  expect(() => validate(list({ axe: [unowned as typeof heading] }))).toThrow(/"owner" must name the work package/)
  expect(() => validate(list({ axe: [{ ...heading, owner: 'later' }] }))).toThrow(/"owner" must name the work package/)
  const noActual = { check: 'cv-download-file-name', routes: ['/'], owner: 'WP-01' }
  expect(() => validate(list({ checks: [noActual as typeof cvName] }))).toThrow(/needs "actual"/)
})

test('rejects entries for the same failure that cover the same place', () => {
  expect(() => validate(list({ axe: [heading, { ...heading, nodes: 2, viewports: ['375x812'] }] }))).toThrow(/axe\[0\] and axe\[1\] both cover heading-order/)
  expect(() => validate(list({ scrollWidth: [overflow, { ...overflow, routes: ['/', '/projects/jobq'] }] }))).toThrow(/scrollWidth\[0\] and scrollWidth\[1\]/)
  expect(() => validate(list({ checks: [cvName, { ...cvName, viewports: ['1440x900'] }] }))).toThrow(/checks\[0\] and checks\[1\]/)
  const message = { text: 'Minified React error', routes: ['/'], owner: 'WP-09' }
  expect(() => validate(list({ console: [message, { ...message, text: 'Minified React error #418' }] }))).toThrow(/console\[0\] and console\[1\]/)
  // The same rule in places that do not meet is fine.
  expect(() => validate(list({ axe: [{ ...heading, modes: ['default'] }, { ...heading, modes: ['no-webgl'] }] }))).not.toThrow()
})

test('a scroll width is exact for its platform, within the tolerance', () => {
  const where = { route: '/', viewport: '375x812', mode: 'default' as const }
  const entries = list({ scrollWidth: [overflow] })
  const at = (scrollWidth: number, platform: string) => compareScrollWidth({ scrollWidth, clientWidth: 375 }, where, entries, platform)
  expect(at(389, 'linux')).toEqual([])
  expect(at(387, 'linux')).toEqual([])
  expect(at(386, 'linux')).toEqual([expect.stringMatching(/improved to 386: lower the listed width on linux from 389/)])
  expect(at(390, 'linux')).toEqual([expect.stringMatching(/got worse/)])
  // A Windows regression to the Linux width no longer hides under the Linux ceiling.
  expect(at(382, 'win32')).toEqual([])
  expect(at(389, 'win32')).toEqual([expect.stringMatching(/got worse: scrollWidth 389, the list allows 382 on win32/)])
  // A platform with no width listed is held to the range of the listed ones.
  expect(at(385, 'darwin')).toEqual([])
  expect(at(379, 'darwin')).toEqual([expect.stringMatching(/improved/)])
  expect(compareScrollWidth({ scrollWidth: 375, clientWidth: 375 }, where, entries, 'linux')).toEqual([expect.stringMatching(/is gone/)])
})

test('a listed check hands back the value it sees today', () => {
  const entries = list({ checks: [cvName] })
  expect(knownCheckFailure('cv-download-file-name', { route: '/', viewport: '375x812', mode: 'default' }, entries)?.actual).toBe('cv.pdf')
  expect(knownCheckFailure('cv-download-file-name', { route: '/', viewport: '375x812', mode: 'default' }, empty())).toBeUndefined()
})
