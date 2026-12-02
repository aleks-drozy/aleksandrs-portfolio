import { readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { caseStudies, getCaseStudy } from './case-studies'
import { howBuiltLine } from './how-built'
import {
  AGENT_BUILT_LABEL,
  AGENT_BUILT_ROLE_LINE,
  agentBuilt,
  agentBuiltRepos,
  character,
  contactParagraph,
  education,
  experience,
  factRows,
  factText,
  heroFigure,
  heroMetrics,
  ossContributions,
  ossIntro,
  site,
  skillGroups,
  verdicts,
  verdictsTitle,
} from './data'
import {
  archiveIntro,
  archiveList,
  archiveTitle,
  HOW_THESE_WERE_BUILT,
  howBuiltFor,
  selectedWork,
  selectedWorkNote,
  selectedWorkTitle,
} from './exhibit-order'
import { FYP_RESULTS } from './fyp-data'
import { shortStatus } from './statuses'
import {
  ARCHIVE_DESCRIPTION,
  ARCHIVE_TITLE,
  caseDescription,
  HOME_DESCRIPTION,
  HOME_TITLE,
  NOT_FOUND_DESCRIPTION,
  NOT_FOUND_TITLE,
  titleFor,
} from './metadata'
import { caseCard, caseCardText, homeCardText } from './og-copy'

// H-04 reads the site's copy through this file: the text each place on the
// site shows, and the number tokens in it. src/content/claims-ledger.ts must
// hold a row for every token, and src/lib/claims-ledger.test.ts checks it.

// One piece of shown text and the place it is shown. A place is a section of
// the homepage ("home:exhibit:jobq"), a case study ("case:jobq"), a figure
// ("fig:01") or a source file whose own text is shown ("file:src/app/page.tsx").
export type PlacedText = { place: string; text: string }

// Spelled-out numbers count too: "Nine exhibits" is as much a claim as "9".
// "one" on its own is left out because it is mostly not a count ("one
// direction", "one mistake"), but "one" before a unit of time ("built in one
// week", "one day") is a claim and is read (ONE_TIME below).
const NUMBER_WORDS = [
  'zero', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
  'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty', 'hundred', 'thousand', 'million',
]

// Figure and exhibit labels ("Fig. 02a", "Exhibit 07") are numbering, not
// claims, so they are taken out before the text is read for numbers.
const NUMBERING = /\b(?:Fig\.|Exhibit)\s+\d+[a-z]?\b/g

// A number token is an ISO date (2026-07-15), a version (v3.0.0), or digits
// with comma, point or colon separators and an optional exponent (1,402,
// 2.84e-14, 08:30). A digit straight after a letter is part of a name and is
// not a token on its own (NQ1!, GSM8K). Signs, units and currency symbols are
// not part of the token: "-$15,650" gives "15,650", "65µs" gives "65".
const DIGITS = /\b\d{4}-\d{2}-\d{2}\b|(?<![A-Za-z\d])v?\d+(?:[.,:]\d+)*(?:e[-−]?\d+)?/g
const WORDS = new RegExp(`\\b(?:${NUMBER_WORDS.join('|')})\\b`, 'gi')
// "one" before a unit of time, read as the token "one".
const ONE_TIME = /\bone[\s-](?:second|minute|hour|day|night|week|weekend|month|year)s?\b/gi

export function numberTokens(text: string): string[] {
  const plain = text.replace(NUMBERING, ' ')
  const digits = plain.match(DIGITS) ?? []
  const words = (plain.match(WORDS) ?? []).map((w) => w.toLowerCase())
  const ones = (plain.match(ONE_TIME) ?? []).map(() => 'one')
  return [...digits, ...words, ...ones]
}

// Every piece of copy the data modules put on the site, with its place. Only
// fields that render as text are read: slugs, link targets, the email address
// and the figure and exhibit labels are not copy.
export function dataModuleText(): PlacedText[] {
  const out: PlacedText[] = []
  const add = (place: string, ...texts: (string | undefined)[]) => {
    for (const text of texts) if (text) out.push({ place, text })
  }

  // The first screen (WP-10): identity, status and headline, the lede, the fact rows and the three numbers.
  add('home:intro', site.name, site.headline, site.headlineAccent, site.status, site.lede)
  for (const row of factRows) add('home:facts', row.term, factText(row))
  for (const m of heroMetrics) add('home:hero', m.value, m.label)
  add('home:contact', contactParagraph)

  // Selected work as the exhibit order renders it (src/lib/exhibit-order.ts).
  add('home:work', selectedWorkTitle(), `${HOW_THESE_WERE_BUILT} ${selectedWorkNote()}`)
  for (const ex of selectedWork()) {
    const stats = (ex.stats ?? []).flatMap((s) => [s.value, s.label])
    add(`home:exhibit:${ex.slug}`, ex.kicker, ex.title, ex.line, ...ex.tags, ...stats)
  }
  add('home:verdicts', verdictsTitle)
  for (const v of verdicts) add(`home:verdict:${v.slug}`, v.study, v.verdict)

  // The archive: name and short status on the homepage, and the full status
  // and the line on /archive.
  add('home:archive', archiveTitle())
  add('archive:intro', archiveIntro())
  for (const p of archiveList()) {
    add(`home:archive:${p.slug}`, p.title, shortStatus(p.status))
    add(`archive:${p.slug}`, p.title, p.status, p.line)
  }

  add('home:oss', ossIntro)
  for (const c of ossContributions) add(`home:oss:${c.repo}`, c.repo, c.org, `PR ${c.prNumber}`, `Merged ${c.merged}`, c.summary)

  for (const e of experience) {
    add(`home:experience:${e.org}`, e.when, e.location, e.role, e.org, ...e.bullets.flatMap((b) => [b.text, b.note]))
  }
  add(
    'home:education',
    education.when,
    education.location,
    education.degree,
    education.honours,
    education.org,
    education.summary,
    ...education.coursework,
    ...education.certifications,
  )
  // The AI-agent-built block: its heading, lead, role line and footnote, then one place per repo row.
  add('home:agent-built', AGENT_BUILT_LABEL, agentBuilt.title, agentBuilt.lead, `${agentBuilt.roleLineIntro} ${AGENT_BUILT_ROLE_LINE}`, agentBuilt.footnote)
  for (const r of agentBuiltRepos) add(`home:agent-built:${r.repo}`, AGENT_BUILT_LABEL, r.repo, r.line, `${r.tests} JUnit tests`)

  for (const g of skillGroups) {
    const titles = g.linkProjects ? g.items.map((i) => (i.project ? getCaseStudy(i.project)?.title : undefined)) : []
    add('home:skills', g.name, g.note, ...g.items.flatMap((i) => [i.name, i.detail]), ...titles)
  }
  character.forEach((c, i) => add(`home:character:${i + 1}`, c.title, c.copy))

  for (const cs of caseStudies) {
    const place = `case:${cs.slug}`
    add(place, cs.kicker, cs.title, cs.year, cs.timeline, howBuiltLine(howBuiltFor(cs.slug, cs.howBuilt)), ...cs.stack)
    add(place, ...cs.links.map((l) => l.label))
    add(place, ...(cs.metrics ?? []).flatMap((m) => [m.value, m.label]))
    for (const s of cs.sections) add(place, s.heading, ...(s.paragraphs ?? []), ...(s.bullets ?? []))
  }

  // Fig. 01 on a case study shows these three in-sample results under the
  // curve; on the first screen, its caption and three stacked rows.
  const r = FYP_RESULTS.inSample
  add('fig:01', r.netPnl, r.winRate, r.profitFactor)
  add('fig:01', heroFigure.caption, ...heroFigure.rows.flatMap((row) => [row.label, row.value, row.link?.text]))

  // What a search result or a shared link shows (WP-13): each route's title
  // and description, and every word on its link preview image.
  add('meta:home', HOME_TITLE, HOME_DESCRIPTION)
  add('meta:archive', ARCHIVE_TITLE, ARCHIVE_DESCRIPTION)
  add('meta:not-found', NOT_FOUND_TITLE, NOT_FOUND_DESCRIPTION)
  for (const cs of caseStudies) add(`meta:case:${cs.slug}`, titleFor(cs.title), caseDescription(cs.slug))
  add('og:home', ...homeCardText())
  for (const cs of caseStudies) add(`og:case:${cs.slug}`, ...caseCardText(caseCard(cs.slug)))

  return out
}

// Attributes whose value a reader sees or hears, and the metadata fields a
// search result or link preview shows.
const SHOWN_ATTRIBUTES = new Set(['aria-label', 'alt', 'label', 'hint', 'title', 'eyebrow'])
const SHOWN_PROPERTIES = new Set(['title', 'description', 'alt', 'siteName', 'jobTitle'])

function literalText(node: ts.Node): string[] {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node.text]
  if (ts.isTemplateExpression(node)) return [node.head.text, ...node.templateSpans.map((s) => s.literal.text)]
  if (ts.isJsxExpression(node) && node.expression) return literalText(node.expression)
  return []
}

// The text a source file puts on the page itself, as opposed to text it reads
// from the data modules: JSX text, the shown attributes, and metadata fields.
// Text built at render time (a value computed from data) is not literal and is
// not read; its source is the data module or the figure's input.
export function sourceFileText(root: string, file: string): PlacedText[] {
  const code = readFileSync(path.join(root, file), 'utf8')
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const place = `file:${file}`
  const out: PlacedText[] = []
  const add = (text: string) => {
    const trimmed = text.replace(/\s+/g, ' ').trim()
    if (!trimmed) return
    out.push({ place, text: trimmed })
  }

  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) add(node.text)
    if (ts.isJsxAttribute(node) && node.initializer && SHOWN_ATTRIBUTES.has(node.name.getText(source))) {
      for (const t of literalText(node.initializer)) add(t)
    }
    if (ts.isPropertyAssignment(node) && SHOWN_PROPERTIES.has(node.name.getText(source))) {
      for (const t of literalText(node.initializer)) add(t)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return out
}
