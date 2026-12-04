// The Lighthouse protocol from plan section 5.3: five runs per page and
// preset against a local production build (`npm run build`, then
// `npm run start`), each figure taken as the median of the runs.
//
// Chromium is launched through Playwright and Lighthouse attaches to it over
// the remote debugging port, because chrome-launcher cannot start Chrome on
// the development machine. Each run gets a fresh browser, and each page gets
// one unmeasured warm up load per preset first (see warmUp below).
//
// Usage (the server must already be running):
//   node scripts/lighthouse.mjs [--base http://localhost:3000] [--runs 5]
//     [--pages /,/archive,/projects/options-pricing-engine] [--presets mobile,desktop]
//     [--label head] [--out lighthouse-reports/head] [--summary <file>]
//
// Raw JSON reports go to --out (git ignored; attach them to the pull request).
// The summary (per run scores, metrics and script weight, and the medians)
// goes to --summary, by default <out>/summary.json.
import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from '@playwright/test'
import lighthouse from 'lighthouse'
import { screenEmulationMetrics } from 'lighthouse/core/config/constants.js'
import desktopConfig from 'lighthouse/core/config/desktop-config.js'
import { median, scriptWeight } from './script-weight.mjs'

const { values: args } = parseArgs({
  options: {
    base: { type: 'string', default: 'http://localhost:3000' },
    runs: { type: 'string', default: '5' },
    // The pages of plan section 5.3. `/archive` joined in WP-07, which built it.
    pages: { type: 'string', default: '/,/archive,/projects/options-pricing-engine' },
    presets: { type: 'string', default: 'mobile,desktop' },
    label: { type: 'string', default: 'local' },
    out: { type: 'string' },
    summary: { type: 'string' },
    port: { type: 'string', default: '9333' },
  },
})

const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo']
const runs = Number(args.runs)
const pages = args.pages.split(',').map((p) => p.trim())
const presets = args.presets.split(',').map((p) => p.trim())
const port = Number(args.port)
const outDir = path.resolve(args.out ?? path.join('lighthouse-reports', args.label))
const summaryFile = path.resolve(args.summary ?? path.join(outDir, 'summary.json'))

for (const preset of presets) {
  if (preset !== 'mobile' && preset !== 'desktop') throw new Error(`unknown preset ${preset}`)
}
for (const page of pages) {
  // Git Bash rewrites a lone "/" argument into a Windows path; MSYS_NO_PATHCONV=1 stops it.
  if (!page.startsWith('/')) throw new Error(`page ${page} must start with "/" (in Git Bash set MSYS_NO_PATHCONV=1)`)
}

const probe = await fetch(args.base).catch((error) => ({ ok: false, status: error.message }))
if (!probe.ok) {
  console.error(`${args.base} did not answer (${probe.status}). Run npm run build, then npm run start, first.`)
  process.exit(1)
}

fs.mkdirSync(outDir, { recursive: true })

function summarise(lhr, label) {
  // A run that never reached the load event has no trustworthy numbers.
  const problems = [...(lhr.runWarnings ?? []), ...(lhr.runtimeError ? [lhr.runtimeError.message] : [])]
  if (problems.length) throw new Error(`${label} is not usable: ${problems.join(' ')} Restart the server and run again.`)
  const score = (id) => Math.round(lhr.categories[id].score * 100)
  const metric = (id) => lhr.audits[id].numericValue
  const weight = scriptWeight(lhr)
  return {
    performance: score('performance'),
    accessibility: score('accessibility'),
    bestPractices: score('best-practices'),
    seo: score('seo'),
    lcpMs: Math.round(metric('largest-contentful-paint')),
    fcpMs: Math.round(metric('first-contentful-paint')),
    speedIndexMs: Math.round(metric('speed-index')),
    tbtMs: Math.round(metric('total-blocking-time')),
    cls: Number(metric('cumulative-layout-shift').toFixed(4)),
    scriptBytes: weight.bytes,
    scriptRequests: weight.requests,
  }
}

// One unmeasured load per page at each preset's screen size before the runs,
// so the server's optimised images are cached, as they are on the CDN in
// production. A cold `next start` image optimiser has been seen to hang one
// request for good, which leaves Lighthouse without a load event.
async function warmUp(page) {
  const browser = await chromium.launch()
  try {
    for (const preset of presets) {
      const { width, height, deviceScaleFactor, mobile } = screenEmulationMetrics[preset]
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: mobile })
      const tab = await context.newPage()
      await tab.goto(new URL(page, args.base).href, { waitUntil: 'load', timeout: 30_000 }).catch((error) => {
        throw new Error(`warm up of ${page} (${preset}) never reached the load event: ${error.message}. Restart the server and run again.`)
      })
      await context.close()
    }
  } finally {
    await browser.close()
  }
}

const slug = (page) => page.replace(/^\//, '').replace(/\//g, '_') || 'home'
const summary = {
  label: args.label,
  base: args.base,
  date: new Date().toISOString(),
  runsPerPage: runs,
  protocol: 'plan section 5.3: local production build, Lighthouse 13.6.x, median of the runs; one unmeasured warm up load per page and preset first',
  lighthouseVersion: null,
  chromiumVersion: null,
  node: process.version,
  pages: {},
}

for (const page of pages) {
  summary.pages[page] = {}
  await warmUp(page)
  for (const preset of presets) {
    const results = []
    for (let run = 1; run <= runs; run++) {
      const browser = await chromium.launch({ args: [`--remote-debugging-port=${port}`] })
      try {
        summary.chromiumVersion ??= browser.version()
        const result = await lighthouse(
          new URL(page, args.base).href,
          { port, output: 'json', logLevel: 'error', onlyCategories: CATEGORIES },
          preset === 'desktop' ? desktopConfig : undefined,
        )
        const file = path.join(outDir, `${slug(page)}-${preset}-run${run}.json`)
        fs.writeFileSync(file, result.report)
        summary.lighthouseVersion ??= result.lhr.lighthouseVersion
        const row = summarise(result.lhr, `${page} ${preset} run ${run}`)
        results.push(row)
        console.log(`${page} ${preset} run ${run}: ${row.performance} / ${row.accessibility} / ${row.bestPractices} / ${row.seo}, script ${row.scriptBytes} bytes`)
      } finally {
        await browser.close()
      }
    }
    const medians = Object.fromEntries(Object.keys(results[0]).map((key) => [key, median(results.map((r) => r[key]))]))
    summary.pages[page][preset] = { median: medians, runs: results }
    console.log(`${page} ${preset} median: ${medians.performance} / ${medians.accessibility} / ${medians.bestPractices} / ${medians.seo}, script ${medians.scriptBytes} bytes`)
  }
}

fs.mkdirSync(path.dirname(summaryFile), { recursive: true })
fs.writeFileSync(summaryFile, `${JSON.stringify(summary, null, 2)}\n`)
console.log(`summary written to ${summaryFile}`)
