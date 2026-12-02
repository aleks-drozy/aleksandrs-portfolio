import { describe, expect, it } from 'vitest'
import { getCaseStudy } from './case-studies'
import { dataModuleText } from './claim-text'
import { skillGroups, STRONGEST_LANGUAGE, WORKING_KNOWLEDGE } from './data'
import { archiveList, selectedWork } from './exhibit-order'

// H-09: Java stands alone under "Strongest language". Every language under
// "Working knowledge, built with Claude Code" links a project on the site
// that uses it. C++ is absent. Tools are cut to what the projects use.

const group = (name: string) => skillGroups.find((g) => g.name === name)

// The projects the homepage lists, each linking its case study.
const shownOnHome = new Set([...selectedWork().map((e) => e.slug), ...archiveList().map((p) => p.slug)])

// Lower case, hyphens as spaces: "Claude-Code-driven" names Claude Code.
const plain = (text: string) => text.toLowerCase().replace(/-/g, ' ')

function projectText(slug: string): string {
  const cs = getCaseStudy(slug)!
  return plain([...cs.stack, ...cs.sections.flatMap((s) => [...(s.paragraphs ?? []), ...(s.bullets ?? [])])].join(' '))
}

describe('the Stack section', () => {
  it('puts Java alone under "Strongest language", first', () => {
    expect(skillGroups[0].name).toBe(STRONGEST_LANGUAGE)
    expect(group(STRONGEST_LANGUAGE)?.items.map((i) => i.name)).toEqual(['Java'])
    const elsewhere = skillGroups.filter((g) => g.name !== STRONGEST_LANGUAGE).flatMap((g) => g.items.map((i) => i.name))
    expect(elsewhere).not.toContain('Java')
  })

  it('says the working-knowledge languages are built with Claude Code and checked with tests', () => {
    expect(group(WORKING_KNOWLEDGE)?.note).toBe('Built with Claude Code and checked with tests.')
    expect(group(WORKING_KNOWLEDGE)?.linkProjects).toBe(true)
  })

  // cv.md: the final-year strategy and the DLT Capital systems were built in
  // PineScript with Claude Code, so Pine Script is working knowledge, never
  // beside Java.
  it('lists Pine Script under working knowledge, linking the final-year strategy', () => {
    expect(group(WORKING_KNOWLEDGE)?.items).toContainEqual({ name: 'Pine Script', project: 'fyp-trading-strategy' })
    expect(group(STRONGEST_LANGUAGE)?.items.map((i) => i.name)).not.toContain('Pine Script')
  })

  it.each(group(WORKING_KNOWLEDGE)!.items.map((i) => [i.name, i.project] as const))(
    '%s links a project on the homepage whose stack uses it',
    (name, slug) => {
      expect(slug, `${name} has no project`).toBeDefined()
      expect(shownOnHome.has(slug!), `${slug} is not on the homepage`).toBe(true)
      // The stack may name a version after it ("Pine Script v6").
      const stack = getCaseStudy(slug!)?.stack ?? []
      expect(stack.some((s) => s === name || s.startsWith(`${name} `)), `${slug}'s stack does not name ${name}`).toBe(true)
    },
  )

  it('lists each tool with a project on the site that uses it', () => {
    const tools = skillGroups.filter((g) => g.name !== STRONGEST_LANGUAGE && g.name !== WORKING_KNOWLEDGE).flatMap((g) => g.items)
    expect(tools.length).toBeGreaterThan(0)
    for (const tool of tools) {
      expect(tool.project, `${tool.name} has no project`).toBeDefined()
      expect(shownOnHome.has(tool.project!), `${tool.project} is not on the homepage`).toBe(true)
      expect(projectText(tool.project!), `${tool.project} does not use ${tool.name}`).toContain(plain(tool.name))
    }
  })

  it('has no C++, and no language without a project', () => {
    const names = skillGroups.flatMap((g) => g.items.map((i) => i.name))
    expect(names).not.toContain('C++')
    const homeCopy = dataModuleText()
      .filter((t) => t.place.startsWith('home:'))
      .map((t) => t.text)
      .join(' ')
    expect(homeCopy).not.toContain('C++')
  })
})
