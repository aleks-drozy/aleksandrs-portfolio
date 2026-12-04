import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AgentBuiltBlock } from '@/components/AgentBuiltBlock'
import { labelled, REPOS, ROLE_LINE } from '../../scripts/check-readme-labels.mjs'
import { dataModuleText, sourceFileText, type PlacedText } from './claim-text'
import { AGENT_BUILT_LABEL, AGENT_BUILT_ROLE_LINE, agentBuilt, agentBuiltRepos, heroMetrics, skillGroups } from './data'
import { selectedWork } from './exhibit-order'

// H-05 (plan section 4.4, WP-08): every row that names one of the seven
// AI-agent-built repos carries the "AI-agent-built" label; the role line is
// quoted exactly, once; the block never says "code reviewers" or "review
// board" without "AI" or "agent" in the same sentence; and none of the seven
// appears in Selected work, the hero numbers, the Stack section, the nav or
// anywhere else on the site. The plan was written for six repos and said
// bond-auction-recompute appears nowhere; it was published on 2026-12-02 and
// is the seventh, so it is held to the same rules as the other six.

const ROOT = path.resolve(__dirname, '../..')

const SEVEN = [
  'webhook-reliability-lab',
  'fund-report-preflight',
  'eu261-rules-engine',
  'route-reconcile',
  'failover-bench',
  'defined-terms-check',
  'bond-auction-recompute',
]

function pageFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`
    if (entry.isDirectory()) out.push(...pageFiles(rel))
    else if (entry.name.endsWith('.tsx') && !entry.name.includes('.test.')) out.push(rel)
  }
  return out
}

const shown: PlacedText[] = [
  ...dataModuleText(),
  ...[...pageFiles('src/app'), ...pageFiles('src/components')].flatMap((f) => sourceFileText(ROOT, f)),
]

const sentences = (text: string) => text.split(/(?<=[.!?:;])\s+/)

describe('the seven repos', () => {
  it('are the seven AI-agent-built repos, each with a line and a JUnit total', () => {
    expect(agentBuiltRepos.map((r) => r.repo)).toEqual(SEVEN)
    for (const r of agentBuiltRepos) {
      expect(r.line.length, r.repo).toBeGreaterThan(40)
      expect(Number.isInteger(r.tests) && r.tests > 0, r.repo).toBe(true)
      // The label is a chip, not the first word of the sentence.
      expect(r.line, r.repo).not.toMatch(/^AI-agent-built/i)
    }
  })

  it('are the repos scripts/check-readme-labels.mjs checks', () => {
    expect([...REPOS]).toEqual(SEVEN)
  })
})

describe('the block as rendered', () => {
  it('labels every row, links the repo, and puts the test count last', () => {
    render(<AgentBuiltBlock />)
    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(SEVEN.length)
    rows.forEach((row, i) => {
      const repo = agentBuiltRepos[i]
      expect(within(row).getAllByText(AGENT_BUILT_LABEL, { exact: true }), repo.repo).toHaveLength(1)
      expect(within(row).getByRole('link', { name: repo.repo })).toHaveAttribute('href', `https://github.com/aleks-drozy/${repo.repo}`)
      // The chip comes before the name, and the count is the row's last text.
      expect(row.textContent!.startsWith(`${AGENT_BUILT_LABEL}${repo.repo}`), repo.repo).toBe(true)
      expect(row.textContent!.endsWith(`${repo.tests} JUnit tests`), repo.repo).toBe(true)
    })
  })

  it('draws the chip in ink with an ink-3 border and no fill, never in an alarm or accent colour', () => {
    render(<AgentBuiltBlock />)
    for (const chip of screen.getAllByText(AGENT_BUILT_LABEL, { exact: true, selector: 'li span' })) {
      expect(chip.className).toMatch(/\bborder-ink-3\b/)
      expect(chip.className).toMatch(/\btext-ink\b/)
      expect(chip.className).toMatch(/\btext-xs\b/)
      expect(chip.className).not.toMatch(/\bbg-|cobalt|red|amber|neg|pos/)
    }
  })

  it('quotes the role line once, character for character', () => {
    const { container } = render(<AgentBuiltBlock />)
    expect(AGENT_BUILT_ROLE_LINE).toBe('Commissioned by Alex. Researched, chosen, designed, written and tested by AI agents.')
    const quotes = [...container.querySelectorAll('q')].map((q) => q.textContent)
    expect(quotes).toEqual([AGENT_BUILT_ROLE_LINE])
    expect(container.textContent!.split(AGENT_BUILT_ROLE_LINE)).toHaveLength(2)
  })

  it('is neither a figure nor an exhibit, and has the heading and lead inside the plate', () => {
    const { container } = render(<AgentBuiltBlock />)
    expect(container.textContent).not.toMatch(/\bFig\.|\bExhibit\b/)
    const plate = container.firstElementChild!
    expect(plate.className).toMatch(/\bbg-surface-2\b/)
    expect(plate.className).toMatch(/\bborder-hair\b/)
    expect(plate.className).not.toMatch(/shadow/)
    expect(within(plate as HTMLElement).getByRole('heading', { level: 2 })).toHaveTextContent(agentBuilt.title)
    expect(plate.textContent).toContain(agentBuilt.lead)
  })
})

describe('the wording', () => {
  it('counts the repos in words, and says they are not evidence of his Java', () => {
    expect(agentBuilt.title).toBe('Seven Java projects built by AI agents, commissioned by me.')
    expect(agentBuilt.lead).toMatch(/These seven are not evidence of my own Java\.$/)
    expect(agentBuilt.lead).toContain('I did not hand-write the code')
  })

  // The plan's rule is per sentence. The lead lists every role in one
  // sentence that already says "agent", so the rule is applied to each item
  // of the list too: no role in the process may read as a person.
  it('names every reviewer, builder and tester as an AI agent', () => {
    const text = [agentBuilt.title, agentBuilt.lead, agentBuilt.roleLineIntro, agentBuilt.footnote, ...agentBuiltRepos.map((r) => r.line)].join(' ')
    const role = /review|board|builder|test.engineer|tester/i
    for (const s of sentences(text)) {
      if (/code reviewers?|review board|reviewers?\b|board\b/i.test(s)) expect(s, s).toMatch(/\bAI\b|\bagents?\b/)
      for (const item of s.split(/,|\band\b/)) {
        if (role.test(item)) expect(item, item).toMatch(/\bAI\b|\bagents?\b/)
      }
    }
  })

  it('never claims his own work on the code', () => {
    const text = [agentBuilt.lead, ...agentBuiltRepos.map((r) => r.line)].join(' ')
    expect(text).not.toMatch(/\bI (wrote|coded|built|implemented|reviewed)\b|\bmy code\b|understand the code/i)
  })
})

describe('the seven appear only in the block', () => {
  const named = (text: string) => SEVEN.filter((repo) => text.includes(repo))

  it('are named nowhere else on the site', () => {
    const elsewhere = shown.filter((t) => !t.place.startsWith('home:agent-built') && named(t.text).length > 0)
    expect(elsewhere.map((t) => `${t.place}: ${named(t.text).join(', ')}`)).toEqual([])
  })

  it('are not in Selected work, the hero numbers or the Stack section', () => {
    const text = [
      ...selectedWork().flatMap((e) => [e.slug, e.title, e.line, ...e.tags]),
      ...heroMetrics.flatMap((m) => [m.value, m.label, m.href]),
      ...skillGroups.flatMap((g) => g.items.flatMap((i) => [i.name, i.detail ?? '', i.project ?? ''])),
    ].join(' ')
    expect(named(text)).toEqual([])
    expect(text).not.toMatch(/agent-built|ai-built/i)
  })

  it('have no nav item', () => {
    const nav = readFileSync(path.join(ROOT, 'src/components/SiteHeader.tsx'), 'utf8')
    expect(nav).not.toMatch(/ai-built|agent/i)
  })

  it('sit after Experience and before the archive on the homepage', () => {
    const page = readFileSync(path.join(ROOT, 'src/app/page.tsx'), 'utf8')
    const at = (id: string) => page.indexOf(`id="${id}"`)
    expect(at('experience')).toBeGreaterThan(0)
    expect(at('experience')).toBeLessThan(at('ai-built'))
    expect(at('ai-built')).toBeLessThan(at('archive'))
  })
})

// The release gate reads each README for the role line (plan amendment of
// 2026-12-02: the README labels carry the disclosure, not the About text).
describe('the README label check', () => {
  it('looks for the same role line the block quotes', () => {
    expect(ROLE_LINE).toBe(AGENT_BUILT_ROLE_LINE)
  })

  it('passes a README with the role line word for word, and nothing else', () => {
    expect(labelled(`# eu261-rules-engine\n\n> ${ROLE_LINE}\n\nRules as decision tables.`)).toBe(true)
    // Markdown renders a line break inside the line as a space.
    expect(labelled('Commissioned by Alex. Researched, chosen, designed,\nwritten and tested by AI agents.')).toBe(true)
    expect(labelled('Commissioned by Alex. Built by AI agents.')).toBe(false)
    expect(labelled('Researched, chosen, designed, written and tested by AI agents.')).toBe(false)
    expect(labelled(null)).toBe(false)
    expect(labelled('')).toBe(false)
  })
})
