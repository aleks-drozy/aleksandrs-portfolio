// The About label gate (plan section 7, hand step 1; WP-08 and H-13).
//
// The AI-agent-built block links straight to each of the seven repos, so it
// does not go live until every repo's GitHub About description starts with
// "AI-agent-built.". Only Alex can change those descriptions; this script
// reads them from the public GitHub API and says which ones are done.
//
// Usage: node scripts/check-about-labels.mjs
// Exit code 0 when all seven carry the label, 1 when any does not, 2 when
// GitHub could not be read. Set GITHUB_TOKEN to raise the API rate limit.
// No dependencies; reads public data only.
import { pathToFileURL } from 'node:url'

export const OWNER = 'aleks-drozy'
export const LABEL = 'AI-agent-built.'

// The seven AI-agent-built repos, as src/lib/data.ts lists them
// (src/lib/agent-built.test.ts checks the two lists match).
export const REPOS = [
  'webhook-reliability-lab',
  'fund-report-preflight',
  'eu261-rules-engine',
  'route-reconcile',
  'failover-bench',
  'defined-terms-check',
  'bond-auction-recompute',
]

export function labelled(description) {
  return typeof description === 'string' && description.trimStart().startsWith(LABEL)
}

async function readDescription(repo) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'check-about-labels' }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  const response = await fetch(`https://api.github.com/repos/${OWNER}/${repo}`, { headers })
  if (!response.ok) throw new Error(`${repo}: GitHub answered ${response.status}`)
  return (await response.json()).description ?? ''
}

async function main() {
  let missing = 0
  for (const repo of REPOS) {
    let description
    try {
      description = await readDescription(repo)
    } catch (error) {
      console.error(`could not read ${OWNER}/${repo}: ${error.message}`)
      process.exit(2)
    }
    const ok = labelled(description)
    if (!ok) missing++
    console.log(`${ok ? 'ok     ' : 'MISSING'}  ${repo}: ${JSON.stringify(description)}`)
  }
  console.log(
    missing === 0
      ? `All ${REPOS.length} About descriptions start with "${LABEL}"`
      : `${missing} of ${REPOS.length} About descriptions do not start with "${LABEL}". The AI-agent-built block does not go live until they all do.`,
  )
  process.exit(missing === 0 ? 0 : 1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
