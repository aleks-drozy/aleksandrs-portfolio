import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// A-05, A-13 and C-01 (plan sections 5.2 and 5.5): every text token on every
// background it sits on, by the WCAG 2.2 contrast formula, read from the
// tokens in src/app/globals.css. Text needs 4.5:1 (1.4.3); the focus ring,
// the chart strokes that carry meaning and the menu glyph need 3:1 (1.4.11).
// The header's opaque background is checked in the browser
// (e2e/landmarks.spec.ts and e2e/header.spec.ts).

const css = readFileSync(path.resolve(__dirname, '../app/globals.css'), 'utf8')

function token(name: string): string {
  const value = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`))?.[1]
  if (!value) throw new Error(`no --color-${name} in globals.css`)
  return value
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2)
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const TEXT = ['ink', 'ink-2', 'ink-3', 'cobalt', 'cobalt-deep', 'pos', 'neg'] as const
const BACKGROUNDS = ['paper', 'surface', 'surface-2', 'cobalt-wash'] as const
const WHITE = '#ffffff'

describe('the contrast formula', () => {
  it('gives 21:1 for black on white and 1:1 for a colour on itself', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrast('#1e3fcc', '#1e3fcc')).toBeCloseTo(1, 5)
  })

  it('matches the planner’s light figures (C-01) to within 0.1', () => {
    expect(contrast(token('ink-3'), token('paper'))).toBeCloseTo(5.5, 1)
    expect(contrast(token('cobalt'), token('surface'))).toBeCloseTo(8.0, 1)
  })
})

describe('text (A-05, 1.4.3): at least 4.5:1', () => {
  const pairs = TEXT.flatMap((text) => BACKGROUNDS.map((bg) => [text, bg] as const))
  it.each(pairs)('%s on %s', (text, bg) => {
    expect(contrast(token(text), token(bg))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(['cobalt', 'cobalt-deep'] as const)('white on %s (the primary button and its hover)', (bg) => {
    expect(contrast(WHITE, token(bg))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('non-text (A-13, 1.4.11): at least 3:1', () => {
  it.each(BACKGROUNDS)('the cobalt focus ring on %s', (bg) => {
    expect(contrast(token('cobalt'), token(bg))).toBeGreaterThanOrEqual(3)
  })

  it.each(['surface', 'surface-2'] as const)('the cobalt chart line and end marker, and the ink-3 zero baseline, on the %s plate', (plate) => {
    expect(contrast(token('cobalt'), token(plate))).toBeGreaterThanOrEqual(3)
    expect(contrast(token('ink-3'), token(plate))).toBeGreaterThanOrEqual(3)
  })

  it('the menu glyph, drawn in ink, on the paper header', () => {
    expect(contrast(token('ink'), token('paper'))).toBeGreaterThanOrEqual(3)
  })
})
