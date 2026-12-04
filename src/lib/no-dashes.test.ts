import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { DASH_CODE_POINTS, findDashes, MINUS_SIGN, RENDERED_DASH_RULES } from './dashes'

// H-01: no en dash, em dash or double hyphen used as a dash in any tracked
// text file: the site's source and copy, its metadata, the README and the
// docs. e2e/no-dashes.spec.ts checks the rendered pages the same way.

// The repo root, two levels up from src/lib.
const ROOT = path.resolve(__dirname, '../..')

function trackedFiles(): string[] {
  return execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean)
}

// Git's own test for a binary file: a NUL byte in the first 8000 bytes.
const isBinary = (bytes: Buffer) => bytes.subarray(0, 8000).includes(0)

function lineAndColumn(text: string, index: number) {
  const before = text.slice(0, index)
  const line = before.split('\n').length
  return `${line}:${index - before.lastIndexOf('\n')}`
}

const ch = (cp: number) => String.fromCodePoint(cp)

describe('the dash rule', () => {
  it.each(DASH_CODE_POINTS.map((cp) => [cp.toString(16), cp] as const))('finds U+%s between words', (_hex, cp) => {
    expect(findDashes(`2025${ch(cp)}26`)).toHaveLength(1)
    expect(findDashes(`one ${ch(cp)} two`)).toHaveLength(1)
  })

  it('finds a dash written as an escape or an entity', () => {
    const backslash = '\\'
    for (const escaped of [`${backslash}u2014`, `${backslash}u{2013}`, `${backslash}2014 `, '&' + 'mdash;', '&' + 'ndash;', '&#' + '8212;', '&#x' + '2013;']) {
      expect(findDashes(`a ${escaped} b`), escaped).toHaveLength(1)
    }
  })

  it('finds two or three hyphens between words', () => {
    const two = '-'.repeat(2)
    expect(findDashes(`quick ${two} and plain`)).toHaveLength(1)
    expect(findDashes(`quick${two}plain`)).toHaveLength(1)
    expect(findDashes(`quick ${'-'.repeat(3)} plain`)).toHaveLength(1)
  })

  it('leaves hyphens, minus signs, flags and custom properties alone', () => {
    const two = '-'.repeat(2)
    const clean = [
      'Black-Scholes, 13.6-15.9%, Monday-Friday',
      `${ch(0x2212)}$15,650 and ${ch(0x2212)} close`,
      `npx playwright install ${two}with-deps chromium`,
      `background: var(${two}color-cobalt);`,
      `${two}color-paper: #f5f7fa;`,
      `for (let i = n; i${two}; )`,
      '| a | b |\n|---|---|',
    ]
    for (const text of clean) expect(findDashes(text), text).toEqual([])
  })
})

// The rendered scan (e2e/no-dashes.spec.ts) also refuses the minus sign: the
// Fig. 02 toggle once read "minus sign, close", and a minus reads as a dash.
describe('the rendered rule', () => {
  it('finds a minus sign, as a marker or before a number', () => {
    expect(findDashes(`${ch(MINUS_SIGN)} close`, RENDERED_DASH_RULES)).toHaveLength(1)
    expect(findDashes(`${ch(MINUS_SIGN)}1%`, RENDERED_DASH_RULES)).toHaveLength(1)
  })

  it('still finds every dash, and leaves a hyphen-minus alone', () => {
    expect(findDashes(`2025${ch(0x2013)}26`, RENDERED_DASH_RULES)).toHaveLength(1)
    expect(findDashes('-1% after fees, -$4,600', RENDERED_DASH_RULES)).toEqual([])
  })
})

describe('tracked text files', () => {
  const files = trackedFiles()

  it('the file list is the whole repo', () => {
    for (const file of ['README.md', 'PRODUCT.md', 'src/lib/data.ts', 'src/lib/case-studies.ts', 'src/app/page.tsx', 'src/app/layout.tsx', 'src/app/globals.css']) {
      expect(files).toContain(file)
    }
  })

  it('contain no en dash, em dash or double hyphen used as a dash', () => {
    const problems: string[] = []
    for (const file of files) {
      const full = path.join(ROOT, file)
      // A tracked file deleted in the working tree has nothing left to check.
      if (!existsSync(full)) continue
      const bytes = readFileSync(full)
      if (isBinary(bytes)) continue
      const text = bytes.toString('utf8')
      for (const hit of findDashes(text)) {
        problems.push(`${file}:${lineAndColumn(text, hit.index)} ${hit.rule}: ${JSON.stringify(hit.match)}`)
      }
    }
    expect(problems, problems.join('\n')).toEqual([])
  })
})
