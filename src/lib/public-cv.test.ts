import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// WP-01: what a visitor reads in public/cv.pdf (H-01 and H-02 for the CV
// text). scripts/public-cv-text.mjs reads the PDF in its own Node process, so
// pdf.js never runs inside the jsdom test environment.
//
// Every assertion is a yes or no with its own message. None prints the CV
// text, so a failing run in public CI never publishes what it found.
// `node scripts/public-cv-text.mjs` prints the text locally.

const ROOT = path.resolve(__dirname, '../..')
const PDF = path.join(ROOT, 'public', 'cv.pdf')
const SCRIPT = path.join(ROOT, 'scripts', 'public-cv-text.mjs')

type CvText = { file: string; pageCount: number; lines: string[] }
const cv: CvText = JSON.parse(execFileSync(process.execPath, [SCRIPT, '--json', PDF], { encoding: 'utf8' }))
const text = cv.lines.join(' ')

const occurrences = (needle: string) => text.split(needle).length - 1

// Generic shapes only: the site repo is public, so no real digits appear here.
// Nine or more digits in a run, with at most two spaces, dots, dashes or
// brackets between neighbours, optionally after a plus sign.
const PHONE_SHAPE = /\+?\d(?:[\s().-]{0,2}\d){8,}/
const DASHES = new RegExp(`[${String.fromCodePoint(0x2012, 0x2013, 0x2014, 0x2015)}]|${'-'.repeat(2)}`)

// The six merged upstream pull requests in cv.md, Open Source Contributions.
const MERGED_PULL_REQUESTS = [
  ['soccerdata', 965],
  ['hflow', 288],
  ['narwhals', 3856],
  ['exchange_calendars', 593],
  ['holidays', 3748],
  ['yfinance', 2936],
] as const

const AGENT_BUILT_LINE =
  'AI-agent-built, commissioned by me: seven Java projects built by AI agents to a process I set up. I did not hand-write the code.'

const JAVA_AND_CLAUDE_CODE =
  /Java \(strongest; [^)]+\); working knowledge of [^.]+ through AI-assisted development \(Claude Code\), checked with tests\./

describe('public/cv.pdf', () => {
  it('reads as text', () => {
    expect(cv.lines.length, 'public/cv.pdf has almost no text').toBeGreaterThan(20)
  })

  it('is one page', () => {
    expect(cv.pageCount).toBe(1)
  })

  it.each([
    'Aleksandrs Drozdovs',
    'aleksandrs.drozdovs2005@gmail.com',
    'linkedin.com/in/aleksandrsdrozdovs',
    'github.com/aleks-drozy',
    'aleksandrs-portfolio.vercel.app',
    'Dublin',
  ])('has %s in the header', (part) => {
    expect(cv.lines.slice(0, 3).join(' ').includes(part), `the first three lines lack ${part}`).toBe(true)
  })

  it('has no phone-shaped number in its text', () => {
    expect(PHONE_SHAPE.test(text), 'public/cv.pdf has a phone-shaped number').toBe(false)
  })

  it('has no phone link', () => {
    expect(/\btel:/i.test(readFileSync(PDF, 'latin1')), 'public/cv.pdf links a phone number').toBe(false)
  })

  it('has no en dash, em dash or double hyphen', () => {
    expect(DASHES.test(text), 'public/cv.pdf has an en dash, em dash or double hyphen').toBe(false)
  })

  it('names the DLT Capital internship as full time, never part time', () => {
    const start = cv.lines.findIndex((line) => line.startsWith('DLT Capital'))
    expect(start, 'no line starts with DLT Capital').toBeGreaterThan(-1)
    const role = cv.lines[start + 1] ?? ''
    expect(role.includes('Full-Time Internship'), 'the DLT Capital role line lacks Full-Time Internship').toBe(true)
    expect(/part.time/i.test(role), 'the DLT Capital role line says part time').toBe(false)
  })

  it.each(MERGED_PULL_REQUESTS)('lists the merged pull request %s #%i', (repo, number) => {
    expect(text.includes(`${repo} #${number}`), `${repo} #${number} is missing`).toBe(true)
  })

  it('says AI-agent-built once, in one grouped line for the seven projects', () => {
    expect(occurrences('AI-agent-built'), 'times AI-agent-built appears').toBe(1)
    expect(text.includes(AGENT_BUILT_LINE), 'the grouped AI-agent-built line is missing or changed').toBe(true)
  })

  it('says Java is the strongest language and the rest is built with Claude Code and checked with tests', () => {
    expect(JAVA_AND_CLAUDE_CODE.test(text), 'the Java and Claude Code sentence is missing or changed').toBe(true)
  })

  it.each([
    ['from scratch', /from scratch/i],
    ['solo', /\bsolo\b/i],
    ['C++', /C\+\+/],
    ['ship, ships or shipped (the old line about shipping code in other languages)', /\bship(s|ped|ping)?\b/i],
  ])('does not say %s', (name, pattern) => {
    expect(pattern.test(text), `public/cv.pdf says ${name}`).toBe(false)
  })
})
