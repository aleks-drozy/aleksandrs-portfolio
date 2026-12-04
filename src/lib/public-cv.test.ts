import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { nextConfig } from '../../next.config'
import { SiteHeader } from '@/components/SiteHeader'
import { OPEN_TO, site } from './data'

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

type CvText = { file: string; pageCount: number; lines: string[]; info: Record<string, string> }
const cv: CvText = JSON.parse(execFileSync(process.execPath, [SCRIPT, '--json', PDF], { encoding: 'utf8' }))
const text = cv.lines.join(' ')

const occurrences = (needle: string) => text.split(needle).length - 1

// Generic shapes only: the site repo is public, so no real digits appear here.
// Nine or more digits in a run, with at most two spaces, dots, dashes or
// brackets between neighbours, optionally after a plus sign.
const PHONE_SHAPE = /\+?\d(?:[\s().-]{0,2}\d){8,}/
// U+2012 to U+2015, a double hyphen, or a hyphen with a space on each side
// standing in for a dash (as in "Feb 2025 - Jul 2025").
const DASHES = new RegExp(`[${String.fromCodePoint(0x2012, 0x2013, 0x2014, 0x2015)}]|${'-'.repeat(2)}|\\s-\\s`)

// The six merged upstream pull requests in cv.md, Open Source Contributions.
const MERGED_PULL_REQUESTS = [
  ['soccerdata', 965],
  ['hflow', 288],
  ['narwhals', 3856],
  ['exchange_calendars', 593],
  ['holidays', 3748],
  ['yfinance', 2936],
] as const

// WP-01: his own projects in the site's order, as many as fit one page.
const OWN_PROJECTS = [
  'Options Pricing Engine',
  'Quantitative Strategy Research Program',
  'jobq',
  'Irish Property Price Index',
  'registry-resolve',
]

const AGENT_BUILT_LABEL = 'AI-agent-built, commissioned by me:'
const AGENT_BUILT_LINE = `${AGENT_BUILT_LABEL} seven Java projects built by AI agents to a process I set up. I did not hand-write the code.`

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

  it('has no phone-shaped number in its document information', () => {
    expect(Object.keys(cv.info), 'the document information of public/cv.pdf was not read').toContain('Title')
    for (const [field, value] of Object.entries(cv.info)) {
      expect(PHONE_SHAPE.test(value), `the ${field} of public/cv.pdf has a phone-shaped number`).toBe(false)
    }
  })

  it('has no phone link', () => {
    expect(/\btel:/i.test(readFileSync(PDF, 'latin1')), 'public/cv.pdf links a phone number').toBe(false)
  })

  it('has no en dash, em dash, double hyphen or spaced hyphen used as a dash', () => {
    expect(DASHES.test(text), 'public/cv.pdf has an en dash, em dash, double hyphen or spaced hyphen').toBe(false)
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

  it.each(OWN_PROJECTS.map((name, index) => [index + 1, name] as const))(
    'lists his own project %i, %s, in the site order',
    (position, name) => {
      const at = OWN_PROJECTS.map((project) => cv.lines.findIndex((line) => line.startsWith(`${project} |`)))
      expect(at[position - 1], `${name} is missing`).toBeGreaterThan(-1)
      if (position > 1) expect(at[position - 1], `${name} is out of order`).toBeGreaterThan(at[position - 2])
    },
  )

  it('says AI-agent-built once, in one grouped line for the seven projects', () => {
    expect(occurrences('AI-agent-built'), 'times AI-agent-built appears').toBe(1)
    expect(text.includes(AGENT_BUILT_LINE), 'the grouped AI-agent-built line is missing or changed').toBe(true)
    expect(
      cv.lines.some((line) => line.startsWith(`${AGENT_BUILT_LABEL} seven Java projects`)),
      'the AI-agent-built label and its sentence do not start on the same line',
    ).toBe(true)
  })

  it('says Java is the strongest language and the rest is built with Claude Code and checked with tests', () => {
    expect(JAVA_AND_CLAUDE_CODE.test(text), 'the Java and Claude Code sentence is missing or changed').toBe(true)
  })

  // The round-3 board: the CV and the site name the same role types. The
  // site's status line is "Dublin · " and this sentence; the CV says it word
  // for word.
  it('names the role types in the words of the site’s status line', () => {
    expect(site.status.endsWith(OPEN_TO), 'the site status line no longer ends with OPEN_TO').toBe(true)
    expect(text.includes(`${OPEN_TO}.`), 'the CV role sentence does not match the site status line').toBe(true)
  })

  // Alex, 2026-12-02: Claude Code writes the code of every project, Java ones
  // included, so the CV never sets his Java apart from it.
  it('says Claude Code writes all the code, and never "in other languages"', () => {
    expect(text.includes('Claude Code writes all the code'), 'the How I build sentence is missing or changed').toBe(true)
    expect(/in other languages|outside Java|elsewhere I/i.test(text), 'the CV implies hand-written Java projects').toBe(false)
  })

  it('says the DLT Capital PineScript and workflows were built with AI-assisted development, as cv.md does', () => {
    expect(text.includes('building it in PineScript on TradingView with AI-assisted development'), 'the PineScript bullet is missing or changed').toBe(true)
    expect(text.includes('also with AI-assisted development'), 'the workflows bullet is missing or changed').toBe(true)
  })

  // The round-3 recruiter review: yfinance #2936 changes only a docstring and
  // holidays #3748 is a translation, so "bug and feature" overclaims.
  it('counts six merged contributions, without calling them bug and feature fixes', () => {
    expect(text.includes('Six merged contributions'), '"Six merged contributions" is missing').toBe(true)
    expect(/bug and feature/i.test(text), 'the CV says "bug and feature"').toBe(false)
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

// M-03, file name half: the CV saves as Aleksandrs-Drozdovs-CV.pdf, from a CV
// link and from a shared link to /cv.pdf. e2e/cv.spec.ts checks the download
// in a browser.
const CV_FILE_NAME = 'Aleksandrs-Drozdovs-CV.pdf'

// An href refers to the CV when its source text names cv.pdf or cvUrl, in any
// form: "/cv.pdf", {'/cv.pdf'}, {`/cv.pdf`}, {site.cvUrl} and so on.
const refersToCv = (href: string | undefined) => href !== undefined && /cv\.pdf|cvUrl/.test(href)

type CvLink = { where: string; download: string | undefined }

// Every JSX element in the site's source whose href refers to the CV, whatever
// its tag (<a>, <Link> or any other), with the source text of its download
// attribute. An href computed elsewhere is out of reach here; e2e/cv.spec.ts
// checks every rendered CV link in a browser.
function cvLinksIn(file: string): CvLink[] {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const attribute = (element: ts.JsxOpeningLikeElement, name: string) =>
    element.attributes.properties
      .find((p): p is ts.JsxAttribute => ts.isJsxAttribute(p) && p.name.getText(source) === name)
      ?.initializer?.getText(source)
  const links: CvLink[] = []
  const visit = (node: ts.Node) => {
    if (
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      refersToCv(attribute(node, 'href'))
    ) {
      const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1
      links.push({ where: `${path.relative(ROOT, file)}:${line}`, download: attribute(node, 'download') })
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return links
}

describe('the CV download', () => {
  it(`is named ${CV_FILE_NAME}`, () => {
    expect(site.cvUrl).toBe('/cv.pdf')
    expect(site.cvFileName).toBe(CV_FILE_NAME)
  })

  it('/cv.pdf is sent with a Content-Disposition header that carries the file name', async () => {
    const rules = (await nextConfig.headers?.()) ?? []
    const rule = rules.find((r) => r.source === site.cvUrl)
    const disposition = rule?.headers.find((h) => h.key.toLowerCase() === 'content-disposition')?.value
    expect(disposition).toBe(`inline; filename="${CV_FILE_NAME}"`)
  })

  it('every CV link in the source has the download attribute', () => {
    const src = path.join(ROOT, 'src')
    const files = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx'))
      .map((file) => path.join(src, file))
    const links = files.flatMap(cvLinksIn)
    const where = links.map((link) => link.where.split(':')[0].replaceAll('\\', '/'))
    expect(where).toContain('src/components/SiteHeader.tsx')
    expect(where).toContain('src/app/page.tsx')
    for (const link of links) {
      expect(link.download, `${link.where} has no download={site.cvFileName}`).toBe('{site.cvFileName}')
    }
  })

  it('the header gives its CV button the file name, with the menu open or closed', () => {
    const { container } = render(createElement(SiteHeader))
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
    const links = [...container.querySelectorAll(`a[href="${site.cvUrl}"]`)]
    expect(links).toHaveLength(1)
    for (const link of links) {
      expect(link.getAttribute('download')).toBe(CV_FILE_NAME)
      expect(link.hasAttribute('target'), 'a download link opens no new tab').toBe(false)
    }
  })
})
