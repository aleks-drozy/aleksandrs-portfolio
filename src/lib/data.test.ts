import { describe, expect, it } from 'vitest'
import {
  archiveProjects,
  character,
  contactParagraph,
  countWord,
  education,
  exhibits,
  experience,
  factRows,
  factText,
  heroFigure,
  heroMetrics,
  ossContributions,
  ossIntro,
  PROMPT_PLACEBO_RESULT,
  site,
  skillGroups,
  STRONGEST_LANGUAGE,
  verdicts,
} from './data'
import { getCaseStudy, projectLinks } from './case-studies'
import { archiveList, selectedWork } from './exhibit-order'
import { caseDescription, titleFor } from './metadata'
import { caseCard, caseCardText } from './og-copy'

// Every card on the homepage links to /projects/[slug]. A slug that is
// duplicated or missing from case-studies.ts builds cleanly and 404s live;
// these tests exist to catch that before it ships.

describe('project slugs', () => {
  const allSlugs = [...exhibits.map((e) => e.slug), ...archiveProjects.map((p) => p.slug), ...verdicts.map((v) => v.slug)]

  it('are unique across the exhibits and the archive combined', () => {
    const listed = [...exhibits.map((e) => e.slug), ...archiveProjects.map((p) => p.slug)]
    expect(new Set(listed).size).toBe(listed.length)
  })

  it('are unique within the verdict list', () => {
    expect(new Set(verdicts.map((v) => v.slug)).size).toBe(verdicts.length)
  })

  it('cover every case study but Speed-to-Lead, which stays unlisted (section 4.6)', () => {
    const listed = new Set([...exhibits.map((e) => e.slug), ...archiveProjects.map((p) => p.slug)])
    expect(listed.has('speed-to-lead')).toBe(false)
    expect(listed.size).toBe(19)
  })

  it('appear once each in what the homepage renders: Selected work, then the archive', () => {
    const rendered = [...selectedWork().map((e) => e.slug), ...archiveList().map((p) => p.slug)]
    expect(new Set(rendered).size).toBe(rendered.length)
    expect(rendered).toHaveLength(exhibits.length + archiveProjects.length)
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
  // Plan section 4.1: seven exhibits, in this order, until an exhibit key moves one to the archive.
  it('are the plan’s seven, in the plan’s order', () => {
    expect(exhibits.map((e) => e.slug)).toEqual([
      'options-pricing-engine',
      'fyp-strategy-engine',
      'jobq',
      'irish-property-price-index',
      'registry-resolve',
      'alpha-signal-lab',
      'prompt-placebo',
    ])
  })

  it.each(exhibits.map((e) => [e.slug, e] as const))('"%s" has complete card copy', (_slug, e) => {
    expect(e.kicker).not.toBe('')
    expect(e.title).not.toBe('')
    expect(e.line.length).toBeGreaterThan(40)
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

// Plan section 4.5: twelve archive projects, each with a status in words and one line.
describe('the archive', () => {
  it('lists the plan’s twelve, in the plan’s order', () => {
    expect(archiveProjects.map((p) => p.slug)).toEqual([
      'dublin-bikes-forecast',
      'ghost-bus-tracker',
      'personal-performance-os',
      'maken',
      'jarvis',
      'job-hunt-analytics',
      'football-trajectory',
      'polymarket-favourite-bias',
      'fyp-trading-strategy',
      'monte-carlo-robustness',
      'trading-dashboard',
      'backtest-engine',
    ])
  })

  it.each(archiveProjects.map((p) => [p.slug, p] as const))('"%s" has a name, a status in words and one line', (_slug, p) => {
    expect(p.title.trim()).not.toBe('')
    expect(p.status).toMatch(/[A-Za-z]{3}/)
    expect(p.line.length).toBeGreaterThan(40)
  })

  it('offers Source and Live links only as https URLs', () => {
    for (const p of archiveList()) {
      for (const url of Object.values(projectLinks(p.slug)).filter((u): u is string => u !== undefined)) {
        expect(new URL(url).protocol).toBe('https:')
      }
    }
  })
})

// H-12: Job-Hunt Analytics has no Live link on any route (question 8 default),
// and its line names no application counts.
describe('Job-Hunt Analytics', () => {
  it('has a case study and a source, and no Live link anywhere', () => {
    expect(projectLinks('job-hunt-analytics')).toEqual({ source: 'https://github.com/aleks-drozy/job-hunt-analytics', live: undefined })
    expect(getCaseStudy('job-hunt-analytics')!.links.map((l) => l.href).join(' ')).not.toMatch(/github\.io/)
  })

  it('names no application counts', () => {
    const jha = archiveProjects.find((p) => p.slug === 'job-hunt-analytics')!
    expect(jha.line).not.toMatch(/application|\b50\b|\b65\b/i)
    const metrics = getCaseStudy('job-hunt-analytics')!.metrics ?? []
    expect(metrics.map((m) => `${m.value} ${m.label}`).join(' ')).not.toMatch(/application|assistant op/i)
  })
})

// Plan section 4.2: the studies whose pass rule was fixed in public before the
// run, each with its verdict in words. Four, since WP-00b answer 2c left Alpha
// Signal Lab out (its methodology and results were committed one second apart).
describe('the verdict list', () => {
  it('names the four studies with their verdicts in words', () => {
    expect(verdicts.map((v) => [v.study, v.verdict])).toEqual([
      ['Quant Strategy Research Program', 'Edge disproven'],
      ['Prompt Placebo', 'None of 39 comparisons earned a still-works verdict: 20 placebo, 17 inconclusive, 2 harmful'],
      ['Football Career Trajectory Model', 'NOT PROVEN'],
      ['Polymarket Favourite Bias', 'NOT PROVEN'],
    ])
    expect(verdicts.map((v) => v.slug)).not.toContain('alpha-signal-lab')
  })

  // One wording everywhere the project shows (plan section 4.1): the exhibit
  // line, the verdict list, its case study, its search and share text, and
  // its link preview card.
  it('uses the one Prompt Placebo wording, never "verdict PLACEBO" or "0 of 39" alone', () => {
    const pp = exhibits.find((e) => e.slug === 'prompt-placebo')!
    expect(pp.line).toContain('None of 39 comparisons earned a still-works verdict: 20 placebo, 17 inconclusive, 2 harmful.')
    expect(PROMPT_PLACEBO_RESULT).toBe('none of 39 comparisons earned a still-works verdict: 20 placebo, 17 inconclusive, 2 harmful')
    const cs = getCaseStudy('prompt-placebo')!
    const caseText = [
      cs.timeline,
      ...(cs.metrics ?? []).flatMap((m) => [m.value, m.label]),
      ...cs.sections.flatMap((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.bullets ?? [])]),
    ].join(' ')
    expect(caseText).toContain(sentence(PROMPT_PLACEBO_RESULT))
    const shown = [
      pp.line,
      ...(pp.stats ?? []).flatMap((s) => [s.value, s.label]),
      ...verdicts.map((v) => v.verdict),
      caseText,
      titleFor(cs.title),
      caseDescription('prompt-placebo'),
      ...caseCardText(caseCard('prompt-placebo')),
    ].join(' ')
    expect(shown).not.toMatch(/verdict PLACEBO|\b0 ?(of|\/) ?39\b|still_works|actively_hurts/i)
  })

  // A harm is stated with the scope it was found in: claude-sonnet-5, reasoning off, procedural tasks.
  it('never states a Prompt Placebo harm without its scope', () => {
    const cs = getCaseStudy('prompt-placebo')!
    for (const p of cs.sections.flatMap((s) => [...(s.paragraphs ?? []), ...(s.bullets ?? [])])) {
      if (/hurt|drop|harm/i.test(p) && /politeness|few-shot/i.test(p)) expect(p, p).toMatch(/claude-sonnet-5/)
    }
  })
})

const sentence = (text: string) => text[0].toUpperCase() + text.slice(1)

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
    const sections = ['#work', '#verdicts', '#open-source', '#experience', '#archive', '#skills', '#character', '#contact']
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
    if (ex) return [ex.kicker, ex.line, ...(ex.stats ?? []).flatMap((s) => [s.value, s.label])].join(' ')
    const p = archiveProjects.find((a) => a.slug === slug)
    return p ? `${p.title} ${p.status} ${p.line}` : ''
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
    expect(projectLinks(slug).live).toBeUndefined()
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

  // What the record shows: every one merged by its maintainers; five ran the
  // project's tests on the pull request (yfinance #2936 ran no checks). No
  // claim that every one was reviewed or passed a suite.
  it('says what the merge record shows, and no more', () => {
    expect(ossIntro).toMatch(/^Six of my pull requests are merged into other teams’ projects by their maintainers\. Five of them ran the project’s test suite/)
    expect(ossContributions.filter((c) => c.testsRan).map((c) => c.repo)).not.toContain('yfinance')
    expect(ossIntro).not.toMatch(/reviewed them|test suites had to pass/i)
  })

  it('counts the list in the intro, and claims nothing about open pull requests', () => {
    expect(ossIntro).toMatch(/^Six of my pull requests are merged/)
    expect(`${ossIntro} ${site.lede}`).not.toMatch(/\b(five|5) (fixes|merged)|under (active )?(maintainer )?review|solo work/i)
  })

  it('keeps the public CV wording on how the pull requests were built', () => {
    expect(ossIntro).toContain('Like all my projects, they were built with Claude Code.')
    // Every project is coded with Claude Code, Java ones included.
    expect(ossIntro).not.toMatch(/outside Java|other than Java|besides Java/i)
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

// WP-10, plan section 3: the first screen's copy as the plan writes it. The
// browser half (order, type scale, the fold at seven viewports) is
// e2e/fold.spec.ts.
describe('the first screen', () => {
  const words = (text: string) => text.trim().split(/\s+/).length

  it('merges the status into the identity block, so "Dublin" appears once', () => {
    expect(site.status).toBe('Dublin · Open to graduate roles in software engineering, quant development and data')
    const firstScreen = [site.name, site.status, site.headline, site.headlineAccent, ...factRows.map((r) => `${r.term} ${factText(r)}`), site.lede, ...heroMetrics.map((m) => m.label)].join(' ')
    expect(firstScreen.match(/Dublin/g)).toHaveLength(1)
    expect(firstScreen).not.toMatch(/available now|remote/i)
  })

  it('has the plan’s headline', () => {
    expect(`${site.headline} ${site.headlineAccent}`).toBe('Software engineer with quant instincts.')
  })

  it('has three fact rows, Degree, Internship and How I build, in the plan’s words', () => {
    expect(factRows.map((r) => r.term)).toEqual(['Degree', 'Internship', 'How I build'])
    expect(factRows.map(factText)).toEqual([
      'BSc (Hons) Computer Science and Software Engineering, Maynooth University. Graduated 2026, 2:1.',
      'Six months full time at DLT Capital, quantitative researcher and software engineer. February to July 2025.',
      'Java is my strongest language (where my Java comes from). I set the question and what counts as a pass, Claude Code writes all the code, and tests decide if it is done.',
    ])
  })

  // Every project is coded by Claude Code, Java ones included: his Java is
  // college work and LeetCode. So no sentence may set his Java apart from
  // the code Claude Code writes.
  it('never implies the Java projects were typed by hand', () => {
    const howIBuild = factText(factRows.find((r) => r.term === 'How I build')!)
    const ai = character.find((c) => c.title === 'How I work with AI')!.copy
    for (const text of [howIBuild, ai, ossIntro]) {
      expect(text).not.toMatch(/\belsewhere\b|outside Java|in other languages|hand[- ](built|written|coded)|\bI wrote\b/i)
    }
    expect(howIBuild).toContain('Claude Code writes all the code')
    expect(ai).toContain('Claude Code writes all the code, Java included')
  })

  it('links "where my Java comes from" to the Stack section, where the basis line sits under Java', () => {
    const links = factRows.flatMap((r) => r.value.filter((p) => typeof p !== 'string'))
    expect(links).toEqual([{ text: 'where my Java comes from', href: '#skills' }])
    const java = skillGroups.find((g) => g.name === STRONGEST_LANGUAGE)!.items
    expect(java.map((i) => i.name)).toEqual(['Java'])
    expect(java[0].detail).toBeTruthy()
  })

  it('has a lede of at most 25 words that repeats no hero number', () => {
    expect(site.lede).toBe('While testing my own trading strategy I found a 60-minute timestamp bug in a third-party market dataset and proved it with lag-correlation evidence.')
    expect(words(site.lede)).toBeLessThanOrEqual(25)
    const ledeNumbers = site.lede.match(/\d[\d,.]*/g) ?? []
    for (const m of heroMetrics) expect(ledeNumbers).not.toContain(m.value.match(/\d[\d,.]*/)![0])
    expect(site.lede).not.toMatch(/\b(six|five)\b|pull request|stud(y|ies)|profit/i)
  })

  it('has the three numbers in the plan’s order and words, each linking its evidence', () => {
    expect(heroMetrics).toEqual([
      { value: '6', label: 'merged upstream pull requests', href: '#open-source' },
      { value: '4', label: 'studies published with the pass rule fixed before the run', href: '#verdicts' },
      { value: '~$15K', label: 'live trading profit, DLT Capital internship (self-reported)', href: '#experience' },
    ])
  })

  it('gives Fig. 01 the hero caption and three rows, the verdict linking the research program', () => {
    expect(`Fig. 01 · ${heroFigure.caption}`).toBe('Fig. 01 · NASDAQ-100 final-year strategy · in-sample backtest')
    expect(heroFigure.rows.map((r) => `${r.label}: ${r.value}`)).toEqual([
      'In-sample backtest: +$28,400',
      'Out-of-sample test: 1,402 trades, about 10 years, 3 markets',
      'Verdict: edge disproven',
    ])
    expect(heroFigure.rows[2].link).toEqual({ text: 'Read the verdict', href: '/projects/fyp-strategy-engine' })
  })

  it('has a contact paragraph that names the role types and no date beyond the graduation year', () => {
    expect(contactParagraph).toContain('in Dublin in software engineering, quant development or data')
    expect(contactParagraph.match(/\b\d{4}\b/g)).toEqual(['2026'])
    expect(contactParagraph).not.toMatch(/available now|remote|AI, fintech/i)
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
    expect(ai?.copy).toContain('I set the question and what counts as a pass. Claude Code writes all the code, Java included, and tests decide whether it is done.')
    // Not every project has CI or a browser check, so the panel names neither.
    expect(ai?.copy).not.toMatch(/\bCI\b|real browser|the design/)
    // The seven AI-agent-built repos, in the words of their README role line.
    expect(ai?.copy).toMatch(/AI agents researched, chose, designed, wrote and tested them to a process I set up/)
  })

  it('drops the claims cv.md does not make', () => {
    const all = character.map((c) => `${c.title} ${c.copy}`).join(' ')
    expect(all).not.toMatch(/walk through the reasoning|every architecture call|pairing partner|commit history|All-Ireland|\bI write\b|human-directed/i)
  })

  // cv.md: "Holds a funded trading account with real payouts". No public
  // record shows the payouts, so the panel never says they were verified.
  it('says the trading account has real payouts, never verified ones', () => {
    const trading = character.find((c) => c.title === 'Algorithmic trading')!.copy
    expect(trading).toContain('I hold a funded trading account with real payouts.')
    expect(trading).not.toMatch(/verif/i)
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

  // cv.md Experience lines 27 to 29 and Education: the PineScript and the
  // workflows were built with AI-assisted development (Claude Code).
  it('says the DLT Capital systems and the final-year strategy were built with AI-assisted development', () => {
    const dlt = byOrg('DLT Capital')!.bullets.map((b) => b.text)
    expect(dlt[1]).toMatch(/building it in PineScript on TradingView with AI-assisted development\.$/)
    expect(dlt[2]).toMatch(/also with AI-assisted development\.$/)
    expect(education.summary).toContain('built in PineScript with Claude Code')
  })

  it('lists the modules cv.md lists, and no private test count in the summary', () => {
    expect(education.coursework).toHaveLength(10)
    expect(education.coursework).toContain('Theory of Computation')
    expect(education.summary).not.toMatch(/790|SaaS/)
  })
})
