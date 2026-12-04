import { readFileSync } from 'node:fs'
import path from 'node:path'

// Reads src/app/globals.css into flat rules, each with the at-rules it sits
// inside (outermost first), so a unit test can ask where a rule applies. A
// small reader for this one hand-written file, not a general CSS parser: no
// nesting inside style rules and no braces inside strings.

export type CssRule = { selector: string; conditions: string[]; body: string }

const GLOBALS = path.resolve(__dirname, '../app/globals.css')

export function parseCss(css: string): CssRule[] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const rules: CssRule[] = []
  const open: string[] = []
  let boundary = 0
  for (let pos = 0; pos < src.length; pos++) {
    const c = src[pos]
    if (c === ';') {
      boundary = pos + 1
    } else if (c === '{') {
      const prelude = src.slice(boundary, pos).trim().replace(/\s+/g, ' ')
      if (prelude.startsWith('@')) {
        open.push(prelude)
        boundary = pos + 1
      } else {
        const end = src.indexOf('}', pos)
        rules.push({ selector: prelude, conditions: [...open], body: src.slice(pos + 1, end).trim() })
        pos = end
        boundary = end + 1
      }
    } else if (c === '}') {
      open.pop()
      boundary = pos + 1
    }
  }
  return rules
}

export const globalRules = (): CssRule[] => parseCss(readFileSync(GLOBALS, 'utf8'))

// Every rule whose selector list names this exact selector.
export const rulesFor = (selector: string, rules = globalRules()): CssRule[] =>
  rules.filter((r) => r.selector.split(',').some((s) => s.trim() === selector))

// The body of one keyframe (`from`, `to` or a percentage) of a @keyframes block.
export function keyframe(name: string, step: string, rules = globalRules()): string | undefined {
  return rules.find((r) => r.selector === step && r.conditions.at(-1) === `@keyframes ${name}`)?.body
}
