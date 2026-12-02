import { describe, expect, it } from 'vitest'
import { alsoShipped, character, countWord, education, exhibits, experience, heroMetrics, ossContributions, ossIntro, site } from './data'
import { getCaseStudy } from './case-studies'

// Every card on the homepage links to /projects/[slug]. A slug that is
// duplicated or missing from case-studies.ts builds cleanly and 404s live;
// these tests exist to catch that before it ships.

describe('project slugs', () => {
  const allSlugs = [...exhibits.map((e) => e.slug), ...alsoShipped.map((p) => p.slug)]

  it('are unique across exhibits and alsoShipped combined', () => {
    expect(new Set(allSlugs).size).toBe(allSlugs.length)
  })

  it.each(allSlugs)('slug "%s" resolves to a case study', (slug) => {
    expect(getCaseStudy(slug), `no case study for slug "${slug}"`).toBeDefined()
  })

  it('are url-safe (lowercase letters, digits, hyphens)', () => {
    for (const slug of allSlugs) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    }
  })
})

describe('exhibits', () => {
  it.each(exhibits.map((e) => [e.slug, e] as const))('"%s" has complete card copy', (_slug, e) => {
    expect(e.fig).toMatch(/^(Fig\.|Exhibit) \d{2}$/)
    expect(e.kicker).not.toBe('')
    expect(e.title).not.toBe('')
    expect(e.blurb.length).toBeGreaterThan(40)
    expect(e.tags.length).toBeGreaterThan(0)
    expect(e.tags.every((t) => t.trim() !== '')).toBe(true)
  })

  it('stats, when present, all have a value and a label', () => {
    for (const e of exhibits) {
      for (const stat of e.stats ?? []) {
        expect(stat.value.trim()).not.toBe('')
        expect(stat.label.trim()).not.toBe('')
      }
    }
  })
})

describe('alsoShipped', () => {
  it('external links are https URLs', () => {
    for (const p of alsoShipped) {
      for (const url of [p.github, p.live].filter((u): u is string => u !== undefined)) {
        expect(() => new URL(url)).not.toThrow()
        expect(new URL(url).protocol).toBe('https:')
      }
    }
  })
})

describe('site + hero', () => {
  it('hero metrics all have a value and a label', () => {
    expect(heroMetrics.length).toBeGreaterThan(0)
    for (const m of heroMetrics) {
      expect(m.value.trim()).not.toBe('')
      expect(m.label.trim()).not.toBe('')
    }
  })

  // Every hero number must point at the section that proves it; a metric with
  // no on-page evidence is exactly the unverifiable claim PRODUCT.md forbids.
  it('hero metrics each link to a homepage section that exists', () => {
    const sections = ['#work', '#open-source', '#also-shipped', '#experience', '#skills', '#character', '#contact']
    for (const m of heroMetrics) {
      expect(sections, `hero metric "${m.label}" links to unknown section ${m.href}`).toContain(m.href)
    }
  })

  it('contact links are well formed', () => {
    expect(site.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
    expect(new URL(site.github).protocol).toBe('https:')
    expect(new URL(site.linkedin).protocol).toBe('https:')
    expect(site.cvUrl).toMatch(/^\//)
  })
})

// H-08: a project that is not running says so in words, the same words on
// its homepage row and its case study, as cv.md and article-digest.md give it.
describe('project statuses', () => {
  const homeText = (slug: string) => {
    const ex = exhibits.find((e) => e.slug === slug)
    if (ex) return [ex.kicker, ex.blurb, ...(ex.stats ?? []).flatMap((s) => [s.value, s.label])].join(' ')
    const p = alsoShipped.find((a) => a.slug === slug)
    return p ? `${p.title} ${p.blurb}` : ''
  }
  const caseText = (slug: string) => {
    const cs = getCaseStudy(slug)!
    return [cs.kicker, cs.timeline, ...cs.links.map((l) => l.label), ...(cs.metrics ?? []).flatMap((m) => [m.value, m.label]), ...cs.sections.flatMap((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.bullets ?? [])])].join(' ')
  }

  it.each([
    ['dublin-bikes-forecast', 'Offline since July 2026 (hosting account terminated)'],
    ['ghost-bus-tracker', 'Offline since July 2026 (hosting account terminated)'],
    ['maken', 'Dormant since May 2026, private repo'],
    ['personal-performance-os', 'Paused, feature-complete, private repo'],
  ])('%s: "%s" on the homepage and as the case study status', (slug, status) => {
    expect(homeText(slug)).toContain(status)
    expect(getCaseStudy(slug)?.timeline).toBe(status)
  })

  it.each(['dublin-bikes-forecast', 'ghost-bus-tracker'])('%s: no "paused", appeal or resumed clock, and no Live link', (slug) => {
    for (const text of [homeText(slug), caseText(slug)]) {
      expect(text).not.toMatch(/paus|suspend|appeal|resum|\blive scoreboard|\blive site/i)
    }
    expect(alsoShipped.find((p) => p.slug === slug)?.live).toBeUndefined()
    expect(getCaseStudy(slug)?.links.some((l) => l.label.startsWith('Live'))).toBe(false)
  })

  it.each(['maken', 'personal-performance-os'])('%s: never called live', (slug) => {
    // A "Live app" link may stay: the app still answers. The copy never calls it live.
    for (const text of [homeText(slug), caseText(slug)]) expect(text).not.toMatch(/\blive with|\blive SaaS|the app is live|live app,|Real alpha users/i)
  })

  it('the JARVIS row has no interview or demo scoring language', () => {
    expect(homeText('jarvis')).not.toMatch(/interview|demo/i)
  })
})

// WP-05, section 4.3: the six merged pull requests in cv.md, newest first.
describe('open source', () => {
  it('lists the six merged pull requests in cv.md, newest first, each linking its own page', () => {
    expect(ossContributions.map((c) => `${c.repo} ${c.prNumber}`)).toEqual([
      'soccerdata #965',
      'hflow #288',
      'narwhals #3856',
      'exchange_calendars #593',
      'holidays #3748',
      'yfinance #2936',
    ])
    for (const c of ossContributions) {
      expect(c.prUrl).toMatch(new RegExp(`^https://github\\.com/[\\w.-]+/${c.repo}/pull/${c.prNumber.slice(1)}$`))
    }
  })

  it('counts the list in the intro and the lede, and claims nothing about open pull requests', () => {
    expect(ossIntro).toMatch(/^Six of my pull requests are merged/)
    expect(site.lede).toContain('Six of my pull requests are merged upstream')
    expect(`${ossIntro} ${site.lede}`).not.toMatch(/\b(five|5) (fixes|merged)|under (active )?(maintainer )?review|solo work/i)
  })

  it('keeps the public CV wording on how the pull requests were built', () => {
    expect(ossIntro).toContain('Like my other work outside Java, they were built with Claude Code.')
  })

  it('cuts each summary to what its pull request page shows', () => {
    const all = ossContributions.map((c) => c.summary).join(' ')
    expect(all).not.toMatch(/1,483|six new test cases|quarter of the|native-speaker|machine output|from scratch/i)
  })

  it('spells counts in words', () => {
    expect(countWord(6)).toBe('six')
    expect(countWord(7, { capital: true })).toBe('Seven')
    expect(countWord(13)).toBe('13')
  })
})

// H-10: the hero numbers come from the data, and the figure with no public
// record says it is self-reported.
describe('hero numbers', () => {
  it('shows the merged pull request count as the length of the list', () => {
    const prs = heroMetrics.find((m) => m.href === '#open-source')
    expect(prs?.value).toBe(String(ossContributions.length))
  })

  it('labels the trading profit as self-reported', () => {
    const profit = heroMetrics.find((m) => m.value.includes('$'))
    expect(profit?.label).toMatch(/self-reported/i)
  })
})

// WP-06: the Character panels say what his part is and what Claude Code does,
// and keep only what cv.md says.
describe('character panels', () => {
  it('has a "How I work with AI" panel that names his part and Claude Code’s', () => {
    const ai = character.find((c) => c.title === 'How I work with AI')
    expect(ai?.copy).toContain('I set the question, the design and what counts as a pass. Claude Code writes the code.')
    expect(ai?.copy).toMatch(/Tests, CI and a real browser decide whether it is done/)
    expect(ai?.copy).toMatch(/AI agents built them to a process I set up, I did not hand-write the code/)
  })

  it('drops the claims cv.md does not make', () => {
    const all = character.map((c) => `${c.title} ${c.copy}`).join(' ')
    expect(all).not.toMatch(/walk through the reasoning|every architecture call|pairing partner|commit history|All-Ireland|\bI write\b|human-directed/i)
  })
})

// WP-05: the record as cv.md gives it.
describe('experience and education', () => {
  const byOrg = (org: string) => experience.find((e) => e.org === org)

  it('shows DLT Capital as a full-time internship, February to July 2025', () => {
    const dlt = byOrg('DLT Capital')
    expect(dlt?.role).toBe('Quantitative Researcher & Software Engineer (Full-Time Internship)')
    expect(dlt?.when).toBe('Feb 2025 to Jul 2025')
  })

  it('labels the profit figure as self-reported, right under its bullet', () => {
    const dlt = byOrg('DLT Capital')!
    const profit = dlt.bullets.filter((b) => b.text.includes('$15,000'))
    expect(profit).toHaveLength(1)
    expect(profit[0].note).toBe('Self-reported. There is no public record of this figure.')
    // No other bullet carries a note.
    expect(dlt.bullets.filter((b) => b.note)).toHaveLength(1)
  })

  it('gives Circle K and the volunteer first aid role their own entries and dates', () => {
    expect(byOrg('Circle K')?.when).toBe('Jul 2023 to Apr 2025')
    expect(byOrg('Resus First Aid Ireland')?.when).toBe('Nov 2022 to present')
    expect(experience.map((e) => e.org)).toEqual(['DLT Capital', 'Circle K', 'Resus First Aid Ireland'])
  })

  it('lists the modules cv.md lists, and no private test count in the summary', () => {
    expect(education.coursework).toHaveLength(10)
    expect(education.coursework).toContain('Theory of Computation')
    expect(education.summary).not.toMatch(/790|SaaS/)
  })
})
