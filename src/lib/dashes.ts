// H-01: what counts as a dash. No en dash, em dash or double hyphen used as
// a dash may appear in any tracked text file (src/lib/no-dashes.test.ts) or
// in any rendered page (e2e/no-dashes.spec.ts). Both checks use this rule.
// The rendered scan also refuses the minus sign (RENDERED_DASH_RULES): on a
// page a minus reads as a dash, and a negative figure uses a hyphen-minus.
//
// The characters are built from their code points, so this file and the
// tests that use it never contain what they look for.

// Figure dash, en dash, em dash, horizontal bar, two-em and three-em dash,
// the vertical presentation forms of the em and en dash, and the small em dash.
export const DASH_CODE_POINTS = [0x2012, 0x2013, 0x2014, 0x2015, 0x2e3a, 0x2e3b, 0xfe31, 0xfe32, 0xfe58] as const

const hex = DASH_CODE_POINTS.map((cp) => cp.toString(16)).join('|')
const decimal = DASH_CODE_POINTS.join('|')

export type DashRule = { name: string; pattern: RegExp }

export const DASH_RULES: DashRule[] = [
  {
    name: 'dash character',
    pattern: new RegExp(`[${DASH_CODE_POINTS.map((cp) => String.fromCodePoint(cp)).join('')}]`, 'gu'),
  },
  {
    // The same characters written as an escape: a JavaScript or CSS escape,
    // or an HTML entity, named or numbered.
    name: 'escaped dash',
    pattern: new RegExp(String.raw`\\u\{?0*(?:${hex})\}?|\\0*(?:${hex})\b|&#0*(?:${decimal});|&#x0*(?:${hex});|&[nm]dash;`, 'giu'),
  },
  {
    // Two or three hyphens between two words, spaced or not. A command-line
    // flag ("install --with-deps") or a CSS custom property ("var(--color-ink)")
    // has a word on one side only, so it is not caught.
    name: 'double hyphen used as a dash',
    pattern: /[\p{L}\p{N}](?: -{2,3} |-{2,3})[\p{L}\p{N}]/gu,
  },
]

// The minus sign. Source files may hold it (a regular expression that reads
// an exponent such as 2.84e-14 written with it), so only the rendered scan
// refuses it: a page never shows one, as a marker or before a number.
export const MINUS_SIGN = 0x2212

export const RENDERED_DASH_RULES: DashRule[] = [
  ...DASH_RULES,
  { name: 'minus sign', pattern: new RegExp(String.fromCodePoint(MINUS_SIGN), 'gu') },
]

export type DashHit = { rule: string; match: string; index: number }

export function findDashes(text: string, rules: DashRule[] = DASH_RULES): DashHit[] {
  const hits: DashHit[] = []
  for (const rule of rules) {
    for (const m of text.matchAll(rule.pattern)) hits.push({ rule: rule.name, match: m[0], index: m.index })
  }
  return hits.sort((a, b) => a.index - b.index)
}
