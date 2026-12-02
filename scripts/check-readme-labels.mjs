// The README label check (plan section 7 and the plan amendment of
// 2026-12-02; WP-08 and H-13).
//
// The AI-agent-built block links straight to each of the seven repos, and
// each repo's README carries the disclosure: the role line, character for
// character. (The first plan also asked for a label at the start of each
// About description; the plan amendment of 2026-12-02 drops that, and the
// README labels carry the disclosure.) This script reads each README from the
// public GitHub API and says which ones carry the role line.
//
// Usage: node scripts/check-readme-labels.mjs
// Exit code 0 when all seven carry the role line, 1 when any does not, 2 when
// GitHub could not be read. Set GITHUB_TOKEN to raise the API rate limit.
// No dependencies; reads public data only.
import { pathToFileURL } from 'node:url'

export const OWNER = 'aleks-drozy'

// The role line every AI-agent-built README quotes, as src/lib/data.ts has it
// (AGENT_BUILT_ROLE_LINE; src/lib/agent-built.test.tsx checks they match).
export const ROLE_LINE = 'Commissioned by Alex. Researched, chosen, designed, written and tested by AI agents.'

// The seven AI-agent-built repos, as src/lib/data.ts lists them
// (src/lib/agent-built.test.tsx checks the two lists match).
export const REPOS = [
  'webhook-reliability-lab',
  'fund-report-preflight',
  'eu261-rules-engine',
  'route-reconcile',
  'failover-bench',
  'defined-terms-check',
  'bond-auction-recompute',
]

// A README carries the label when the role line is in it word for word. A
// line break or a run of spaces inside it is allowed: Markdown renders either
// as one space.
export function labelled(readme) {
  if (typeof readme !== 'string') return false
  return readme.replace(/\s+/g, ' ').includes(ROLE_LINE)
}

async function readReadme(repo) {
  const headers = { Accept: 'application/vnd.github.raw+json', 'User-Agent': 'check-readme-labels' }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  const response = await fetch(`https://api.github.com/repos/${OWNER}/${repo}/readme`, { headers })
  if (!response.ok) throw new Error(`${repo}: GitHub answered ${response.status}`)
  return response.text()
}

async function main() {
  let missing = 0
  for (const repo of REPOS) {
    let readme
    try {
      readme = await readReadme(repo)
    } catch (error) {
      console.error(`could not read ${OWNER}/${repo}: ${error.message}`)
      process.exit(2)
    }
    const ok = labelled(readme)
    if (!ok) missing++
    console.log(`${ok ? 'ok     ' : 'MISSING'}  ${repo}`)
  }
  console.log(
    missing === 0
      ? `All ${REPOS.length} READMEs carry the role line.`
      : `${missing} of ${REPOS.length} READMEs do not carry the role line. The AI-agent-built block does not go live until they all do.`,
  )
  process.exit(missing === 0 ? 0 : 1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
